import { useEffect, useState, useCallback } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowLeft, Flame, Gift, Coins, CheckCircle2, Sparkles } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/use-toast";
import { useLanguage } from "@/contexts/LanguageContext";
import { supabase } from "@/integrations/supabase/client";
import PageTransition from "@/components/PageTransition";

interface RewardState {
  points_balance: number;
  current_streak: number;
  longest_streak: number;
  last_checkin_date: string | null;
  total_points_earned: number;
  loyalty_bonuses_claimed?: number;
}

interface LedgerRow {
  id: string;
  points: number;
  kind: string;
  description: string;
  created_at: string;
}

const getLagosToday = () =>
  new Intl.DateTimeFormat("en-CA", { timeZone: "Africa/Lagos" }).format(new Date());

const Rewards = () => {
  const navigate = useNavigate();
  const { user, isLoading, refreshProfile } = useAuth();
  const { toast } = useToast();
  const { formatCurrency } = useLanguage();

  const [rewards, setRewards] = useState<RewardState | null>(null);
  const [ledger, setLedger] = useState<LedgerRow[]>([]);
  const [purchaseCount, setPurchaseCount] = useState(0);
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    if (!isLoading && !user) navigate("/auth");
  }, [user, isLoading, navigate]);

  const loadData = useCallback(async () => {
    if (!user) return;
    const [{ data: r }, { data: l }, { count }] = await Promise.all([
      supabase.from("user_rewards" as never).select("*").eq("user_id", user.id).maybeSingle(),
      supabase
        .from("reward_ledger" as never)
        .select("*")
        .eq("user_id", user.id)
        .order("created_at", { ascending: false })
        .limit(20),
      supabase
        .from("transactions")
        .select("id", { count: "exact", head: true })
        .eq("user_id", user.id)
        .eq("status", "completed")
        .neq("transaction_type", "wallet_topup"),
    ]);
    setRewards((r as unknown as RewardState) ?? {
      points_balance: 0,
      current_streak: 0,
      longest_streak: 0,
      last_checkin_date: null,
      total_points_earned: 0,
      loyalty_bonuses_claimed: 0,
    });
    setLedger((l as unknown as LedgerRow[]) ?? []);
    setPurchaseCount(count ?? 0);
  }, [user]);

  useEffect(() => {
    loadData();
  }, [loadData]);

  const checkedInToday = rewards?.last_checkin_date === getLagosToday();
  const points = rewards?.points_balance ?? 0;
  const redeemablePoints = Math.floor(points / 100) * 100;
  const redeemableNaira = (redeemablePoints / 100) * 50;
  const streakDay = rewards ? rewards.current_streak % 7 || (rewards.current_streak > 0 ? 7 : 0) : 0;
  const claimedBonuses = rewards?.loyalty_bonuses_claimed ?? 0;
  const unlockedBonuses = Math.max(0, Math.floor(purchaseCount / 5) - claimedBonuses);
  const currentPunch = unlockedBonuses > 0 ? 5 : purchaseCount % 5;

  const handleClaimLoyaltyBonus = async () => {
    setBusy(true);
    try {
      const { data, error } = await supabase.functions.invoke("harmic-tools", {
        body: { action: "claim_loyalty_punch_bonus" },
      });
      if (error || data?.error) throw new Error(data?.error || error?.message);
      toast({
        title: "Buy 5, Get 1 Bonus Claimed!",
        description: `${formatCurrency(data.bonus_amount)} added to your Harmic wallet.`,
      });
      await Promise.all([loadData(), refreshProfile()]);
    } catch (err) {
      toast({
        title: "Not unlocked yet",
        description: err instanceof Error ? err.message : "Complete 5 purchases to unlock",
        variant: "destructive",
      });
    } finally {
      setBusy(false);
    }
  };

  const handleCheckIn = async () => {
    setBusy(true);
    try {
      const { data, error } = await supabase.functions.invoke("harmic-tools", {
        body: { action: "claim_checkin" },
      });
      if (error || data?.error) throw new Error(data?.error || error?.message);
      toast({
        title: data.claimed ? `+${data.points_earned} points earned!` : "Already checked in",
        description: data.claimed
          ? `Day ${data.streak} streak! Keep going for the Day 7 +50 bonus.`
          : "Come back tomorrow for your next daily reward.",
      });
      await loadData();
    } catch (err) {
      toast({
        title: "Check-in failed",
        description: err instanceof Error ? err.message : "Please try again",
        variant: "destructive",
      });
    } finally {
      setBusy(false);
    }
  };

  const handleRedeem = async () => {
    if (redeemablePoints < 100) return;
    setBusy(true);
    try {
      const { data, error } = await supabase.functions.invoke("harmic-tools", {
        body: { action: "redeem_points", points: redeemablePoints },
      });
      if (error || data?.error) throw new Error(data?.error || error?.message);
      toast({
        title: "Points converted to cash!",
        description: `${formatCurrency(data.naira_credited)} added to your Harmic wallet.`,
      });
      await Promise.all([loadData(), refreshProfile()]);
    } catch (err) {
      toast({
        title: "Redemption failed",
        description: err instanceof Error ? err.message : "Please try again",
        variant: "destructive",
      });
    } finally {
      setBusy(false);
    }
  };

  return (
    <PageTransition>
      <div className="min-h-screen bg-background pb-12">
        <header className="sticky top-0 z-40 border-b border-border/50 bg-background/95 backdrop-blur-xl pt-[env(safe-area-inset-top)]">
          <div className="container flex h-14 items-center gap-3">
            <Link to="/dashboard">
              <Button variant="ghost" size="icon"><ArrowLeft className="h-5 w-5" /></Button>
            </Link>
            <h1 className="text-lg font-bold">Daily Rewards & Cashback</h1>
          </div>
        </header>

        <main className="container max-w-xl py-4 space-y-4">
          <Card className="gradient-hero text-primary-foreground">
            <CardContent className="p-4 space-y-3">
              <div className="flex items-center justify-between">
                <div>
                  <p className="text-xs text-primary-foreground/75">Reward Points</p>
                  <p className="text-3xl font-bold">{points.toLocaleString()} pts</p>
                  <p className="text-xs text-primary-foreground/80">
                    100 pts = {formatCurrency(50)} wallet cash
                  </p>
                </div>
                <div className="text-right">
                  <div className="inline-flex items-center gap-1 rounded-full bg-primary-foreground/15 px-3 py-1 text-xs font-semibold">
                    <Flame className="h-4 w-4 text-amber-300" />
                    {rewards?.current_streak ?? 0} day streak
                  </div>
                  <p className="text-[11px] text-primary-foreground/70 mt-1">
                    Best: {rewards?.longest_streak ?? 0} days
                  </p>
                </div>
              </div>

              <div className="grid grid-cols-7 gap-1.5 pt-1">
                {[1, 2, 3, 4, 5, 6, 7].map((day) => {
                  const done = day <= streakDay;
                  return (
                    <div
                      key={day}
                      className={`rounded-lg py-2 text-center text-[11px] font-semibold border ${
                        done
                          ? "bg-primary-foreground/25 border-primary-foreground/40"
                          : "bg-primary-foreground/5 border-primary-foreground/15 opacity-75"
                      }`}
                    >
                      <div>D{day}</div>
                      <div className="text-[10px]">{day === 7 ? "+60" : "+10"}</div>
                    </div>
                  );
                })}
              </div>

              <div className="flex gap-2 pt-1">
                <Button
                  className="flex-1 gradient-gold text-secondary-foreground"
                  disabled={busy || checkedInToday}
                  onClick={handleCheckIn}
                >
                  {checkedInToday ? (
                    <><CheckCircle2 className="h-4 w-4 mr-1.5" /> Checked In Today</>
                  ) : (
                    <><Sparkles className="h-4 w-4 mr-1.5" /> Claim Daily +10 pts</>
                  )}
                </Button>
                <Button
                  variant="secondary"
                  disabled={busy || redeemablePoints < 100}
                  onClick={handleRedeem}
                >
                  <Coins className="h-4 w-4 mr-1.5" />
                  Convert {redeemablePoints >= 100 ? formatCurrency(redeemableNaira) : "100+ pts"}
                </Button>
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm flex items-center justify-between">
                <span className="flex items-center gap-2"><Sparkles className="h-4 w-4 text-amber-500" /> Buy 5, Get ₦100 Cashback Bonus</span>
                <span className="text-xs text-muted-foreground">{currentPunch}/5 purchases</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <div className="grid grid-cols-5 gap-2">
                {[1, 2, 3, 4, 5].map((n) => (
                  <div
                    key={n}
                    className={`rounded-lg py-2.5 text-center text-xs font-bold border ${
                      n <= currentPunch
                        ? "bg-primary/15 border-primary text-primary"
                        : "bg-muted/40 border-border text-muted-foreground"
                    }`}
                  >
                    #{n}
                  </div>
                ))}
              </div>
              <Button className="w-full" disabled={busy || unlockedBonuses < 1} onClick={handleClaimLoyaltyBonus}>
                {unlockedBonuses > 0 ? `Claim ₦100 Loyalty Bonus (${unlockedBonuses} ready)` : `Complete ${5 - currentPunch} more purchase(s) to unlock ₦100`}
              </Button>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm flex items-center gap-2">
                <Gift className="h-4 w-4 text-primary" /> Points Activity
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2">
              {ledger.length === 0 ? (
                <p className="text-sm text-muted-foreground py-4 text-center">
                  Tap “Claim Daily +10 pts” above to start your streak.
                </p>
              ) : (
                ledger.map((row) => (
                  <div key={row.id} className="flex items-center justify-between py-2 border-b border-border/50 last:border-0 text-sm">
                    <div>
                      <p className="font-medium">{row.description}</p>
                      <p className="text-xs text-muted-foreground">
                        {new Date(row.created_at).toLocaleDateString()}
                      </p>
                    </div>
                    <span className={`font-semibold ${row.points >= 0 ? "text-emerald-500" : "text-amber-500"}`}>
                      {row.points >= 0 ? `+${row.points}` : row.points} pts
                    </span>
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

export default Rewards;