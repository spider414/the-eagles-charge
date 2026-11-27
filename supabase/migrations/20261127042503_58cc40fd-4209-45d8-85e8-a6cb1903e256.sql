-- 1. Bulk & Scheduled Recharge Groups
CREATE TABLE public.bulk_recharge_groups (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  name TEXT NOT NULL,
  service_type TEXT NOT NULL DEFAULT 'airtime',
  recipients JSONB NOT NULL DEFAULT '[]'::jsonb,
  schedule_frequency TEXT NOT NULL DEFAULT 'none',
  next_run_date DATE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

CREATE INDEX bulk_recharge_groups_user_id_idx ON public.bulk_recharge_groups (user_id, created_at DESC);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.bulk_recharge_groups TO authenticated;
GRANT ALL ON public.bulk_recharge_groups TO service_role;
ALTER TABLE public.bulk_recharge_groups ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users select own bulk groups" ON public.bulk_recharge_groups FOR SELECT TO authenticated USING ((select auth.uid()) = user_id);
CREATE POLICY "Users insert own bulk groups" ON public.bulk_recharge_groups FOR INSERT TO authenticated WITH CHECK ((select auth.uid()) = user_id);
CREATE POLICY "Users update own bulk groups" ON public.bulk_recharge_groups FOR UPDATE TO authenticated USING ((select auth.uid()) = user_id) WITH CHECK ((select auth.uid()) = user_id);
CREATE POLICY "Users delete own bulk groups" ON public.bulk_recharge_groups FOR DELETE TO authenticated USING ((select auth.uid()) = user_id);

-- 2. Bill Split & Group Pay
CREATE TABLE public.bill_splits (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  title TEXT NOT NULL,
  total_amount NUMERIC NOT NULL,
  participants JSONB NOT NULL DEFAULT '[]'::jsonb,
  status TEXT NOT NULL DEFAULT 'open',
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

CREATE INDEX bill_splits_user_id_idx ON public.bill_splits (user_id, created_at DESC);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.bill_splits TO authenticated;
GRANT ALL ON public.bill_splits TO service_role;
ALTER TABLE public.bill_splits ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users select own bill splits" ON public.bill_splits FOR SELECT TO authenticated USING ((select auth.uid()) = user_id);
CREATE POLICY "Users insert own bill splits" ON public.bill_splits FOR INSERT TO authenticated WITH CHECK ((select auth.uid()) = user_id);
CREATE POLICY "Users update own bill splits" ON public.bill_splits FOR UPDATE TO authenticated USING ((select auth.uid()) = user_id) WITH CHECK ((select auth.uid()) = user_id);
CREATE POLICY "Users delete own bill splits" ON public.bill_splits FOR DELETE TO authenticated USING ((select auth.uid()) = user_id);

-- 3. Event Tickets & School/Church Dues
CREATE TABLE public.event_collections (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  title TEXT NOT NULL,
  kind TEXT NOT NULL DEFAULT 'event',
  amount NUMERIC NOT NULL,
  venue_or_note TEXT,
  event_date DATE,
  entries JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

CREATE INDEX event_collections_user_id_idx ON public.event_collections (user_id, created_at DESC);
GRANT SELECT, INSERT, UPDATE, DELETE ON public.event_collections TO authenticated;
GRANT ALL ON public.event_collections TO service_role;
ALTER TABLE public.event_collections ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users select own event collections" ON public.event_collections FOR SELECT TO authenticated USING ((select auth.uid()) = user_id);
CREATE POLICY "Users insert own event collections" ON public.event_collections FOR INSERT TO authenticated WITH CHECK ((select auth.uid()) = user_id);
CREATE POLICY "Users update own event collections" ON public.event_collections FOR UPDATE TO authenticated USING ((select auth.uid()) = user_id) WITH CHECK ((select auth.uid()) = user_id);
CREATE POLICY "Users delete own event collections" ON public.event_collections FOR DELETE TO authenticated USING ((select auth.uid()) = user_id);

-- 4. Airtime-to-Cash Request Desk
CREATE TABLE public.airtime_to_cash_requests (
  id UUID NOT NULL DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID NOT NULL,
  network TEXT NOT NULL,
  phone_number TEXT NOT NULL,
  airtime_amount NUMERIC NOT NULL,
  rate_percent NUMERIC NOT NULL DEFAULT 80,
  payout_amount NUMERIC NOT NULL,
  transfer_reference TEXT,
  status TEXT NOT NULL DEFAULT 'pending',
  admin_note TEXT,
  processed_at TIMESTAMP WITH TIME ZONE,
  created_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now(),
  updated_at TIMESTAMP WITH TIME ZONE NOT NULL DEFAULT now()
);

CREATE INDEX airtime_to_cash_user_id_idx ON public.airtime_to_cash_requests (user_id, created_at DESC);
GRANT SELECT, INSERT ON public.airtime_to_cash_requests TO authenticated;
GRANT ALL ON public.airtime_to_cash_requests TO service_role;
ALTER TABLE public.airtime_to_cash_requests ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users and admins can view airtime to cash requests"
  ON public.airtime_to_cash_requests FOR SELECT TO authenticated
  USING ((select auth.uid()) = user_id OR (select public.has_role((select auth.uid()), 'admin')));

CREATE POLICY "Users can submit pending airtime to cash requests"
  ON public.airtime_to_cash_requests FOR INSERT TO authenticated
  WITH CHECK ((select auth.uid()) = user_id AND status = 'pending' AND airtime_amount >= 500 AND payout_amount <= airtime_amount);

-- Updated-at triggers
CREATE TRIGGER update_bulk_recharge_groups_updated_at BEFORE UPDATE ON public.bulk_recharge_groups
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_bill_splits_updated_at BEFORE UPDATE ON public.bill_splits
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_event_collections_updated_at BEFORE UPDATE ON public.event_collections
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();
CREATE TRIGGER update_airtime_to_cash_updated_at BEFORE UPDATE ON public.airtime_to_cash_requests
  FOR EACH ROW EXECUTE FUNCTION public.update_updated_at_column();

-- Admin atomic approval function (service_role only)
CREATE OR REPLACE FUNCTION public.process_airtime_to_cash(
  p_request_id UUID,
  p_decision TEXT,
  p_admin_note TEXT DEFAULT NULL
)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_req public.airtime_to_cash_requests%ROWTYPE;
  v_profile public.profiles%ROWTYPE;
  v_new_balance NUMERIC;
BEGIN
  IF p_decision NOT IN ('approved', 'rejected') THEN
    RAISE EXCEPTION 'Invalid decision';
  END IF;

  SELECT * INTO v_req
  FROM public.airtime_to_cash_requests
  WHERE id = p_request_id
  FOR UPDATE;

  IF NOT FOUND THEN
    RAISE EXCEPTION 'Request not found';
  END IF;

  IF v_req.status <> 'pending' THEN
    RAISE EXCEPTION 'Request already processed';
  END IF;

  IF p_decision = 'approved' THEN
    SELECT * INTO v_profile
    FROM public.profiles
    WHERE user_id = v_req.user_id
    FOR UPDATE;

    IF NOT FOUND THEN
      RAISE EXCEPTION 'User profile not found';
    END IF;

    v_new_balance := COALESCE(v_profile.wallet_balance, 0) + v_req.payout_amount;
    UPDATE public.profiles SET wallet_balance = v_new_balance WHERE id = v_profile.id;

    INSERT INTO public.transactions (
      user_id, transaction_type, status, amount, phone_number,
      balance_before, balance_after, description
    ) VALUES (
      v_req.user_id, 'wallet_topup', 'completed', v_req.payout_amount, v_req.phone_number,
      COALESCE(v_profile.wallet_balance, 0), v_new_balance,
      'Airtime-to-Cash payout (' || upper(v_req.network) || ' ₦' || v_req.airtime_amount || ')'
    );
  END IF;

  UPDATE public.airtime_to_cash_requests
  SET status = p_decision, admin_note = p_admin_note, processed_at = now()
  WHERE id = v_req.id;

  RETURN jsonb_build_object(
    'status', p_decision,
    'payout_amount', CASE WHEN p_decision = 'approved' THEN v_req.payout_amount ELSE 0 END
  );
END;
$$;

REVOKE ALL ON FUNCTION public.process_airtime_to_cash(UUID, TEXT, TEXT) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.process_airtime_to_cash(UUID, TEXT, TEXT) TO service_role;