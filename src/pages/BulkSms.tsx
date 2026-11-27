import { useEffect, useState, useCallback } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowLeft, MessageSquareText } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/use-toast";
import { useLanguage } from "@/contexts/LanguageContext";
import { supabase } from "@/integrations/supabase/client";
import PageTransition from "@/components/PageTransition";
import ServiceOrderList, { ServiceOrder } from "@/components/ServiceOrderList";

const COST_PER_SMS_PAGE = 5;

const BulkSms = () => {
  const navigate = useNavigate();
  const { user, profile, isLoading, refreshProfile } = useAuth();
  const { toast } = useToast();
  const { formatCurrency } = useLanguage();

  const [senderId, setSenderId] = useState("");
  const [numbersText, setNumbersText] = useState("");
  const [message, setMessage] = useState("");
  const [orders, setOrders] = useState<ServiceOrder[]>([]);
  const [busy, setBusy] = useState(false);

  useEffect(() => { if (!isLoading && !user) navigate("/auth"); }, [user, isLoading, navigate]);

  const loadOrders = useCallback(async () => {
    if (!user) return;
    const { data } = await supabase.from("service_orders" as never).select("*").eq("category", "bulk_sms").order("created_at", { ascending: false }).limit(20);
    setOrders((data as unknown as ServiceOrder[]) ?? []);
  }, [user]);

  useEffect(() => { loadOrders(); }, [loadOrders]);

  const recipients = numbersText.split(/[\n,]+/).map((n) => n.replace(/\D/g, "")).filter((n) => n.length >= 10);
  const pages = Math.max(1, Math.ceil(message.length / 160));
  const total = Math.max(50, recipients.length * pages * COST_PER_SMS_PAGE);

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!senderId.trim() || recipients.length === 0 || !message.trim()) {
      toast({ title: "Enter sender name, valid phone numbers, and your SMS message", variant: "destructive" });
      return;
    }
    setBusy(true);
    try {
      const { data, error } = await supabase.functions.invoke("harmic-tools", {
        body: {
          action: "place_service_order",
          category: "bulk_sms",
          title: `Bulk SMS "${senderId.trim()}" (${recipients.length} recipients)`,
          amount: total,
          details: { SenderID: senderId.trim().slice(0, 11), Recipients: recipients.length, Pages: pages, Message: message.trim().slice(0, 200) },
        },
      });
      if (error || data?.error) throw new Error(data?.error || error?.message);
      toast({ title: "Bulk SMS campaign submitted!" });
      setNumbersText(""); setMessage("");
      await Promise.all([loadOrders(), refreshProfile()]);
    } catch (err) {
      toast({ title: "Submission failed", description: err instanceof Error ? err.message : "Try again", variant: "destructive" });
    } finally { setBusy(false); }
  };

  return (
    <PageTransition>
      <div className="min-h-screen bg-background pb-12">
        <header className="sticky top-0 z-40 border-b border-border/50 bg-background/95 backdrop-blur-xl pt-[env(safe-area-inset-top)]">
          <div className="container flex h-14 items-center justify-between">
            <div className="flex items-center gap-3">
              <Link to="/dashboard"><Button variant="ghost" size="icon"><ArrowLeft className="h-5 w-5" /></Button></Link>
              <h1 className="text-lg font-bold">Bulk SMS</h1>
            </div>
            <span className="text-xs text-muted-foreground">{formatCurrency(profile?.wallet_balance ?? 0)}</span>
          </div>
        </header>
        <main className="container max-w-xl py-4 space-y-4">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm flex items-center gap-2"><MessageSquareText className="h-4 w-4 text-primary" /> Send Bulk SMS (₦{COST_PER_SMS_PAGE}/SMS)</CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={submit} className="space-y-3">
                <Input maxLength={11} placeholder="Sender Name (max 11 chars, e.g. MyChurch)" value={senderId} onChange={(e) => setSenderId(e.target.value)} />
                <Textarea rows={2} placeholder="Phone numbers separated by commas or new lines" value={numbersText} onChange={(e) => setNumbersText(e.target.value)} />
                <Textarea rows={3} placeholder="Type your SMS message..." value={message} onChange={(e) => setMessage(e.target.value)} />
                <div className="flex items-center justify-between text-xs text-muted-foreground">
                  <span>{recipients.length} numbers • {pages} page(s)</span>
                  <span className="font-semibold text-foreground">Total: {formatCurrency(recipients.length > 0 ? total : 0)}</span>
                </div>
                <Button type="submit" className="w-full gradient-gold text-secondary-foreground" disabled={busy || recipients.length === 0}>
                  Send Bulk SMS ({formatCurrency(recipients.length > 0 ? total : 0)})
                </Button>
              </form>
            </CardContent>
          </Card>
          <ServiceOrderList orders={orders} deliveryPlaceholder="Delivery report / batch ID..." onRefresh={loadOrders} />
        </main>
      </div>
    </PageTransition>
  );
};
export default BulkSms;