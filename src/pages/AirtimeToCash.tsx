import { useEffect, useState, useCallback } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowLeft, ArrowLeftRight, CheckCircle2, XCircle, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useAuth } from "@/contexts/AuthContext";
import { useIsAdmin } from "@/hooks/useIsAdmin";
import { useToast } from "@/hooks/use-toast";
import { useLanguage } from "@/contexts/LanguageContext";
import { supabase } from "@/integrations/supabase/client";
import PageTransition from "@/components/PageTransition";

interface A2CRequest {
  id: string;
  user_id: string;
  network: string;
  phone_number: string;
  airtime_amount: number;
  rate_percent: number;
  payout_amount: number;
  transfer_reference: string | null;
  status: string;
  created_at: string;
}

const RATE_PERCENT = 80;

const AirtimeToCash = () => {
  const navigate = useNavigate();
  const { user, isLoading, refreshProfile } = useAuth();
  const { isAdmin } = useIsAdmin();
  const { toast } = useToast();
  const { formatCurrency } = useLanguage();

  const [requests, setRequests] = useState<A2CRequest[]>([]);
  const [network, setNetwork] = useState("mtn");
  const [phone, setPhone] = useState("");
  const [amount, setAmount] = useState("");
  const [reference, setReference] = useState("");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!isLoading && !user) navigate("/auth");
  }, [user, isLoading, navigate]);

  const loadRequests = useCallback(async () => {
    if (!user) return;
    const { data } = await supabase
      .from("airtime_to_cash_requests" as never)
      .select("*")
      .order("created_at", { ascending: false })
      .limit(30);
    setRequests((data as unknown as A2CRequest[]) ?? []);
  }, [user]);

  useEffect(() => { loadRequests(); }, [loadRequests]);

  const airtimeAmt = Math.max(0, Number(amount) || 0);
  const payout = Math.floor((airtimeAmt * RATE_PERCENT) / 100);

  const submitRequest = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || airtimeAmt < 500 || phone.replace(/\D/g, "").length < 10) {
      toast({ title: "Enter a valid phone number and airtime amount (minimum ₦500)", variant: "destructive" });
      return;
    }
    setBusy(true);
    const { error } = await supabase.from("airtime_to_cash_requests" as never).insert({
      user_id: user.id,
      network,
      phone_number: phone.trim(),
      airtime_amount: airtimeAmt,
      rate_percent: RATE_PERCENT,
      payout_amount: payout,
      transfer_reference: reference.trim() || null,
      status: "pending",
    } as never);
    setBusy(false);
    if (error) {
      toast({ title: "Could not submit request", description: error.message, variant: "destructive" });
      return;
    }
    setPhone(""); setAmount(""); setReference("");
    toast({ title: "Request submitted!", description: "Once your airtime transfer is confirmed, your wallet will be credited." });
    loadRequests();
  };

  const processRequest = async (id: string, decision: "approved" | "rejected") => {
    setBusy(true);
    try {
      const { data, error } = await supabase.functions.invoke("harmic-tools", {
        body: { action: "process_airtime_to_cash", request_id: id, decision },
      });
      if (error || data?.error) throw new Error(data?.error || error?.message);
      toast({ title: decision === "approved" ? "Approved & wallet credited!" : "Request rejected" });
      await Promise.all([loadRequests(), refreshProfile()]);
    } catch (err) {
      toast({ title: "Action failed", description: err instanceof Error ? err.message : "Try again", variant: "destructive" });
    } finally {
      setBusy(false);
    }
  };

  return (
    <PageTransition>
      <div className="min-h-screen bg-background pb-12">
        <header className="sticky top-0 z-40 border-b border-border/50 bg-background/95 backdrop-blur-xl pt-[env(safe-area-inset-top)]">
          <div className="container flex h-14 items-center gap-3">
            <Link to="/dashboard"><Button variant="ghost" size="icon"><ArrowLeft className="h-5 w-5" /></Button></Link>
            <h1 className="text-lg font-bold">Airtime to Cash</h1>
          </div>
        </header>

        <main className="container max-w-xl py-4 space-y-4">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm flex items-center gap-2"><ArrowLeftRight className="h-4 w-4 text-primary" /> Convert Excess Airtime to Wallet Cash ({RATE_PERCENT}% Rate)</CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={submitRequest} className="space-y-2.5">
                <div className="grid grid-cols-2 gap-2">
                  <Select value={network} onValueChange={setNetwork}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="mtn">MTN</SelectItem>
                      <SelectItem value="glo">Glo</SelectItem>
                      <SelectItem value="airtel">Airtel</SelectItem>
                      <SelectItem value="9mobile">9mobile</SelectItem>
                    </SelectContent>
                  </Select>
                  <Input type="number" min={500} placeholder="Airtime Amount (₦)" value={amount} onChange={(e) => setAmount(e.target.value)} />
                </div>
                <Input placeholder="Sender Phone Number" value={phone} onChange={(e) => setPhone(e.target.value)} />
                <Input placeholder="Share & Sell Reference / Note (optional)" value={reference} onChange={(e) => setReference(e.target.value)} />
                <div className="rounded-lg bg-muted/50 p-3 flex items-center justify-between text-sm">
                  <span className="text-muted-foreground">You receive in Wallet</span>
                  <span className="font-bold text-emerald-500">{formatCurrency(payout)}</span>
                </div>
                <Button type="submit" className="w-full gradient-gold text-secondary-foreground" disabled={busy}>
                  Submit Conversion Request
                </Button>
              </form>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm flex items-center gap-2">
                {isAdmin && <ShieldCheck className="h-4 w-4 text-primary" />}
                {isAdmin ? "All Requests (Admin Desk)" : "Your Conversion Requests"}
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2.5">
              {requests.length === 0 ? (
                <p className="text-sm text-muted-foreground text-center py-4">No conversion requests yet.</p>
              ) : (
                requests.map((req) => (
                  <div key={req.id} className="p-3 rounded-lg border border-border/50 space-y-2">
                    <div className="flex items-center justify-between text-sm">
                      <span className="font-semibold uppercase">{req.network} • {formatCurrency(req.airtime_amount)} → {formatCurrency(req.payout_amount)}</span>
                      <span className={`text-xs font-semibold uppercase ${req.status === "approved" ? "text-emerald-500" : req.status === "rejected" ? "text-destructive" : "text-amber-500"}`}>
                        {req.status}
                      </span>
                    </div>
                    <p className="text-xs text-muted-foreground">From: {req.phone_number}{req.transfer_reference ? ` • Ref: ${req.transfer_reference}` : ""}</p>
                    {isAdmin && req.status === "pending" && (
                      <div className="flex gap-2 pt-1">
                        <Button size="sm" disabled={busy} onClick={() => processRequest(req.id, "approved")}>
                          <CheckCircle2 className="h-3.5 w-3.5 mr-1" /> Approve & Credit
                        </Button>
                        <Button size="sm" variant="destructive" disabled={busy} onClick={() => processRequest(req.id, "rejected")}>
                          <XCircle className="h-3.5 w-3.5 mr-1" /> Reject
                        </Button>
                      </div>
                    )}
                  </div>
                ))
              )}
            </CardContent>
          </Card>
        </main>
      </div>
    </PageTransition>
  );
};

export default AirtimeToCash;