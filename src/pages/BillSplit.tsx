import { useEffect, useState, useCallback } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowLeft, Split, Plus, Share2, Check, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/use-toast";
import { useLanguage } from "@/contexts/LanguageContext";
import { supabase } from "@/integrations/supabase/client";
import PageTransition from "@/components/PageTransition";

interface Participant {
  name: string;
  share: number;
  paid: boolean;
}

interface SplitRow {
  id: string;
  title: string;
  total_amount: number;
  participants: Participant[];
  status: string;
}

const BillSplit = () => {
  const navigate = useNavigate();
  const { user, profile, isLoading } = useAuth();
  const { toast } = useToast();
  const { formatCurrency } = useLanguage();

  const [splits, setSplits] = useState<SplitRow[]>([]);
  const [title, setTitle] = useState("");
  const [total, setTotal] = useState("");
  const [namesText, setNamesText] = useState("");

  useEffect(() => {
    if (!isLoading && !user) navigate("/auth");
  }, [user, isLoading, navigate]);

  const loadSplits = useCallback(async () => {
    if (!user) return;
    const { data } = await supabase
      .from("bill_splits" as never)
      .select("*")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false });
    setSplits((data as unknown as SplitRow[]) ?? []);
  }, [user]);

  useEffect(() => { loadSplits(); }, [loadSplits]);

  const createSplit = async (e: React.FormEvent) => {
    e.preventDefault();
    const amt = Number(total);
    const names = namesText.split(",").map((s) => s.trim()).filter(Boolean);
    if (!user || !title.trim() || !Number.isFinite(amt) || amt <= 0 || names.length < 2) {
      toast({ title: "Enter bill name, total amount, and at least 2 people", variant: "destructive" });
      return;
    }
    const share = Math.ceil(amt / names.length);
    const participants: Participant[] = names.map((name) => ({ name, share, paid: false }));
    const { error } = await supabase.from("bill_splits" as never).insert({
      user_id: user.id,
      title: title.trim(),
      total_amount: amt,
      participants,
    } as never);
    if (error) {
      toast({ title: "Could not create split", description: error.message, variant: "destructive" });
      return;
    }
    setTitle(""); setTotal(""); setNamesText("");
    toast({ title: "Bill split created!" });
    loadSplits();
  };

  const togglePaid = async (split: SplitRow, idx: number) => {
    const updated = split.participants.map((p, i) => (i === idx ? { ...p, paid: !p.paid } : p));
    const allPaid = updated.every((p) => p.paid);
    await supabase.from("bill_splits" as never).update({ participants: updated, status: allPaid ? "settled" : "open" } as never).eq("id", split.id);
    loadSplits();
  };

  const shareSplit = (split: SplitRow) => {
    const lines = split.participants.map((p) => `• ${p.name}: ${formatCurrency(p.share)} ${p.paid ? "✅ Paid" : "⏳ Pending"}`);
    const payInfo = profile?.dva_account_number
      ? `\n\nSend your share to:\n${profile.dva_bank_name} — ${profile.dva_account_number} (${profile.dva_account_name || profile.full_name})`
      : "";
    const msg = `*Bill Split: ${split.title}*\nTotal: ${formatCurrency(split.total_amount)}\n\n${lines.join("\n")}${payInfo}\n\nSplit with HARMIC RECHARGE`;
    window.open(`https://wa.me/?text=${encodeURIComponent(msg)}`, "_blank");
  };

  return (
    <PageTransition>
      <div className="min-h-screen bg-background pb-12">
        <header className="sticky top-0 z-40 border-b border-border/50 bg-background/95 backdrop-blur-xl pt-[env(safe-area-inset-top)]">
          <div className="container flex h-14 items-center gap-3">
            <Link to="/dashboard"><Button variant="ghost" size="icon"><ArrowLeft className="h-5 w-5" /></Button></Link>
            <h1 className="text-lg font-bold">Bill Split & Group Pay</h1>
          </div>
        </header>

        <main className="container max-w-xl py-4 space-y-4">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm flex items-center gap-2"><Split className="h-4 w-4 text-primary" /> Split a Bill Equally</CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={createSplit} className="space-y-2.5">
                <Input placeholder="What's the bill? (e.g. Generator Fuel, Estate NEPA)" value={title} onChange={(e) => setTitle(e.target.value)} />
                <Input type="number" min={100} placeholder="Total Amount (₦)" value={total} onChange={(e) => setTotal(e.target.value)} />
                <Input placeholder="People separated by commas (e.g. Emeka, Bola, Musa)" value={namesText} onChange={(e) => setNamesText(e.target.value)} />
                <Button type="submit" className="w-full"><Plus className="h-4 w-4 mr-1.5" /> Create Split</Button>
              </form>
            </CardContent>
          </Card>

          {splits.map((s) => (
            <Card key={s.id}>
              <CardContent className="p-4 space-y-2.5">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="font-semibold">{s.title}</h3>
                    <p className="text-xs text-muted-foreground">Total: {formatCurrency(s.total_amount)} • {s.status.toUpperCase()}</p>
                  </div>
                  <div className="flex gap-1">
                    <Button size="sm" variant="outline" onClick={() => shareSplit(s)}><Share2 className="h-3.5 w-3.5 mr-1" /> Share</Button>
                    <Button size="icon" variant="ghost" className="h-8 w-8" onClick={async () => { await supabase.from("bill_splits" as never).delete().eq("id", s.id); loadSplits(); }}>
                      <Trash2 className="h-4 w-4 text-muted-foreground" />
                    </Button>
                  </div>
                </div>
                <div className="space-y-1">
                  {s.participants.map((p, idx) => (
                    <div key={idx} className="flex items-center justify-between text-sm py-1.5 border-b border-border/40 last:border-0">
                      <span>{p.name} — {formatCurrency(p.share)}</span>
                      <Button size="sm" variant={p.paid ? "default" : "outline"} className="h-7 text-xs" onClick={() => togglePaid(s, idx)}>
                        {p.paid && <Check className="h-3 w-3 mr-1" />} {p.paid ? "Paid" : "Mark Paid"}
                      </Button>
                    </div>
                  ))}
                </div>
              </CardContent>
            </Card>
          ))}
        </main>
      </div>
    </PageTransition>
  );
};

export default BillSplit;