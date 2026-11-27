import { useEffect, useState, useCallback } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowLeft, Store, Calculator, Share2, Save } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Label } from "@/components/ui/label";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/use-toast";
import { useLanguage } from "@/contexts/LanguageContext";
import { supabase } from "@/integrations/supabase/client";
import PageTransition from "@/components/PageTransition";

const ResellerMode = () => {
  const navigate = useNavigate();
  const { user, isLoading } = useAuth();
  const { toast } = useToast();
  const { formatCurrency } = useLanguage();

  const [enabled, setEnabled] = useState(false);
  const [shopName, setShopName] = useState("");
  const [businessPhone, setBusinessPhone] = useState("");
  const [markup, setMarkup] = useState("5");
  const [saving, setSaving] = useState(false);

  // Profit & customer receipt calculator
  const [costPrice, setCostPrice] = useState("1000");
  const [serviceLabel, setServiceLabel] = useState("MTN 3GB Data");
  const [customerPhone, setCustomerPhone] = useState("");

  useEffect(() => {
    if (!isLoading && !user) navigate("/auth");
  }, [user, isLoading, navigate]);

  const loadProfile = useCallback(async () => {
    if (!user) return;
    const { data } = await supabase
      .from("reseller_profiles" as never)
      .select("*")
      .eq("user_id", user.id)
      .maybeSingle();
    if (data) {
      const row = data as unknown as {
        enabled: boolean;
        shop_name: string;
        business_phone: string | null;
        default_markup_percent: number;
      };
      setEnabled(row.enabled);
      setShopName(row.shop_name || "");
      setBusinessPhone(row.business_phone || "");
      setMarkup(String(row.default_markup_percent ?? 5));
    }
  }, [user]);

  useEffect(() => { loadProfile(); }, [loadProfile]);

  const saveSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    const pct = Number(markup);
    if (!user || !Number.isFinite(pct) || pct < 0 || pct > 100) {
      toast({ title: "Enter a markup percentage between 0 and 100", variant: "destructive" });
      return;
    }
    setSaving(true);
    const { error } = await supabase
      .from("reseller_profiles" as never)
      .upsert(
        {
          user_id: user.id,
          enabled,
          shop_name: shopName.trim() || "My VTU Shop",
          business_phone: businessPhone.trim() || null,
          default_markup_percent: pct,
        } as never,
        { onConflict: "user_id" }
      );
    setSaving(false);
    if (error) {
      toast({ title: "Could not save reseller settings", description: error.message, variant: "destructive" });
      return;
    }
    toast({ title: "Reseller profile saved!" });
  };

  const cost = Math.max(0, Number(costPrice) || 0);
  const pct = Math.max(0, Number(markup) || 0);
  const profit = Math.round((cost * pct) / 100);
  const sellingPrice = cost + profit;

  const shareCustomerReceipt = () => {
    const shop = shopName.trim() || "My VTU Shop";
    const msg = `*${shop} — CUSTOMER RECEIPT*\nService: ${serviceLabel || "Recharge"}\nRecipient: ${customerPhone || "Customer"}\nAmount Paid: *${formatCurrency(sellingPrice)}*\nStatus: COMPLETED ✅\nDate: ${new Date().toLocaleString()}${businessPhone ? `\nSupport: ${businessPhone}` : ""}`;
    const phone = customerPhone.replace(/\D/g, "").replace(/^0/, "234");
    window.open(`https://wa.me/${phone}?text=${encodeURIComponent(msg)}`, "_blank");
  };

  return (
    <PageTransition>
      <div className="min-h-screen bg-background pb-12">
        <header className="sticky top-0 z-40 border-b border-border/50 bg-background/95 backdrop-blur-xl pt-[env(safe-area-inset-top)]">
          <div className="container flex h-14 items-center gap-3">
            <Link to="/dashboard"><Button variant="ghost" size="icon"><ArrowLeft className="h-5 w-5" /></Button></Link>
            <h1 className="text-lg font-bold">Reseller / Agent Mode</h1>
          </div>
        </header>

        <main className="container max-w-xl py-4 space-y-4">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm flex items-center gap-2"><Store className="h-4 w-4 text-primary" /> Your Shop Branding</CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={saveSettings} className="space-y-3">
                <div className="flex items-center justify-between">
                  <Label htmlFor="agent-toggle">Enable Agent Mode</Label>
                  <Switch id="agent-toggle" checked={enabled} onCheckedChange={setEnabled} />
                </div>
                <Input placeholder="Shop Name (shown on customer receipts)" value={shopName} onChange={(e) => setShopName(e.target.value)} />
                <div className="grid grid-cols-2 gap-2">
                  <Input placeholder="Shop WhatsApp / Phone" value={businessPhone} onChange={(e) => setBusinessPhone(e.target.value)} />
                  <Input type="number" min={0} max={100} placeholder="Default Profit (%)" value={markup} onChange={(e) => setMarkup(e.target.value)} />
                </div>
                <Button type="submit" className="w-full" disabled={saving}>
                  <Save className="h-4 w-4 mr-1.5" /> Save Agent Settings
                </Button>
              </form>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm flex items-center gap-2"><Calculator className="h-4 w-4 text-primary" /> Profit & Branded Receipt Generator</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <Input placeholder="Service sold (e.g. MTN 3GB Data)" value={serviceLabel} onChange={(e) => setServiceLabel(e.target.value)} />
              <div className="grid grid-cols-2 gap-2">
                <Input type="number" min={0} placeholder="Your Cost (₦)" value={costPrice} onChange={(e) => setCostPrice(e.target.value)} />
                <Input placeholder="Customer Phone" value={customerPhone} onChange={(e) => setCustomerPhone(e.target.value)} />
              </div>
              <div className="grid grid-cols-3 gap-2 rounded-lg bg-muted/50 p-3 text-center">
                <div>
                  <p className="text-[11px] text-muted-foreground">Cost</p>
                  <p className="font-semibold text-sm">{formatCurrency(cost)}</p>
                </div>
                <div>
                  <p className="text-[11px] text-muted-foreground">Your Profit</p>
                  <p className="font-semibold text-sm text-emerald-500">+{formatCurrency(profit)}</p>
                </div>
                <div>
                  <p className="text-[11px] text-muted-foreground">Charge Customer</p>
                  <p className="font-bold text-sm">{formatCurrency(sellingPrice)}</p>
                </div>
              </div>
              <Button className="w-full gradient-gold text-secondary-foreground" onClick={shareCustomerReceipt}>
                <Share2 className="h-4 w-4 mr-1.5" /> Share Branded Receipt on WhatsApp
              </Button>
            </CardContent>
          </Card>
        </main>
      </div>
    </PageTransition>
  );
};

export default ResellerMode;