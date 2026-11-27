-- 1. Unified Service Orders table for Gift Cards, Travel, Bulk SMS, Betting, and e-PINs
CREATE TABLE public.service_orders (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  category TEXT NOT NULL,
  title TEXT NOT NULL,
  amount NUMERIC NOT NULL,
  details JSONB NOT NULL DEFAULT '{}'::jsonb,
  delivery_output TEXT,
  status TEXT NOT NULL DEFAULT 'pending',
  admin_note TEXT,
  processed_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

CREATE INDEX service_orders_user_cat_idx ON public.service_orders (user_id, category, created_at DESC);
GRANT SELECT ON public.service_orders TO authenticated;
GRANT ALL ON public.service_orders TO service_role;
ALTER TABLE public.service_orders ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users and admins can view service orders"
  ON public.service_orders FOR SELECT TO authenticated
  USING ((select auth.uid()) = user_id OR (select public.has_role((select auth.uid()), 'admin')));

CREATE TRIGGER update_service_orders_updated_at BEFORE UPDATE ON public.service_orders
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- 2. Track Buy 5 Get 1 Bonus claims on user_rewards
ALTER TABLE public.user_rewards
  ADD COLUMN IF NOT EXISTS loyalty_bonuses_claimed INTEGER NOT NULL DEFAULT 0;

-- 3. Atomic place_service_order (service_role only)
CREATE OR REPLACE FUNCTION public.place_service_order(
  p_user_id UUID,
  p_category TEXT,
  p_title TEXT,
  p_amount NUMERIC,
  p_details JSONB DEFAULT '{}'::jsonb
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_profile public.profiles%ROWTYPE;
  v_new_balance NUMERIC;
  v_order public.service_orders%ROWTYPE;
BEGIN
  IF p_user_id IS NULL THEN
    RAISE EXCEPTION 'Missing user_id';
  END IF;

  IF p_category NOT IN ('gift_card', 'travel', 'bulk_sms', 'betting', 'recharge_pin') THEN
    RAISE EXCEPTION 'Invalid order category';
  END IF;

  IF p_amount IS NULL OR p_amount < 50 THEN
    RAISE EXCEPTION 'Minimum order amount is ₦50';
  END IF;

  SELECT * INTO v_profile
  FROM public.profiles
  WHERE user_id = p_user_id
  FOR UPDATE;

  IF NOT FOUND OR COALESCE(v_profile.wallet_balance, 0) < p_amount THEN
    RAISE EXCEPTION 'Insufficient wallet balance';
  END IF;

  v_new_balance := COALESCE(v_profile.wallet_balance, 0) - p_amount;
  UPDATE public.profiles SET wallet_balance = v_new_balance WHERE id = v_profile.id;

  INSERT INTO public.service_orders (user_id, category, title, amount, details, status)
  VALUES (p_user_id, p_category, p_title, p_amount, COALESCE(p_details, '{}'::jsonb), 'pending')
  RETURNING * INTO v_order;

  INSERT INTO public.transactions (
    user_id, transaction_type, status, amount,
    balance_before, balance_after, description
  ) VALUES (
    p_user_id, 'airtime', 'completed', p_amount,
    COALESCE(v_profile.wallet_balance, 0), v_new_balance,
    p_title
  );

  RETURN jsonb_build_object(
    'order_id', v_order.id,
    'status', v_order.status,
    'new_wallet_balance', v_new_balance
  );
END;
$$;

REVOKE ALL ON FUNCTION public.place_service_order(UUID, TEXT, TEXT, NUMERIC, JSONB) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.place_service_order(UUID, TEXT, TEXT, NUMERIC, JSONB) TO service_role;

-- 4. Atomic process_service_order (service_role only, admin delivers or refunds)
CREATE OR REPLACE FUNCTION public.process_service_order(
  p_order_id UUID,
  p_decision TEXT,
  p_delivery_output TEXT DEFAULT NULL,
  p_admin_note TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_order public.service_orders%ROWTYPE;
  v_profile public.profiles%ROWTYPE;
  v_new_balance NUMERIC;
BEGIN
  IF p_decision NOT IN ('completed', 'refunded') THEN
    RAISE EXCEPTION 'Invalid decision';
  END IF;

  SELECT * INTO v_order
  FROM public.service_orders
  WHERE id = p_order_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Order not found';
  END IF;

  IF v_order.status <> 'pending' THEN
    RAISE EXCEPTION 'Order already processed';
  END IF;

  IF p_decision = 'refunded' THEN
    SELECT * INTO v_profile
    FROM public.profiles
    WHERE user_id = v_order.user_id
    FOR UPDATE;

    IF FOUND THEN
      v_new_balance := COALESCE(v_profile.wallet_balance, 0) + v_order.amount;
      UPDATE public.profiles SET wallet_balance = v_new_balance WHERE id = v_profile.id;
      INSERT INTO public.transactions (
        user_id, transaction_type, status, amount,
        balance_before, balance_after, description
      ) VALUES (
        v_order.user_id, 'wallet_topup', 'refunded', v_order.amount,
        COALESCE(v_profile.wallet_balance, 0), v_new_balance,
        'Refund: ' || v_order.title
      );
    END IF;
  END IF;

  UPDATE public.service_orders
  SET
    status = p_decision,
    delivery_output = COALESCE(p_delivery_output, delivery_output),
    admin_note = p_admin_note,
    processed_at = now()
  WHERE id = v_order.id;

  INSERT INTO public.notifications (user_id, title, body, type)
  VALUES (
    v_order.user_id,
    CASE WHEN p_decision = 'completed' THEN 'Order Completed' ELSE 'Order Refunded' END,
    CASE
      WHEN p_decision = 'completed' THEN v_order.title || ' is ready. Open the app to view your code/details.'
      ELSE v_order.title || ' was refunded (₦' || v_order.amount || ' returned to your wallet).'
    END,
    'transaction'
  );

  RETURN jsonb_build_object('status', p_decision, 'order_id', v_order.id);
END;
$$;

REVOKE ALL ON FUNCTION public.process_service_order(UUID, TEXT, TEXT, TEXT) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.process_service_order(UUID, TEXT, TEXT, TEXT) TO service_role;

-- 5. Atomic "Buy 5, Get 1 Bonus" claim (₦100 per 5 completed purchases)
CREATE OR REPLACE FUNCTION public.claim_loyalty_punch_bonus(p_user_id UUID)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_row public.user_rewards%ROWTYPE;
  v_profile public.profiles%ROWTYPE;
  v_purchase_count INTEGER;
  v_eligible INTEGER;
  v_bonus NUMERIC := 100;
  v_new_balance NUMERIC;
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

  SELECT COUNT(*)::INTEGER INTO v_purchase_count
  FROM public.transactions
  WHERE user_id = p_user_id
    AND status = 'completed'
    AND transaction_type <> 'wallet_topup';

  v_eligible := FLOOR(v_purchase_count / 5.0)::INTEGER - v_row.loyalty_bonuses_claimed;
  IF v_eligible < 1 THEN
    RAISE EXCEPTION 'Complete 5 purchases to unlock your next ₦100 loyalty bonus';
  END IF;

  SELECT * INTO v_profile
  FROM public.profiles
  WHERE user_id = p_user_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Profile not found';
  END IF;

  v_new_balance := COALESCE(v_profile.wallet_balance, 0) + v_bonus;
  UPDATE public.profiles SET wallet_balance = v_new_balance WHERE id = v_profile.id;
  UPDATE public.user_rewards SET loyalty_bonuses_claimed = loyalty_bonuses_claimed + 1 WHERE user_id = p_user_id;

  INSERT INTO public.reward_ledger (user_id, points, kind, description)
  VALUES (p_user_id, 0, 'loyalty_bonus', 'Buy 5, Get 1 Bonus — ₦100 credited to wallet');

  INSERT INTO public.transactions (
    user_id, transaction_type, status, amount,
    balance_before, balance_after, description
  ) VALUES (
    p_user_id, 'wallet_topup', 'completed', v_bonus,
    COALESCE(v_profile.wallet_balance, 0), v_new_balance,
    'Buy 5, Get 1 Loyalty Bonus'
  );

  RETURN jsonb_build_object(
    'claimed', true,
    'bonus_amount', v_bonus,
    'new_wallet_balance', v_new_balance
  );
END;
$$;

REVOKE ALL ON FUNCTION public.claim_loyalty_punch_bonus(UUID) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.claim_loyalty_punch_bonus(UUID) TO service_role;