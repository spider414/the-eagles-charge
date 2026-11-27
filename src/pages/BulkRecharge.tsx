import { useEffect, useState, useCallback } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowLeft, Users, Plus, Send, Trash2, CalendarClock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/use-toast";
import { useLanguage } from "@/contexts/LanguageContext";
import { supabase } from "@/integrations/supabase/client";
import PageTransition from "@/components/PageTransition";
import { useWalletPayment } from "@/hooks/useWalletPayment";

interface Recipient {
  name: string;
  phone: string;
  network: "mtn" | "glo" | "airtel" | "9mobile";
  amount: number;
}

interface BulkGroup {
  id: string;
  name: string;
  service_type: string;
  recipients: Recipient[];
  schedule_frequency: string;
  next_run_date: string | null;
}

const BulkRecharge = () => {
  const navigate = useNavigate();
  const { user, profile, isLoading, refreshProfile } = useAuth();
  const { toast } = useToast();
  const { formatCurrency } = useLanguage();
  const { payWithWallet } = useWalletPayment();

  const [groups, setGroups] = useState<BulkGroup[]>([]);
  const [groupName, setGroupName] = useState("");
  const [schedule, setSchedule] = useState("none");
  const [network, setNetwork] = useState<Recipient["network"]>("mtn");
  const [amount, setAmount] = useState("500");
  const [phonesText, setPhonesText] = useState("");
  const [sendingId, setSendingId] = useState<string | null>(null);

  useEffect(() => {
    if (!isLoading && !user) navigate("/auth");
  }, [user, isLoading, navigate]);

  const loadGroups = useCallback(async () => {
    if (!user) return;
    const { data } = await supabase
      .from("bulk_recharge_groups" as never)
      .select("*")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false });
    setGroups((data as unknown as BulkGroup[]) ?? []);
  }, [user]);

  useEffect(() => { loadGroups(); }, [loadGroups]);

  const createGroup = async (e: React.FormEvent) => {
    e.preventDefault();
    const amt = Number(amount);
    const phones = phonesText
      .split(/[\n,]+/)
      .map((p) => p.replace(/\D/g, ""))
      .filter((p) => p.length >= 10);
    if (!user || !groupName.trim() || !Number.isFinite(amt) || amt < 50 || phones.length === 0) {
      toast({ title: "Enter a group name, amount (₦50+), and at least 1 valid phone number", variant: "destructive" });
      return;
    }
    const recipients: Recipient[] = phones.map((phone, i) => ({
      name: `Member ${i + 1}`,
      phone,
      network,
      amount: amt,
    }));
    const { error } = await supabase.from("bulk_recharge_groups" as never).insert({
      user_id: user.id,
      name: groupName.trim(),
      service_type: "airtime",
      recipients,
      schedule_frequency: schedule,
    } as never);
    if (error) {
      toast({ title: "Could not save group", description: error.message, variant: "destructive" });
      return;
    }
    setGroupName(""); setPhonesText("");
    toast({ title: "Bulk recharge group saved!" });
    loadGroups();
  };

  const sendBulkAirtime = async (group: BulkGroup) => {
    if (!user || sendingId) return;
    const total = group.recipients.reduce((s, r) => s + Number(r.amount || 0), 0);
    if ((profile?.wallet_balance ?? 0) < total) {
      toast({ title: "Insufficient wallet balance", description: `You need at least ${formatCurrency(total)} to recharge this group.`, variant: "destructive" });
      return;
    }
    setSendingId(group.id);
    let ok = 0;
    let failed = 0;
    for (const r of group.recipients) {
      try {
        const success = await payWithWallet({
          amount: Number(r.amount),
          metadata: { transaction_type: "airtime", network: r.network, phone_number: r.phone },
        });
        if (!success) failed++;
        else ok++;
      } catch {
        failed++;
      }
    }
    setSendingId(null);
    await refreshProfile();
    toast({
      title: `Bulk recharge complete`,
      description: `${ok} succeeded${failed ? `, ${failed} failed` : ""}.`,
      variant: failed > 0 && ok === 0 ? "destructive" : "default",
    });
  };

  return (
    <PageTransition>
      <div className="min-h-screen bg-background pb-12">
        <header className="sticky top-0 z-40 border-b border-border/50 bg-background/95 backdrop-blur-xl pt-[env(safe-area-inset-top)]">
          <div className="container flex h-14 items-center justify-between">
            <div className="flex items-center gap-3">
              <Link to="/dashboard"><Button variant="ghost" size="icon"><ArrowLeft className="h-5 w-5" /></Button></Link>
              <h1 className="text-lg font-bold">Bulk & Scheduled Recharge</h1>
            </div>
            <span className="text-xs text-muted-foreground">{formatCurrency(profile?.wallet_balance ?? 0)}</span>
          </div>
        </header>

        <main className="container max-w-xl py-4 space-y-4">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm flex items-center gap-2"><Users className="h-4 w-4 text-primary" /> Create Recipient Group</CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={createGroup} className="space-y-2.5">
                <Input placeholder="Group Name (e.g. Family, Office Staff)" value={groupName} onChange={(e) => setGroupName(e.target.value)} />
                <div className="grid grid-cols-3 gap-2">
                  <Select value={network} onValueChange={(v) => setNetwork(v as Recipient["network"])}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="mtn">MTN</SelectItem>
                      <SelectItem value="glo">Glo</SelectItem>
                      <SelectItem value="airtel">Airtel</SelectItem>
                      <SelectItem value="9mobile">9mobile</SelectItem>
                    </SelectContent>
                  </Select>
                  <Input type="number" min={50} placeholder="₦ each" value={amount} onChange={(e) => setAmount(e.target.value)} />
                  <Select value={schedule} onValueChange={setSchedule}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="none">One-tap</SelectItem>
                      <SelectItem value="weekly">Weekly</SelectItem>
                      <SelectItem value="monthly">Monthly</SelectItem>
                    </SelectContent>
                  </Select>
                </div>
                <Input placeholder="Phone numbers separated by commas (e.g. 0803..., 0806...)" value={phonesText} onChange={(e) => setPhonesText(e.target.value)} />
                <Button type="submit" className="w-full"><Plus className="h-4 w-4 mr-1.5" /> Save Group</Button>
              </form>
            </CardContent>
          </Card>

          {groups.map((g) => {
            const total = g.recipients.reduce((s, r) => s + Number(r.amount || 0), 0);
            return (
              <Card key={g.id}>
                <CardContent className="p-4 space-y-2.5">
                  <div className="flex items-start justify-between">
                    <div>
                      <h3 className="font-semibold">{g.name}</h3>
                      <p className="text-xs text-muted-foreground">
                        {g.recipients.length} numbers • Total {formatCurrency(total)}
                        {g.schedule_frequency !== "none" && (
                          <span className="inline-flex items-center ml-2"><CalendarClock className="h-3 w-3 mr-0.5" /> {g.schedule_frequency}</span>
                        )}
                      </p>
                    </div>
                    <Button variant="ghost" size="icon" className="h-8 w-8" onClick={async () => { await supabase.from("bulk_recharge_groups" as never).delete().eq("id", g.id); loadGroups(); }}>
                      <Trash2 className="h-4 w-4 text-muted-foreground" />
                    </Button>
                  </div>
                  <p className="text-xs text-muted-foreground truncate">
                    {g.recipients.map((r) => r.phone).join(", ")}
                  </p>
                  <Button className="w-full gradient-gold text-secondary-foreground" disabled={sendingId !== null} onClick={() => sendBulkAirtime(g)}>
                    <Send className="h-4 w-4 mr-1.5" />
                    {sendingId === g.id ? "Sending..." : `Send Airtime Now (${formatCurrency(total)})`}
                  </Button>
                </CardContent>
              </Card>
            );
          })}
        </main>
      </div>
    </PageTransition>
  );
};

export default BulkRecharge;