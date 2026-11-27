import { useEffect, useState, useCallback } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowLeft, Gift } from "lucide-react";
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

const BRANDS = ["Apple / iTunes", "PlayStation (PSN)", "Steam", "Amazon", "Netflix", "Google Play"];
const PACKAGES = [
  { label: "$10 Card", naira: 16500 },
  { label: "$25 Card", naira: 40500 },
  { label: "$50 Card", naira: 80000 },
  { label: "$100 Card", naira: 158000 },
];

const GiftCards = () => {
  const navigate = useNavigate();
  const { user, profile, isLoading, refreshProfile } = useAuth();
  const { toast } = useToast();
  const { formatCurrency } = useLanguage();

  const [brand, setBrand] = useState(BRANDS[0]);
  const [pkgIdx, setPkgIdx] = useState("0");
  const [recipientEmail, setRecipientEmail] = useState("");
  const [orders, setOrders] = useState<ServiceOrder[]>([]);
  const [busy, setBusy] = useState(false);

  useEffect(() => { if (!isLoading && !user) navigate("/auth"); }, [user, isLoading, navigate]);

  const loadOrders = useCallback(async () => {
    if (!user) return;
    const { data } = await supabase.from("service_orders" as never).select("*").eq("category", "gift_card").order("created_at", { ascending: false }).limit(20);
    setOrders((data as unknown as ServiceOrder[]) ?? []);
  }, [user]);

  useEffect(() => { loadOrders(); }, [loadOrders]);

  const pkg = PACKAGES[Number(pkgIdx)] ?? PACKAGES[0];

  const placeOrder = async (e: React.FormEvent) => {
    e.preventDefault();
    setBusy(true);
    try {
      const { data, error } = await supabase.functions.invoke("harmic-tools", {
        body: {
          action: "place_service_order",
          category: "gift_card",
          title: `${brand} ${pkg.label}`,
          amount: pkg.naira,
          details: { Brand: brand, Value: pkg.label, Delivery: recipientEmail.trim() || "In-app" },
        },
      });
      if (error || data?.error) throw new Error(data?.error || error?.message);
      toast({ title: "Gift card order placed!", description: "Your voucher code will appear below once fulfilled." });
      setRecipientEmail("");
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
              <h1 className="text-lg font-bold">Gift Cards & Vouchers</h1>
            </div>
            <span className="text-xs text-muted-foreground">{formatCurrency(profile?.wallet_balance ?? 0)}</span>
          </div>
        </header>
        <main className="container max-w-xl py-4 space-y-4">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm flex items-center gap-2"><Gift className="h-4 w-4 text-primary" /> Order Digital Gift Card</CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={placeOrder} className="space-y-3">
                <Select value={brand} onValueChange={setBrand}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{BRANDS.map((b) => <SelectItem key={b} value={b}>{b}</SelectItem>)}</SelectContent>
                </Select>
                <Select value={pkgIdx} onValueChange={setPkgIdx}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>{PACKAGES.map((p, i) => <SelectItem key={p.label} value={String(i)}>{p.label} — {formatCurrency(p.naira)}</SelectItem>)}</SelectContent>
                </Select>
                <Input placeholder="Recipient Email / Note (optional)" value={recipientEmail} onChange={(e) => setRecipientEmail(e.target.value)} />
                <Button type="submit" className="w-full gradient-gold text-secondary-foreground" disabled={busy}>
                  Pay {formatCurrency(pkg.naira)} from Wallet
                </Button>
              </form>
            </CardContent>
          </Card>
          <ServiceOrderList orders={orders} deliveryPlaceholder="Paste Gift Card Voucher Code..." onRefresh={loadOrders} />
        </main>
      </div>
    </PageTransition>
  );
};
export default GiftCards;