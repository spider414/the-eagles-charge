import { createClient } from "npm:@supabase/supabase-js@2";
import { corsHeaders } from "npm:@supabase/supabase-js@2/cors";

const json = (body: unknown, status = 200) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });

Deno.serve(async (req) => {
  if (req.method === "OPTIONS") {
    return new Response("ok", { headers: corsHeaders });
  }

  try {
    const supabaseUrl = Deno.env.get("SUPABASE_URL");
    const serviceKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
    const anonKey = Deno.env.get("SUPABASE_ANON_KEY");
    if (!supabaseUrl || !serviceKey || !anonKey) {
      return json({ error: "Server configuration missing" }, 500);
    }

    const authHeader = req.headers.get("Authorization");
    if (!authHeader?.startsWith("Bearer ")) {
      return json({ error: "Unauthorized" }, 401);
    }

    const userClient = createClient(supabaseUrl, anonKey, {
      global: { headers: { Authorization: authHeader } },
    });
    const { data: userData, error: userErr } = await userClient.auth.getUser();
    if (userErr || !userData?.user) {
      return json({ error: "Unauthorized" }, 401);
    }
    const userId = userData.user.id;

    const body = await req.json().catch(() => ({}));
    const action = typeof body?.action === "string" ? body.action : "";

    const admin = createClient(supabaseUrl, serviceKey);

    if (action === "claim_checkin") {
      const { data, error } = await admin.rpc("claim_daily_checkin", {
        p_user_id: userId,
      });
      if (error) return json({ error: error.message }, 400);
      return json(data);
    }

    if (action === "redeem_points") {
      const points = Number(body?.points);
      if (!Number.isInteger(points) || points < 100 || points % 100 !== 0) {
        return json({ error: "Redeem in multiples of 100 points (minimum 100)" }, 400);
      }
      const { data, error } = await admin.rpc("redeem_reward_points", {
        p_user_id: userId,
        p_points: points,
      });
      if (error) return json({ error: error.message }, 400);
      return json(data);
    }

    if (action === "savings_deposit") {
      const goalId = typeof body?.goal_id === "string" ? body.goal_id : "";
      const amount = Number(body?.amount);
      if (!goalId || !Number.isFinite(amount) || amount < 100) {
        return json({ error: "Valid goal and amount (minimum ₦100) required" }, 400);
      }
      const { data, error } = await admin.rpc("savings_deposit", {
        p_user_id: userId,
        p_goal_id: goalId,
        p_amount: amount,
      });
      if (error) return json({ error: error.message }, 400);
      return json(data);
    }

    if (action === "savings_withdraw") {
      const goalId = typeof body?.goal_id === "string" ? body.goal_id : "";
      const amount = Number(body?.amount);
      if (!goalId || !Number.isFinite(amount) || amount < 100) {
        return json({ error: "Valid goal and amount (minimum ₦100) required" }, 400);
      }
      const { data, error } = await admin.rpc("savings_withdraw", {
        p_user_id: userId,
        p_goal_id: goalId,
        p_amount: amount,
      });
      if (error) return json({ error: error.message }, 400);
      return json(data);
    }

    if (action === "process_airtime_to_cash") {
      const { data: isAdmin } = await admin.rpc("has_role", {
        _user_id: userId,
        _role: "admin",
      });
      if (!isAdmin) return json({ error: "Admin access required" }, 403);
      const requestId = typeof body?.request_id === "string" ? body.request_id : "";
      const decision = body?.decision === "approved" || body?.decision === "rejected" ? body.decision : "";
      const adminNote = typeof body?.admin_note === "string" ? body.admin_note : null;
      if (!requestId || !decision) return json({ error: "request_id and decision required" }, 400);
      const { data, error } = await admin.rpc("process_airtime_to_cash", {
        p_request_id: requestId,
        p_decision: decision,
        p_admin_note: adminNote,
      });
      if (error) return json({ error: error.message }, 400);
      return json(data);
    }

    if (action === "place_service_order") {
      const category = typeof body?.category === "string" ? body.category : "";
      const title = typeof body?.title === "string" ? body.title.trim() : "";
      const amount = Number(body?.amount);
      const details = body?.details && typeof body.details === "object" ? body.details : {};
      if (!category || !title || !Number.isFinite(amount) || amount < 50) {
        return json({ error: "Valid category, title, and amount (₦50+) required" }, 400);
      }
      const { data, error } = await admin.rpc("place_service_order", {
        p_user_id: userId,
        p_category: category,
        p_title: title,
        p_amount: amount,
        p_details: details,
      });
      if (error) return json({ error: error.message }, 400);
      return json(data);
    }

    if (action === "process_service_order") {
      const { data: isAdmin } = await admin.rpc("has_role", {
        _user_id: userId,
        _role: "admin",
      });
      if (!isAdmin) return json({ error: "Admin access required" }, 403);
      const orderId = typeof body?.order_id === "string" ? body.order_id : "";
      const decision = body?.decision === "completed" || body?.decision === "refunded" ? body.decision : "";
      const deliveryOutput = typeof body?.delivery_output === "string" ? body.delivery_output : null;
      const adminNote = typeof body?.admin_note === "string" ? body.admin_note : null;
      if (!orderId || !decision) return json({ error: "order_id and decision required" }, 400);
      const { data, error } = await admin.rpc("process_service_order", {
        p_order_id: orderId,
        p_decision: decision,
        p_delivery_output: deliveryOutput,
        p_admin_note: adminNote,
      });
      if (error) return json({ error: error.message }, 400);
      return json(data);
    }

    if (action === "claim_loyalty_punch_bonus") {
      const { data, error } = await admin.rpc("claim_loyalty_punch_bonus", {
        p_user_id: userId,
      });
      if (error) return json({ error: error.message }, 400);
      return json(data);
    }

    return json({ error: "Unknown action" }, 400);
  } catch (err) {
    const msg = err instanceof Error ? err.message : "Unexpected error";
    return json({ error: msg }, 500);
  }
});