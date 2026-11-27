-- Drop old authenticated-callable versions and recreate as service_role-only accepting p_user_id
DROP FUNCTION IF EXISTS public.claim_daily_checkin();
DROP FUNCTION IF EXISTS public.redeem_reward_points(INTEGER);
DROP FUNCTION IF EXISTS public.savings_deposit(UUID, NUMERIC);
DROP FUNCTION IF EXISTS public.savings_withdraw(UUID, NUMERIC);

CREATE OR REPLACE FUNCTION public.claim_daily_checkin(p_user_id UUID)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_today DATE := (now() AT TIME ZONE 'Africa/Lagos')::date;
  v_row public.user_rewards%ROWTYPE;
  v_new_streak INTEGER;
  v_points INTEGER;
BEGIN
  IF p_user_id IS NULL THEN
    RAISE EXCEPTION 'Missing user_id';
  END IF;

  INSERT INTO public.user_rewards (user_id)
  VALUES (p_user_id)
  ON CONFLICT (user_id) DO NOTHING;

  SELECT * INTO v_row
  FROM public.user_rewards
  WHERE user_id = p_user_id
  FOR UPDATE;

  IF v_row.last_checkin_date = v_today THEN
    RETURN jsonb_build_object(
      'claimed', false,
      'message', 'Already checked in today',
      'points_earned', 0,
      'streak', v_row.current_streak,
      'points_balance', v_row.points_balance
    );
  END IF;

  IF v_row.last_checkin_date = v_today - 1 THEN
    v_new_streak := v_row.current_streak + 1;
  ELSE
    v_new_streak := 1;
  END IF;

  v_points := 10 + CASE WHEN v_new_streak % 7 = 0 THEN 50 ELSE 0 END;

  UPDATE public.user_rewards
  SET
    points_balance = points_balance + v_points,
    total_points_earned = total_points_earned + v_points,
    current_streak = v_new_streak,
    longest_streak = GREATEST(longest_streak, v_new_streak),
    last_checkin_date = v_today
  WHERE user_id = p_user_id
  RETURNING * INTO v_row;

  INSERT INTO public.reward_ledger (user_id, points, kind, description)
  VALUES (
    p_user_id,
    v_points,
    'checkin',
    CASE
      WHEN v_new_streak % 7 = 0 THEN 'Day ' || v_new_streak || ' streak check-in (+50 bonus)'
      ELSE 'Day ' || v_new_streak || ' daily check-in'
    END
  );

  RETURN jsonb_build_object(
    'claimed', true,
    'points_earned', v_points,
    'streak', v_row.current_streak,
    'points_balance', v_row.points_balance
  );
END;
$$;

REVOKE ALL ON FUNCTION public.claim_daily_checkin(UUID) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.claim_daily_checkin(UUID) TO service_role;

CREATE OR REPLACE FUNCTION public.redeem_reward_points(p_user_id UUID, p_points INTEGER)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_row public.user_rewards%ROWTYPE;
  v_profile public.profiles%ROWTYPE;
  v_naira NUMERIC;
  v_new_balance NUMERIC;
BEGIN
  IF p_user_id IS NULL THEN
    RAISE EXCEPTION 'Missing user_id';
  END IF;

  IF p_points IS NULL OR p_points < 100 OR p_points % 100 <> 0 THEN
    RAISE EXCEPTION 'Redeem in multiples of 100 points (minimum 100 points)';
  END IF;

  SELECT * INTO v_row
  FROM public.user_rewards
  WHERE user_id = p_user_id
  FOR UPDATE;

  IF NOT FOUND OR v_row.points_balance < p_points THEN
    RAISE EXCEPTION 'Insufficient reward points';
  END IF;

  SELECT * INTO v_profile
  FROM public.profiles
  WHERE user_id = p_user_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'User profile not found';
  END IF;

  v_naira := (p_points / 100.0) * 50.0;

  UPDATE public.user_rewards
  SET points_balance = points_balance - p_points
  WHERE user_id = p_user_id
  RETURNING * INTO v_row;

  v_new_balance := COALESCE(v_profile.wallet_balance, 0) + v_naira;

  UPDATE public.profiles
  SET wallet_balance = v_new_balance
  WHERE id = v_profile.id;

  INSERT INTO public.reward_ledger (user_id, points, kind, description)
  VALUES (p_user_id, -p_points, 'redeem', 'Redeemed ' || p_points || ' pts for ₦' || v_naira);

  INSERT INTO public.transactions (
    user_id, transaction_type, status, amount,
    balance_before, balance_after, description
  ) VALUES (
    p_user_id, 'wallet_topup', 'completed', v_naira,
    COALESCE(v_profile.wallet_balance, 0), v_new_balance,
    'Reward points redemption (' || p_points || ' pts)'
  );

  RETURN jsonb_build_object(
    'naira_credited', v_naira,
    'remaining_points', v_row.points_balance,
    'new_wallet_balance', v_new_balance
  );
END;
$$;

REVOKE ALL ON FUNCTION public.redeem_reward_points(UUID, INTEGER) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.redeem_reward_points(UUID, INTEGER) TO service_role;

CREATE OR REPLACE FUNCTION public.savings_deposit(p_user_id UUID, p_goal_id UUID, p_amount NUMERIC)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_goal public.savings_goals%ROWTYPE;
  v_profile public.profiles%ROWTYPE;
  v_new_wallet NUMERIC;
  v_new_saved NUMERIC;
BEGIN
  IF p_user_id IS NULL THEN
    RAISE EXCEPTION 'Missing user_id';
  END IF;

  IF p_amount IS NULL OR p_amount < 100 THEN
    RAISE EXCEPTION 'Minimum savings deposit is ₦100';
  END IF;

  SELECT * INTO v_profile
  FROM public.profiles
  WHERE user_id = p_user_id
  FOR UPDATE;

  IF NOT FOUND OR COALESCE(v_profile.wallet_balance, 0) < p_amount THEN
    RAISE EXCEPTION 'Insufficient wallet balance';
  END IF;

  SELECT * INTO v_goal
  FROM public.savings_goals
  WHERE id = p_goal_id AND user_id = p_user_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Savings goal not found';
  END IF;

  v_new_wallet := COALESCE(v_profile.wallet_balance, 0) - p_amount;
  v_new_saved := COALESCE(v_goal.current_amount, 0) + p_amount;

  UPDATE public.profiles SET wallet_balance = v_new_wallet WHERE id = v_profile.id;
  UPDATE public.savings_goals
  SET
    current_amount = v_new_saved,
    status = CASE WHEN v_new_saved >= target_amount THEN 'completed' ELSE 'active' END
  WHERE id = v_goal.id;

  INSERT INTO public.savings_transactions (goal_id, user_id, kind, amount)
  VALUES (v_goal.id, p_user_id, 'deposit', p_amount);

  RETURN jsonb_build_object(
    'new_goal_amount', v_new_saved,
    'new_wallet_balance', v_new_wallet
  );
END;
$$;

REVOKE ALL ON FUNCTION public.savings_deposit(UUID, UUID, NUMERIC) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.savings_deposit(UUID, UUID, NUMERIC) TO service_role;

CREATE OR REPLACE FUNCTION public.savings_withdraw(p_user_id UUID, p_goal_id UUID, p_amount NUMERIC)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_goal public.savings_goals%ROWTYPE;
  v_profile public.profiles%ROWTYPE;
  v_new_wallet NUMERIC;
  v_new_saved NUMERIC;
BEGIN
  IF p_user_id IS NULL THEN
    RAISE EXCEPTION 'Missing user_id';
  END IF;

  IF p_amount IS NULL OR p_amount < 100 THEN
    RAISE EXCEPTION 'Minimum withdrawal is ₦100';
  END IF;

  SELECT * INTO v_goal
  FROM public.savings_goals
  WHERE id = p_goal_id AND user_id = p_user_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Savings goal not found';
  END IF;

  IF COALESCE(v_goal.current_amount, 0) < p_amount THEN
    RAISE EXCEPTION 'Withdrawal amount exceeds saved balance';
  END IF;

  SELECT * INTO v_profile
  FROM public.profiles
  WHERE user_id = p_user_id
  FOR UPDATE;

  v_new_saved := COALESCE(v_goal.current_amount, 0) - p_amount;
  v_new_wallet := COALESCE(v_profile.wallet_balance, 0) + p_amount;

  UPDATE public.savings_goals
  SET
    current_amount = v_new_saved,
    status = CASE WHEN v_new_saved >= target_amount THEN 'completed' ELSE 'active' END
  WHERE id = v_goal.id;

  UPDATE public.profiles SET wallet_balance = v_new_wallet WHERE id = v_profile.id;

  INSERT INTO public.savings_transactions (goal_id, user_id, kind, amount)
  VALUES (v_goal.id, p_user_id, 'withdraw', p_amount);

  RETURN jsonb_build_object(
    'new_goal_amount', v_new_saved,
    'new_wallet_balance', v_new_wallet
  );
END;
$$;

REVOKE ALL ON FUNCTION public.savings_withdraw(UUID, UUID, NUMERIC) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.savings_withdraw(UUID, UUID, NUMERIC) TO service_role;

-- Covering index for savings_transactions FK
CREATE INDEX IF NOT EXISTS savings_transactions_goal_id_idx ON public.savings_transactions (goal_id);

-- Optimize RLS policies with (select auth.uid())
DROP POLICY IF EXISTS "Users can view their own rewards" ON public.user_rewards;
CREATE POLICY "Users can view their own rewards" ON public.user_rewards FOR SELECT TO authenticated USING ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "Users can view their own reward ledger" ON public.reward_ledger;
CREATE POLICY "Users can view their own reward ledger" ON public.reward_ledger FOR SELECT TO authenticated USING ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "Users can view their own savings goals" ON public.savings_goals;
CREATE POLICY "Users can view their own savings goals" ON public.savings_goals FOR SELECT TO authenticated USING ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "Users can create their own savings goals" ON public.savings_goals;
CREATE POLICY "Users can create their own savings goals" ON public.savings_goals FOR INSERT TO authenticated WITH CHECK ((select auth.uid()) = user_id AND current_amount = 0 AND target_amount > 0);

DROP POLICY IF EXISTS "Users can delete empty savings goals" ON public.savings_goals;
CREATE POLICY "Users can delete empty savings goals" ON public.savings_goals FOR DELETE TO authenticated USING ((select auth.uid()) = user_id AND current_amount = 0);

DROP POLICY IF EXISTS "Users can view their own savings transactions" ON public.savings_transactions;
CREATE POLICY "Users can view their own savings transactions" ON public.savings_transactions FOR SELECT TO authenticated USING ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "Users can select their own ajo groups" ON public.ajo_groups;
CREATE POLICY "Users can select their own ajo groups" ON public.ajo_groups FOR SELECT TO authenticated USING ((select auth.uid()) = user_id);
DROP POLICY IF EXISTS "Users can insert their own ajo groups" ON public.ajo_groups;
CREATE POLICY "Users can insert their own ajo groups" ON public.ajo_groups FOR INSERT TO authenticated WITH CHECK ((select auth.uid()) = user_id);
DROP POLICY IF EXISTS "Users can update their own ajo groups" ON public.ajo_groups;
CREATE POLICY "Users can update their own ajo groups" ON public.ajo_groups FOR UPDATE TO authenticated USING ((select auth.uid()) = user_id) WITH CHECK ((select auth.uid()) = user_id);
DROP POLICY IF EXISTS "Users can delete their own ajo groups" ON public.ajo_groups;
CREATE POLICY "Users can delete their own ajo groups" ON public.ajo_groups FOR DELETE TO authenticated USING ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "Users can select their own invoices" ON public.business_invoices;
CREATE POLICY "Users can select their own invoices" ON public.business_invoices FOR SELECT TO authenticated USING ((select auth.uid()) = user_id);
DROP POLICY IF EXISTS "Users can insert their own invoices" ON public.business_invoices;
CREATE POLICY "Users can insert their own invoices" ON public.business_invoices FOR INSERT TO authenticated WITH CHECK ((select auth.uid()) = user_id);
DROP POLICY IF EXISTS "Users can update their own invoices" ON public.business_invoices;
CREATE POLICY "Users can update their own invoices" ON public.business_invoices FOR UPDATE TO authenticated USING ((select auth.uid()) = user_id) WITH CHECK ((select auth.uid()) = user_id);
DROP POLICY IF EXISTS "Users can delete their own invoices" ON public.business_invoices;
CREATE POLICY "Users can delete their own invoices" ON public.business_invoices FOR DELETE TO authenticated USING ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "Users can select their own debts" ON public.business_debts;
CREATE POLICY "Users can select their own debts" ON public.business_debts FOR SELECT TO authenticated USING ((select auth.uid()) = user_id);
DROP POLICY IF EXISTS "Users can insert their own debts" ON public.business_debts;
CREATE POLICY "Users can insert their own debts" ON public.business_debts FOR INSERT TO authenticated WITH CHECK ((select auth.uid()) = user_id);
DROP POLICY IF EXISTS "Users can update their own debts" ON public.business_debts;
CREATE POLICY "Users can update their own debts" ON public.business_debts FOR UPDATE TO authenticated USING ((select auth.uid()) = user_id) WITH CHECK ((select auth.uid()) = user_id);
DROP POLICY IF EXISTS "Users can delete their own debts" ON public.business_debts;
CREATE POLICY "Users can delete their own debts" ON public.business_debts FOR DELETE TO authenticated USING ((select auth.uid()) = user_id);

DROP POLICY IF EXISTS "Users can select their own reseller profile" ON public.reseller_profiles;
CREATE POLICY "Users can select their own reseller profile" ON public.reseller_profiles FOR SELECT TO authenticated USING ((select auth.uid()) = user_id);
DROP POLICY IF EXISTS "Users can insert their own reseller profile" ON public.reseller_profiles;
CREATE POLICY "Users can insert their own reseller profile" ON public.reseller_profiles FOR INSERT TO authenticated WITH CHECK ((select auth.uid()) = user_id);
DROP POLICY IF EXISTS "Users can update their own reseller profile" ON public.reseller_profiles;
CREATE POLICY "Users can update their own reseller profile" ON public.reseller_profiles FOR UPDATE TO authenticated USING ((select auth.uid()) = user_id) WITH CHECK ((select auth.uid()) = user_id);