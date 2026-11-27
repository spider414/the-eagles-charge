import { useEffect, useState, useCallback } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowLeft, Printer } from "lucide-react";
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

const RechargePins = () => {
  const navigate = useNavigate();
  const { user, profile, isLoading, refreshProfile } = useAuth();
  const { toast } = useToast();
  const { formatCurrency } = useLanguage();

  const [network, setNetwork] = useState("MTN");
  const [denomination, setDenomination] = useState("100");
  const [qty, setQty] = useState("5");
  const [shopLabel, setShopLabel] = useState("");
  const [orders, setOrders] = useState<ServiceOrder[]>([]);
  const [busy, setBusy] = useState(false);

  useEffect(() => { if (!isLoading && !user) navigate("/auth"); }, [user, isLoading, navigate]);

  const loadOrders = useCallback(async () => {
    if (!user) return;
    const { data } = await supabase.from("service_orders" as never).select("*").eq("category", "recharge_pin").order("created_at", { ascending: false }).limit(20);
    setOrders((data as unknown as ServiceOrder[]) ?? []);
  }, [user]);

  useEffect(() => { loadOrders(); }, [loadOrders]);

  const count = Math.max(1, Math.min(100, Number(qty) || 1));
  const total = Number(denomination) * count;

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const { data, error } = await supabase.functions.invoke("harmic-tools", {
        body: {
          action: "place_service_order",
          category: "recharge_pin",
          title: `${count}x ${network} ₦${denomination} e-PINs`,
          amount: total,
          details: { Network: network, Value: `₦${denomination}`, Quantity: count, Business: shopLabel.trim() || "Harmic Agent" },
        },
      });
      if (error || data?.error) throw new Error(data?.error || error?.message);
      toast({ title: "e-PIN order submitted!", description: "Once fulfilled, tap Print on the order card to print your recharge vouchers." });
      await Promise.all([loadOrders(), refreshProfile()]);
    } catch (err) {
      toast({ title: "Order failed", description: err instanceof Error ? err.message : "Try again", variant: "destructive" });
    } finally { setBusy(false); }
  };

  return (
    <PageTransition>
      <div className="min-h-screen bg-background pb-12">
        <header className="sticky top-0 z-40 border-b border-border/50 bg-background/95 backdrop-blur-xl pt-[env(safe-area-inset-top)]">
          <div className="container flex h-14 items-center justify-between">
            <div className="flex items-center gap-3">
              <Link to="/dashboard"><Button variant="ghost" size="icon"><ArrowLeft className="h-5 w-5" /></Button></Link>
              <h1 className="text-lg font-bold">Recharge Card PIN Printing</h1>
            </div>
            <span className="text-xs text-muted-foreground">{formatCurrency(profile?.wallet_balance ?? 0)}</span>
          </div>
        </header>
        <main className="container max-w-xl py-4 space-y-4">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm flex items-center gap-2"><Printer className="h-4 w-4 text-primary" /> Generate Printable e-PINs</CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={submit} className="space-y-3">
                <div className="grid grid-cols-3 gap-2">
                  <Select value={network} onValueChange={setNetwork}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="MTN">MTN</SelectItem>
                      <SelectItem value="Glo">Glo</SelectItem>
                      <SelectItem value="Airtel">Airtel</SelectItem>
                      <SelectItem value="9mobile">9mobile</SelectItem>
                    </SelectContent>
                  </Select>
                  <Select value={denomination} onValueChange={setDenomination}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="100">₦100</SelectItem>
                      <SelectItem value="200">₦200</SelectItem>
                      <SelectItem value="500">₦500</SelectItem>
                      <SelectItem value="1000">₦1,000</SelectItem>
                    </SelectContent>
                  </Select>
                  <Input type="number" min={1} max={100} value={qty} onChange={(e) => setQty(e.target.value)} placeholder="Qty" />
                </div>
                <Input placeholder="Your Shop Name on Printed Card (optional)" value={shopLabel} onChange={(e) => setShopLabel(e.target.value)} />
                <Button type="submit" className="w-full gradient-gold text-secondary-foreground" disabled={busy}>
                  Order {count} PINs ({formatCurrency(total)})
                </Button>
              </form>
            </CardContent>
          </Card>
          <ServiceOrderList orders={orders} deliveryPlaceholder="Paste Serial & PINs (one per line)..." printable onRefresh={loadOrders} />
        </main>
      </div>
    </PageTransition>
  );
};
export default RechargePins;