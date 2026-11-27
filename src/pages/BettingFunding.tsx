import { useEffect, useState, useCallback } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowLeft, Trophy } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/use-toast";
import { useLanguage } from "@/contexts/LanguageContext";
import { supabase } from "@/integrations/supabase/client";
import PageTransition from "@/components/PageTransition";
import ServiceOrderList, { ServiceOrder } from "@/components/ServiceOrderList";

const PLATFORMS = ["SportyBet", "Bet9ja", "1xBet", "BetKing", "MSport", "BangBet", "MerryBet"];

const BettingFunding = () => {
  const navigate = useNavigate();
  const { user, profile, isLoading, refreshProfile } = useAuth();
  const { toast } = useToast();
  const { formatCurrency } = useLanguage();

  const [platform, setPlatform] = useState(PLATFORMS[0]);
  const [customerId, setCustomerId] = useState("");
  const [amount, setAmount] = useState("");
  const [orders, setOrders] = useState<ServiceOrder[]>([]);
  const [busy, setBusy] = useState(false);

  useEffect(() => { if (!isLoading && !user) navigate("/auth"); }, [user, isLoading, navigate]);

  const loadOrders = useCallback(async () => {
    if (!user) return;
    const { data } = await supabase.from("service_orders" as never).select("*").eq("category", "betting").order("created_at", { ascending: false }).limit(20);
    setOrders((data as unknown as ServiceOrder[]) ?? []);
  }, [user]);

  useEffect(() => { loadOrders(); }, [loadOrders]);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const amt = Number(amount);
    if (!customerId.trim() || !Number.isFinite(amt) || amt < 100) {
      toast({ title: "Enter your Betting User ID and at least ₦100", variant: "destructive" });
      return;
    }
    setBusy(true);
    try {
      const { data, error } = await supabase.functions.invoke("harmic-tools", {
        body: {
          action: "place_service_order",
          category: "betting",
          title: `${platform} Top-up (${customerId.trim()})`,
          amount: amt,
          details: { Platform: platform, UserID: customerId.trim() },
        },
      });
      if (error || data?.error) throw new Error(data?.error || error?.message);
      toast({ title: "Betting wallet order submitted!" });
      setCustomerId(""); setAmount("");
      await Promise.all([loadOrders(), refreshProfile()]);
    } catch (err) {
      toast({ title: "Top-up failed", description: err instanceof Error ? err.message : "Try again", variant: "destructive" });
    } finally { setBusy(false); }
  };

  return (
    <PageTransition>
      <div className="min-h-screen bg-background pb-12">
        <header className="sticky top-0 z-40 border-b border-border/50 bg-background/95 backdrop-blur-xl pt-[env(safe-area-inset-top)]">
          <div className="container flex h-14 items-center justify-between">
            <div className="flex items-center gap-3">
              <Link to="/dashboard"><Button variant="ghost" size="icon"><ArrowLeft className="h-5 w-5" /></Button></Link>
              <h1 className="text-lg font-bold">Betting Wallet Funding</h1>
            </div>
            <span className="text-xs text-muted-foreground">{formatCurrency(profile?.wallet_balance ?? 0)}</span>
          </div>
        </header>
        <main className="container max-w-xl py-4 space-y-4">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm flex items-center gap-2"><Trophy className="h-4 w-4 text-primary" /> Fund Betting Account</CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={submit} className="space-y-3">
                <Select value={platform} onValueChange={setPlatform}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{PLATFORMS.map((p) => <SelectItem key={p} value={p}>{p}</SelectItem>)}</SelectContent>
                </Select>
                <Input placeholder="Betting User ID / Account Number" value={customerId} onChange={(e) => setCustomerId(e.target.value)} />
                <Input type="number" min={100} placeholder="Amount (₦)" value={amount} onChange={(e) => setAmount(e.target.value)} />
                <Button type="submit" className="w-full gradient-gold text-secondary-foreground" disabled={busy}>
                  Fund Betting Wallet
                </Button>
              </form>
            </CardContent>
          </Card>
          <ServiceOrderList orders={orders} deliveryPlaceholder="Funding reference / confirmation..." onRefresh={loadOrders} />
        </main>
      </div>
    </PageTransition>
  );
};
export default BettingFunding;