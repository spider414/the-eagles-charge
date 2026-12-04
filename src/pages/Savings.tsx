import { useEffect, useState, useCallback } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowLeft, PiggyBank, Users, Plus, ArrowDownToLine, ArrowUpFromLine, Trash2, Share2, Check } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Progress } from "@/components/ui/progress";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/use-toast";
import { useLanguage } from "@/contexts/LanguageContext";
import { supabase } from "@/integrations/supabase/client";
import PageTransition from "@/components/PageTransition";

interface SavingsGoal {
  id: string;
  title: string;
  target_amount: number;
  current_amount: number;
  target_date: string | null;
  status: string;
}

interface AjoMember {
  name: string;
  phone: string;
  paid: boolean;
  collected: boolean;
}

interface AjoGroup {
  id: string;
  name: string;
  contribution_amount: number;
  frequency: string;
  current_cycle: number;
  members: AjoMember[];
}

const Savings = () => {
  const navigate = useNavigate();
  const { user, profile, isLoading, refreshProfile } = useAuth();
  const { toast } = useToast();
  const { formatCurrency } = useLanguage();

  const [goals, setGoals] = useState<SavingsGoal[]>([]);
  const [groups, setGroups] = useState<AjoGroup[]>([]);
  const [busy, setBusy] = useState(false);

  // New goal form
  const [goalTitle, setGoalTitle] = useState("");
  const [goalTarget, setGoalTarget] = useState("");
  const [goalDate, setGoalDate] = useState("");
  const [moveAmounts, setMoveAmounts] = useState<Record<string, string>>({});

  // New Ajo group form
  const [ajoName, setAjoName] = useState("");
  const [ajoAmount, setAjoAmount] = useState("");
  const [ajoMembersText, setAjoMembersText] = useState("");
  const [ajoErrors, setAjoErrors] = useState<Partial<Record<"name" | "amount" | "members", string>>>({});
  const [creatingAjo, setCreatingAjo] = useState(false);

  useEffect(() => {
    if (!isLoading && !user) navigate("/auth");
  }, [user, isLoading, navigate]);

  const loadAll = useCallback(async () => {
    if (!user) return;
    const [{ data: g }, { data: a }] = await Promise.all([
      supabase.from("savings_goals" as never).select("*").eq("user_id", user.id).order("created_at", { ascending: false }),
      supabase.from("ajo_groups" as never).select("*").eq("user_id", user.id).order("created_at", { ascending: false }),
    ]);
    setGoals((g as unknown as SavingsGoal[]) ?? []);
    setGroups((a as unknown as AjoGroup[]) ?? []);
  }, [user]);

  useEffect(() => { loadAll(); }, [loadAll]);

  const createGoal = async (e: React.FormEvent) => {
    e.preventDefault();
    const target = Number(goalTarget);
    if (!user || !goalTitle.trim() || !Number.isFinite(target) || target < 500) {
      toast({ title: "Enter a goal name and target of at least ₦500", variant: "destructive" });
      return;
    }
    setBusy(true);
    const { error } = await supabase.from("savings_goals" as never).insert({
      user_id: user.id,
      title: goalTitle.trim(),
      target_amount: target,
      target_date: goalDate || null,
    } as never);
    setBusy(false);
    if (error) {
      toast({ title: "Could not create goal", description: error.message, variant: "destructive" });
      return;
    }
    setGoalTitle(""); setGoalTarget(""); setGoalDate("");
    toast({ title: "Savings goal created" });
    loadAll();
  };

  const moveMoney = async (goalId: string, action: "savings_deposit" | "savings_withdraw") => {
    const amount = Number(moveAmounts[goalId]);
    if (!Number.isFinite(amount) || amount < 100) {
      toast({ title: "Enter at least ₦100", variant: "destructive" });
      return;
    }
    setBusy(true);
    try {
      const { data, error } = await supabase.functions.invoke("harmic-tools", {
        body: { action, goal_id: goalId, amount },
      });
      if (error || data?.error) throw new Error(data?.error || error?.message);
      setMoveAmounts((prev) => ({ ...prev, [goalId]: "" }));
      toast({
        title: action === "savings_deposit" ? "Saved to goal!" : "Withdrawn to wallet!",
        description: `${formatCurrency(amount)} moved successfully.`,
      });
      await Promise.all([loadAll(), refreshProfile()]);
    } catch (err) {
      toast({ title: "Action failed", description: err instanceof Error ? err.message : "Try again", variant: "destructive" });
    } finally {
      setBusy(false);
    }
  };

  const deleteGoal = async (goal: SavingsGoal) => {
    if (goal.current_amount > 0) {
      toast({ title: "Withdraw saved funds first", description: "Empty the goal before deleting it.", variant: "destructive" });
      return;
    }
    await supabase.from("savings_goals" as never).delete().eq("id", goal.id);
    loadAll();
  };

  const createAjo = async (e: React.FormEvent) => {
    e.preventDefault();
    if (creatingAjo) return;
    if (!user) {
      navigate("/auth");
      return;
    }
    const amt = Number(ajoAmount);
    const names = ajoMembersText.split(/[,;\r\n]+/).map((s) => s.trim()).filter(Boolean);
    const errors: typeof ajoErrors = {};
    if (!ajoName.trim()) errors.name = "Enter a group name.";
    if (!Number.isFinite(amt) || amt < 500) errors.amount = "Contribution must be at least ₦500 per member.";
    if (names.length < 2) errors.members = "Add at least 2 member names.";
    setAjoErrors(errors);
    if (Object.keys(errors).length > 0) return;
    const members: AjoMember[] = names.map((name) => ({ name, phone: "", paid: false, collected: false }));
    setCreatingAjo(true);
    try {
      const { error } = await supabase.from("ajo_groups" as never).insert({
        user_id: user.id,
        name: ajoName.trim(),
        contribution_amount: amt,
        members,
      } as never);
      if (error) throw error;
      setAjoName(""); setAjoAmount(""); setAjoMembersText("");
      toast({ title: "Ajo group created" });
      await loadAll();
    } catch (error) {
      toast({ title: "Could not create Ajo group", description: error instanceof Error ? error.message : "Please try again.", variant: "destructive" });
    } finally {
      setCreatingAjo(false);
    }
  };

  const toggleAjoMember = async (group: AjoGroup, idx: number, field: "paid" | "collected") => {
    const updated = group.members.map((m, i) => (i === idx ? { ...m, [field]: !m[field] } : m));
    await supabase.from("ajo_groups" as never).update({ members: updated } as never).eq("id", group.id);
    loadAll();
  };

  const nextCycle = async (group: AjoGroup) => {
    const reset = group.members.map((m) => ({ ...m, paid: false }));
    await supabase
      .from("ajo_groups" as never)
      .update({ current_cycle: group.current_cycle + 1, members: reset } as never)
      .eq("id", group.id);
    toast({ title: `Moved to Cycle ${group.current_cycle + 1}` });
    loadAll();
  };

  const shareAjo = (group: AjoGroup) => {
    const lines = group.members.map((m, i) => `${i + 1}. ${m.name} — ${m.paid ? "Paid ✅" : "Pending ⏳"}${m.collected ? " (Collected)" : ""}`);
    const msg = `*${group.name}* — Cycle ${group.current_cycle}\nContribution: ${formatCurrency(group.contribution_amount)}/member\nTotal Pot: ${formatCurrency(group.contribution_amount * group.members.length)}\n\n${lines.join("\n")}\n\nTracked on HARMIC RECHARGE`;
    window.open(`https://wa.me/?text=${encodeURIComponent(msg)}`, "_blank");
  };

  const totalSaved = goals.reduce((sum, g) => sum + Number(g.current_amount || 0), 0);

  return (
    <PageTransition>
      <div className="min-h-screen bg-background pb-12">
        <header className="sticky top-0 z-40 border-b border-border/50 bg-background/95 backdrop-blur-xl pt-[env(safe-area-inset-top)]">
          <div className="container flex h-14 items-center justify-between">
            <div className="flex items-center gap-3">
              <Link to="/dashboard"><Button variant="ghost" size="icon"><ArrowLeft className="h-5 w-5" /></Button></Link>
              <h1 className="text-lg font-bold">Savings & Digital Ajo</h1>
            </div>
            <span className="text-xs text-muted-foreground">Wallet: {formatCurrency(profile?.wallet_balance ?? 0)}</span>
          </div>
        </header>

        <main className="container max-w-xl py-4 space-y-4">
          <Card className="gradient-hero text-primary-foreground">
            <CardContent className="p-4 flex items-center justify-between">
              <div>
                <p className="text-xs text-primary-foreground/75">Total Target Savings</p>
                <p className="text-2xl font-bold">{formatCurrency(totalSaved)}</p>
              </div>
              <PiggyBank className="h-9 w-9 text-primary-foreground/80" />
            </CardContent>
          </Card>

          <Tabs defaultValue="target">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="target"><PiggyBank className="h-4 w-4 mr-1.5" /> Target Savings</TabsTrigger>
              <TabsTrigger value="ajo"><Users className="h-4 w-4 mr-1.5" /> Digital Ajo</TabsTrigger>
            </TabsList>

            <TabsContent value="target" className="space-y-4 mt-3">
              <Card>
                <CardHeader className="pb-2"><CardTitle className="text-sm">New Savings Goal</CardTitle></CardHeader>
                <CardContent>
                  <form onSubmit={createGoal} className="space-y-2.5">
                    <Input placeholder="Goal name (e.g. House Rent, School Fees)" value={goalTitle} onChange={(e) => setGoalTitle(e.target.value)} />
                    <div className="grid grid-cols-2 gap-2">
                      <Input type="number" min={500} placeholder="Target (₦)" value={goalTarget} onChange={(e) => setGoalTarget(e.target.value)} />
                      <Input type="date" value={goalDate} onChange={(e) => setGoalDate(e.target.value)} />
                    </div>
                    <Button type="submit" className="w-full" disabled={busy}><Plus className="h-4 w-4 mr-1.5" /> Create Goal</Button>
                  </form>
                </CardContent>
              </Card>

              {goals.map((goal) => {
                const pct = Math.min(100, Math.round((Number(goal.current_amount) / Math.max(1, Number(goal.target_amount))) * 100));
                return (
                  <Card key={goal.id}>
                    <CardContent className="p-4 space-y-3">
                      <div className="flex items-start justify-between">
                        <div>
                          <h3 className="font-semibold">{goal.title}</h3>
                          <p className="text-xs text-muted-foreground">
                            {formatCurrency(goal.current_amount)} of {formatCurrency(goal.target_amount)} ({pct}%)
                          </p>
                        </div>
                        <Button variant="ghost" size="icon" className="h-8 w-8 text-muted-foreground" onClick={() => deleteGoal(goal)}>
                          <Trash2 className="h-4 w-4" />
                        </Button>
                      </div>
                      <Progress value={pct} className="h-2" />
                      <div className="flex gap-2">
                        <Input
                          type="number"
                          min={100}
                          placeholder="Amount (₦)"
                          value={moveAmounts[goal.id] ?? ""}
                          onChange={(e) => setMoveAmounts((p) => ({ ...p, [goal.id]: e.target.value }))}
                        />
                        <Button size="sm" disabled={busy} onClick={() => moveMoney(goal.id, "savings_deposit")}>
                          <ArrowDownToLine className="h-4 w-4 mr-1" /> Save
                        </Button>
                        <Button size="sm" variant="outline" disabled={busy || goal.current_amount < 100} onClick={() => moveMoney(goal.id, "savings_withdraw")}>
                          <ArrowUpFromLine className="h-4 w-4 mr-1" /> Withdraw
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </TabsContent>

            <TabsContent value="ajo" className="space-y-4 mt-3">
              <Card>
                <CardHeader className="pb-2"><CardTitle className="text-sm">Start an Ajo / Contribution Circle</CardTitle></CardHeader>
                <CardContent>
                  <form onSubmit={createAjo} noValidate className="space-y-2.5">
                    <div className="space-y-1">
                      <label htmlFor="ajo-name" className="text-sm font-medium">Group name</label>
                      <Input id="ajo-name" placeholder="Office Monthly Ajo" value={ajoName} aria-invalid={!!ajoErrors.name} aria-describedby={ajoErrors.name ? "ajo-name-error" : undefined} onChange={(e) => { setAjoName(e.target.value); setAjoErrors((prev) => ({ ...prev, name: undefined })); }} />
                      {ajoErrors.name && <p id="ajo-name-error" role="alert" className="text-xs text-destructive">{ajoErrors.name}</p>}
                    </div>
                    <div className="space-y-1">
                      <label htmlFor="ajo-amount" className="text-sm font-medium">Amount per member (₦)</label>
                      <Input id="ajo-amount" type="number" min={500} placeholder="500" value={ajoAmount} aria-invalid={!!ajoErrors.amount} aria-describedby={ajoErrors.amount ? "ajo-amount-error" : undefined} onChange={(e) => { setAjoAmount(e.target.value); setAjoErrors((prev) => ({ ...prev, amount: undefined })); }} />
                      {ajoErrors.amount && <p id="ajo-amount-error" role="alert" className="text-xs text-destructive">{ajoErrors.amount}</p>}
                    </div>
                    <div className="space-y-1">
                      <label htmlFor="ajo-members" className="text-sm font-medium">Member names</label>
                      <Textarea id="ajo-members" placeholder={"Chidi\nTunde\nAmina"} value={ajoMembersText} aria-invalid={!!ajoErrors.members} aria-describedby={ajoErrors.members ? "ajo-members-error" : undefined} onChange={(e) => { setAjoMembersText(e.target.value); setAjoErrors((prev) => ({ ...prev, members: undefined })); }} />
                      {ajoErrors.members && <p id="ajo-members-error" role="alert" className="text-xs text-destructive">{ajoErrors.members}</p>}
                    </div>
                    <Button type="submit" className="w-full" disabled={creatingAjo}><Plus className="h-4 w-4 mr-1.5" /> {creatingAjo ? "Creating…" : "Create Ajo Circle"}</Button>
                  </form>
                </CardContent>
              </Card>

              {groups.map((group) => {
                const paidCount = group.members.filter((m) => m.paid).length;
                return (
                  <Card key={group.id}>
                    <CardContent className="p-4 space-y-3">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <h3 className="font-semibold">{group.name}</h3>
                          <p className="text-xs text-muted-foreground">
                            Cycle {group.current_cycle} • {formatCurrency(group.contribution_amount)}/member • Pot: {formatCurrency(group.contribution_amount * group.members.length)}
                          </p>
                        </div>
                        <Button size="sm" variant="outline" onClick={() => shareAjo(group)}>
                          <Share2 className="h-3.5 w-3.5 mr-1" /> Share
                        </Button>
                      </div>
                      <div className="space-y-1.5">
                        {group.members.map((m, idx) => (
                          <div key={idx} className="flex items-center justify-between text-sm py-1.5 border-b border-border/40 last:border-0">
                            <span>{idx + 1}. {m.name}</span>
                            <div className="flex gap-1.5">
                              <Button size="sm" variant={m.paid ? "default" : "outline"} className="h-7 text-xs" onClick={() => toggleAjoMember(group, idx, "paid")}>
                                {m.paid && <Check className="h-3 w-3 mr-1" />} {m.paid ? "Paid" : "Mark Paid"}
                              </Button>
                              <Button size="sm" variant={m.collected ? "secondary" : "ghost"} className="h-7 text-xs" onClick={() => toggleAjoMember(group, idx, "collected")}>
                                {m.collected ? "Collected" : "Payout"}
                              </Button>
                            </div>
                          </div>
                        ))}
                      </div>
                      <div className="flex items-center justify-between pt-1">
                        <span className="text-xs text-muted-foreground">{paidCount}/{group.members.length} paid this cycle</span>
                        <Button size="sm" variant="secondary" onClick={() => nextCycle(group)}>Start Next Cycle</Button>
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </TabsContent>
          </Tabs>
        </main>
      </div>
    </PageTransition>
  );
};

export default Savings;