-- 1. Daily Rewards & Loyalty Points
CREATE TABLE public.user_rewards (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL UNIQUE,
  points_balance INTEGER NOT NULL DEFAULT 0,
  current_streak INTEGER NOT NULL DEFAULT 0,
  longest_streak INTEGER NOT NULL DEFAULT 0,
  last_checkin_date DATE,
  total_points_earned INTEGER NOT NULL DEFAULT 0,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

GRANT SELECT ON public.user_rewards TO authenticated;
GRANT ALL ON public.user_rewards TO service_role;
ALTER TABLE public.user_rewards ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own rewards"
  ON public.user_rewards FOR SELECT TO authenticated
  USING (auth.uid() = user_id);

CREATE TABLE public.reward_ledger (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  points INTEGER NOT NULL,
  kind TEXT NOT NULL,
  description TEXT NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

CREATE INDEX reward_ledger_user_id_idx ON public.reward_ledger (user_id, created_at DESC);
GRANT SELECT ON public.reward_ledger TO authenticated;
GRANT ALL ON public.reward_ledger TO service_role;
ALTER TABLE public.reward_ledger ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own reward ledger"
  ON public.reward_ledger FOR SELECT TO authenticated
  USING (auth.uid() = user_id);

-- 2. Target Savings
CREATE TABLE public.savings_goals (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  title TEXT NOT NULL,
  category TEXT NOT NULL DEFAULT 'general',
  target_amount NUMERIC NOT NULL,
  current_amount NUMERIC NOT NULL DEFAULT 0,
  target_date DATE,
  status TEXT NOT NULL DEFAULT 'active',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

CREATE INDEX savings_goals_user_id_idx ON public.savings_goals (user_id, created_at DESC);
GRANT SELECT, INSERT, DELETE ON public.savings_goals TO authenticated;
GRANT ALL ON public.savings_goals TO service_role;
ALTER TABLE public.savings_goals ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own savings goals"
  ON public.savings_goals FOR SELECT TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can create their own savings goals"
  ON public.savings_goals FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id AND current_amount = 0 AND target_amount > 0);

CREATE POLICY "Users can delete empty savings goals"
  ON public.savings_goals FOR DELETE TO authenticated
  USING (auth.uid() = user_id AND current_amount = 0);

CREATE TABLE public.savings_transactions (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  goal_id UUID NOT NULL REFERENCES public.savings_goals(id) ON DELETE CASCADE,
  user_id UUID NOT NULL,
  kind TEXT NOT NULL,
  amount NUMERIC NOT NULL,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

CREATE INDEX savings_transactions_user_id_idx ON public.savings_transactions (user_id, created_at DESC);
GRANT SELECT ON public.savings_transactions TO authenticated;
GRANT ALL ON public.savings_transactions TO service_role;
ALTER TABLE public.savings_transactions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own savings transactions"
  ON public.savings_transactions FOR SELECT TO authenticated
  USING (auth.uid() = user_id);

-- 3. Digital Ajo / Contribution Groups
CREATE TABLE public.ajo_groups (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  name TEXT NOT NULL,
  contribution_amount NUMERIC NOT NULL,
  frequency TEXT NOT NULL DEFAULT 'monthly',
  current_cycle INTEGER NOT NULL DEFAULT 1,
  members JSONB NOT NULL DEFAULT '[]'::jsonb,
  status TEXT NOT NULL DEFAULT 'active',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

CREATE INDEX ajo_groups_user_id_idx ON public.ajo_groups (user_id, created_at DESC);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.ajo_groups TO authenticated;
GRANT ALL ON public.ajo_groups TO service_role;
ALTER TABLE public.ajo_groups ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can select their own ajo groups"
  ON public.ajo_groups FOR SELECT TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own ajo groups"
  ON public.ajo_groups FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own ajo groups"
  ON public.ajo_groups FOR UPDATE TO authenticated
  USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete their own ajo groups"
  ON public.ajo_groups FOR DELETE TO authenticated
  USING (auth.uid() = user_id);

-- 4. Small Business Invoices & Debt Book
CREATE TABLE public.business_invoices (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  invoice_number TEXT NOT NULL,
  business_name TEXT NOT NULL,
  customer_name TEXT NOT NULL,
  customer_phone TEXT,
  items JSONB NOT NULL DEFAULT '[]'::jsonb,
  total_amount NUMERIC NOT NULL,
  status TEXT NOT NULL DEFAULT 'unpaid',
  notes TEXT,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

CREATE INDEX business_invoices_user_id_idx ON public.business_invoices (user_id, created_at DESC);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.business_invoices TO authenticated;
GRANT ALL ON public.business_invoices TO service_role;
ALTER TABLE public.business_invoices ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can select their own invoices"
  ON public.business_invoices FOR SELECT TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own invoices"
  ON public.business_invoices FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own invoices"
  ON public.business_invoices FOR UPDATE TO authenticated
  USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete their own invoices"
  ON public.business_invoices FOR DELETE TO authenticated
  USING (auth.uid() = user_id);

CREATE TABLE public.business_debts (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  customer_name TEXT NOT NULL,
  customer_phone TEXT,
  description TEXT,
  total_amount NUMERIC NOT NULL,
  amount_paid NUMERIC NOT NULL DEFAULT 0,
  due_date DATE,
  status TEXT NOT NULL DEFAULT 'owed',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

CREATE INDEX business_debts_user_id_idx ON public.business_debts (user_id, created_at DESC);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.business_debts TO authenticated;
GRANT ALL ON public.business_debts TO service_role;
ALTER TABLE public.business_debts ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can select their own debts"
  ON public.business_debts FOR SELECT TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own debts"
  ON public.business_debts FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own debts"
  ON public.business_debts FOR UPDATE TO authenticated
  USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete their own debts"
  ON public.business_debts FOR DELETE TO authenticated
  USING (auth.uid() = user_id);

-- 5. Reseller / Agent Profiles
CREATE TABLE public.reseller_profiles (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL UNIQUE,
  enabled BOOLEAN NOT NULL DEFAULT false,
  shop_name TEXT NOT NULL DEFAULT '',
  business_phone TEXT,
  default_markup_percent NUMERIC NOT NULL DEFAULT 5,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

GRANT SELECT, INSERT, UPDATE ON public.reseller_profiles TO authenticated;
GRANT ALL ON public.reseller_profiles TO service_role;
ALTER TABLE public.reseller_profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can select their own reseller profile"
  ON public.reseller_profiles FOR SELECT TO authenticated
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert their own reseller profile"
  ON public.reseller_profiles FOR INSERT TO authenticated
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update their own reseller profile"
  ON public.reseller_profiles FOR UPDATE TO authenticated
  USING (auth.uid() = user_id) WITH CHECK (auth.uid() = user_id);

-- Updated-at triggers
CREATE TRIGGER update_user_rewards_updated_at BEFORE UPDATE ON public.user_rewards
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_savings_goals_updated_at BEFORE UPDATE ON public.savings_goals
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_ajo_groups_updated_at BEFORE UPDATE ON public.ajo_groups
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_business_invoices_updated_at BEFORE UPDATE ON public.business_invoices
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_business_debts_updated_at BEFORE UPDATE ON public.business_debts
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_reseller_profiles_updated_at BEFORE UPDATE ON public.reseller_profiles
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- 6. Atomic Server Functions
CREATE OR REPLACE FUNCTION public.claim_daily_checkin()
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_today DATE := (now() AT TIME ZONE 'Africa/Lagos')::date;
  v_row public.user_rewards%ROWTYPE;
  v_new_streak INTEGER;
  v_points INTEGER;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Not authenticated';
  END IF;

  INSERT INTO public.user_rewards (user_id)
  VALUES (v_uid)
  ON CONFLICT (user_id) DO NOTHING;

  SELECT * INTO v_row
  FROM public.user_rewards
  WHERE user_id = v_uid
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
  WHERE user_id = v_uid
  RETURNING * INTO v_row;

  INSERT INTO public.reward_ledger (user_id, points, kind, description)
  VALUES (
    v_uid,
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

REVOKE EXECUTE ON FUNCTION public.claim_daily_checkin() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.claim_daily_checkin() TO authenticated;

CREATE OR REPLACE FUNCTION public.redeem_reward_points(p_points INTEGER)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_row public.user_rewards%ROWTYPE;
  v_profile public.profiles%ROWTYPE;
  v_naira NUMERIC;
  v_new_balance NUMERIC;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Not authenticated';
  END IF;

  IF p_points IS NULL OR p_points < 100 OR p_points % 100 <> 0 THEN
    RAISE EXCEPTION 'Redeem in multiples of 100 points (minimum 100 points)';
  END IF;

  SELECT * INTO v_row
  FROM public.user_rewards
  WHERE user_id = v_uid
  FOR UPDATE;

  IF NOT FOUND OR v_row.points_balance < p_points THEN
    RAISE EXCEPTION 'Insufficient reward points';
  END IF;

  SELECT * INTO v_profile
  FROM public.profiles
  WHERE user_id = v_uid
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'User profile not found';
  END IF;

  v_naira := (p_points / 100.0) * 50.0;

  UPDATE public.user_rewards
  SET points_balance = points_balance - p_points
  WHERE user_id = v_uid
  RETURNING * INTO v_row;

  v_new_balance := COALESCE(v_profile.wallet_balance, 0) + v_naira;

  UPDATE public.profiles
  SET wallet_balance = v_new_balance
  WHERE id = v_profile.id;

  INSERT INTO public.reward_ledger (user_id, points, kind, description)
  VALUES (v_uid, -p_points, 'redeem', 'Redeemed ' || p_points || ' pts for ₦' || v_naira);

  INSERT INTO public.transactions (
    user_id, transaction_type, status, amount,
    balance_before, balance_after, description
  ) VALUES (
    v_uid, 'wallet_topup', 'completed', v_naira,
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

REVOKE EXECUTE ON FUNCTION public.redeem_reward_points(INTEGER) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.redeem_reward_points(INTEGER) TO authenticated;

CREATE OR REPLACE FUNCTION public.savings_deposit(p_goal_id UUID, p_amount NUMERIC)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_goal public.savings_goals%ROWTYPE;
  v_profile public.profiles%ROWTYPE;
  v_new_wallet NUMERIC;
  v_new_saved NUMERIC;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Not authenticated';
  END IF;

  IF p_amount IS NULL OR p_amount < 100 THEN
    RAISE EXCEPTION 'Minimum savings deposit is ₦100';
  END IF;

  SELECT * INTO v_profile
  FROM public.profiles
  WHERE user_id = v_uid
  FOR UPDATE;

  IF NOT FOUND OR COALESCE(v_profile.wallet_balance, 0) < p_amount THEN
    RAISE EXCEPTION 'Insufficient wallet balance';
  END IF;

  SELECT * INTO v_goal
  FROM public.savings_goals
  WHERE id = p_goal_id AND user_id = v_uid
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
  VALUES (v_goal.id, v_uid, 'deposit', p_amount);

  RETURN jsonb_build_object(
    'new_goal_amount', v_new_saved,
    'new_wallet_balance', v_new_wallet
  );
END;
$$;

REVOKE EXECUTE ON FUNCTION public.savings_deposit(UUID, NUMERIC) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.savings_deposit(UUID, NUMERIC) TO authenticated;

CREATE OR REPLACE FUNCTION public.savings_withdraw(p_goal_id UUID, p_amount NUMERIC)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_goal public.savings_goals%ROWTYPE;
  v_profile public.profiles%ROWTYPE;
  v_new_wallet NUMERIC;
  v_new_saved NUMERIC;
BEGIN
  IF v_uid IS NULL THEN
    RAISE EXCEPTION 'Not authenticated';
  END IF;

  IF p_amount IS NULL OR p_amount < 100 THEN
    RAISE EXCEPTION 'Minimum withdrawal is ₦100';
  END IF;

  SELECT * INTO v_goal
  FROM public.savings_goals
  WHERE id = p_goal_id AND user_id = v_uid
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Savings goal not found';
  END IF;

  IF COALESCE(v_goal.current_amount, 0) < p_amount THEN
    RAISE EXCEPTION 'Withdrawal amount exceeds saved balance';
  END IF;

  SELECT * INTO v_profile
  FROM public.profiles
  WHERE user_id = v_uid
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
  VALUES (v_goal.id, v_uid, 'withdraw', p_amount);

  RETURN jsonb_build_object(
    'new_goal_amount', v_new_saved,
    'new_wallet_balance', v_new_wallet
  );
END;
$$;

REVOKE EXECUTE ON FUNCTION public.savings_withdraw(UUID, NUMERIC) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.savings_withdraw(UUID, NUMERIC) TO authenticated;