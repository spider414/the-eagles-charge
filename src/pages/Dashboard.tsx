import { useEffect, useState, useCallback } from "react";
import { createPortal } from "react-dom";
import { useNavigate, Link } from "react-router-dom";
import { Phone, Wifi, Zap, Tv, Globe, History, Users, LogOut, Wallet, Plus, User, Settings, Building2, Copy, Check, Gift, Bell, BookOpen, ShieldCheck, Flame, PiggyBank, Briefcase, Store, Send, Split, Ticket, ArrowLeftRight, Trophy, Printer, MessageSquareText, Bus } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/use-toast";
import { supabase } from "@/integrations/supabase/client";
import AdvertBanner from "@/components/AdvertBanner";
import RecentTransactions from "@/components/RecentTransactions";
import PageTransition from "@/components/PageTransition";
import PullToRefresh from "@/components/PullToRefresh";
import NotificationCenter from "@/components/NotificationCenter";
import { useIsAdmin } from "@/hooks/useIsAdmin";
import BrandLogo from "@/components/BrandLogo";
import LanguageSwitcher from "@/components/LanguageSwitcher";
import BonusPopup from "@/components/BonusPopup";
import TransactionGateBanner from "@/components/TransactionGateBanner";
import { useLanguage } from "@/contexts/LanguageContext";

interface DVADetails {
  account_number: string;
  account_name: string;
  bank_name: string;
}

const getGreetingKey = () => {
  const hour = new Date().getHours();
  if (hour >= 5 && hour < 12) return "greeting.morning" as const;
  if (hour >= 12 && hour < 17) return "greeting.afternoon" as const;
  return "greeting.evening" as const;
};

const Dashboard = () => {
  const navigate = useNavigate();
  const {
    user,
    profile,
    isLoading,
    signOut,
    refreshProfile
  } = useAuth();
  const { isAdmin } = useIsAdmin();
  const { t, formatCurrency } = useLanguage();
  const {
    toast
  } = useToast();
  const [dvaDetails, setDvaDetails] = useState<DVADetails | null>(null);
  const [copied, setCopied] = useState(false);
  const [refreshKey, setRefreshKey] = useState(0);
  useEffect(() => {
    if (!isLoading && !user) {
      navigate("/auth");
    }
  }, [user, isLoading, navigate]);

  // Fetch DVA details from profile
  useEffect(() => {
    if (profile?.dva_account_number && profile?.dva_bank_name) {
      setDvaDetails({
        account_number: profile.dva_account_number,
        account_name: profile.dva_account_name || profile.full_name || "",
        bank_name: profile.dva_bank_name
      });
    }
  }, [profile]);
  const handleSignOut = async () => {
    await signOut();
    navigate("/");
  };
  const handleCopyAccount = async () => {
    if (dvaDetails?.account_number) {
      await navigator.clipboard.writeText(dvaDetails.account_number);
      setCopied(true);
      toast({
        title: "Copied!",
        description: "Account number copied"
      });
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const handleRefresh = useCallback(async () => {
    try {
      // Pull in any bank transfers to the virtual account that were not credited yet
      try {
        const { data } = await supabase.functions.invoke("paystack-payment", {
          body: { action: "reconcile_dva" },
        });
        if (data?.credited > 0) {
          toast({
            title: "Deposit found 🎉",
            description: `${formatCurrency(Number(data.amount))} has been added to your wallet`,
          });
        }
      } catch (e) {
        console.error("Reconcile error:", e);
      }

      if (refreshProfile) {
        await refreshProfile();
      }
      // Trigger re-fetch of transactions by updating the key
      setRefreshKey(prev => prev + 1);
      toast({
        title: "Refreshed!",
        description: "Dashboard updated successfully",
      });
    } catch (error) {
      console.error("Refresh error:", error);
    }
  }, [refreshProfile, toast]);
  if (isLoading) {
    return <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="animate-pulse-soft text-primary">{t("common.loading")}</div>
      </div>;
  }
  if (!user) {
    return null;
  }
  return <PageTransition><PullToRefresh onRefresh={handleRefresh} className="min-h-screen"><div className="min-h-screen bg-background">
      {/* Render outside the pull-to-refresh transform so it stays viewport-locked. */}
      {createPortal(<header className="fixed top-0 left-0 right-0 z-50 w-full border-b border-border/50 bg-background/95 backdrop-blur-xl overscroll-none touch-none pt-[env(safe-area-inset-top)]">
        <div className="container flex h-14 items-center justify-between">
          <Link to="/dashboard" className="flex items-center gap-2">
            <BrandLogo className="h-8 w-8" rounded="rounded-lg" />
            <span className="text-lg font-bold text-foreground">
              HARMIC <span className="text-gradient-gold">RECHARGE</span>
            </span>
          </Link>

          <nav className="flex items-center gap-1">
            <LanguageSwitcher showCode={false} />
            <NotificationCenter />
            {isAdmin && (
              <Link
                to="/admin"
                className="flex items-center gap-2 text-sm font-medium text-muted-foreground hover:text-foreground transition-colors px-2 py-2"
                aria-label="Admin panel"
              >
                <ShieldCheck className="h-4 w-4" />
                <span className="hidden md:inline">{t("common.admin")}</span>
              </Link>
            )}
            <Link to="/history" className="hidden md:flex items-center gap-2 text-sm font-medium text-muted-foreground hover:text-foreground transition-colors px-3 py-2">
              <History className="h-4 w-4" />
              {t("common.history")}
            </Link>
            <Link to="/referrals" className="hidden md:flex items-center gap-2 text-sm font-medium text-muted-foreground hover:text-foreground transition-colors px-3 py-2">
              <Users className="h-4 w-4" />
              {t("common.referrals")}
            </Link>
            <Link to="/profile" className="hidden md:flex">
              <Button variant="ghost" size="icon">
                <User className="h-5 w-5" />
              </Button>
            </Link>
            <Link to="/settings" className="hidden md:flex">
              <Button variant="ghost" size="icon">
                <Settings className="h-5 w-5" />
              </Button>
            </Link>
            <Button variant="ghost" size="sm" onClick={handleSignOut} className="hidden md:flex">
              <LogOut className="h-4 w-4 mr-2" />
              {t("common.logout")}
            </Button>
          </nav>
        </div>
      </header>, document.body)}

      <main className="container pt-20 pb-6 pb-20 md:pb-6">
        <BonusPopup />
        <TransactionGateBanner />
        {/* Welcome Card */}
        <Card className="mb-3 gradient-hero text-primary-foreground">
          <CardContent className="p-2.5">
            <div className="flex flex-col gap-2">
              <div className="flex flex-col md:flex-row md:items-center md:justify-between gap-2">
                <div>
                  <h1 className="text-base font-semibold mb-0.5">
                    {t(getGreetingKey())}, {profile?.full_name || user.email?.split("@")[0]}! 👋
                  </h1>
                  <p className="text-[10px] text-primary-foreground/80">
                    {t("dashboard.tagline")}
                  </p>
                </div>
                <Link to="/wallet/topup" className="flex items-center gap-2 bg-primary-foreground/10 rounded-lg px-2.5 py-1.5 hover:bg-primary-foreground/20 transition-colors cursor-pointer group">
                  <Wallet className="h-4 w-4" />
                  <div className="flex-1">
                    <p className="text-[10px] text-primary-foreground/80">{t("dashboard.walletBalance")}</p>
                    <p className="text-xs font-bold">{formatCurrency(profile?.wallet_balance ?? 0)}</p>
                  </div>
                  <div className="p-1 rounded-full bg-primary-foreground/20 group-hover:bg-primary-foreground/30 transition-colors">
                    <Plus className="h-3 w-3" />
                  </div>
                </Link>
              </div>
              
              {/* Virtual Account Section */}
              {dvaDetails ? <div className="flex items-center gap-3 bg-primary-foreground/5 rounded-xl px-3 py-2 border border-primary-foreground/20">
                  <Building2 className="h-4 w-4 text-primary-foreground/70" />
                  <div className="flex-1 min-w-0">
                    <p className="text-[10px] text-primary-foreground/60">{t("dashboard.yourAccount")}</p>
                    <div className="flex items-center gap-2">
                      <span className="font-mono text-sm font-bold">{dvaDetails.account_number}</span>
                      <span className="text-xs text-primary-foreground/70">• {dvaDetails.bank_name}</span>
                    </div>
                  </div>
                  <Button size="icon" variant="ghost" className="h-7 w-7 text-primary-foreground/70 hover:text-primary-foreground hover:bg-primary-foreground/10" onClick={handleCopyAccount}>
                    {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                  </Button>
                </div> : <Link to="/wallet/topup" className="flex items-center gap-3 bg-primary-foreground/5 rounded-xl px-3 py-2 border border-dashed border-primary-foreground/30 hover:bg-primary-foreground/10 transition-colors">
                  <Building2 className="h-4 w-4 text-primary-foreground/50" />
                  <div className="flex-1">
                    <p className="text-xs text-primary-foreground/70">{t("dashboard.getAccount")}</p>
                  </div>
                  <Plus className="h-3.5 w-3.5 text-primary-foreground/50" />
                </Link>}
            </div>
          </CardContent>
        </Card>

        {/* Quick Actions - Mobile Navigation */}
        <div className="md:hidden flex gap-1.5 mb-4 overflow-x-auto pb-2">
          <Link to="/wallet/topup">
            <Button variant="default" size="sm" className="whitespace-nowrap gradient-gold text-secondary-foreground h-7 px-2.5 text-xs">
              <Plus className="h-3.5 w-3.5 mr-1.5" />
              {t("dashboard.fundWallet")}
            </Button>
          </Link>
          <Link to="/history">
            <Button variant="outline" size="sm" className="whitespace-nowrap h-7 px-2.5 text-xs">
              <History className="h-3.5 w-3.5 mr-1.5" />
              {t("common.history")}
            </Button>
          </Link>
          <Link to="/referrals">
            <Button variant="outline" size="sm" className="whitespace-nowrap h-7 px-2.5 text-xs">
              <Users className="h-3.5 w-3.5 mr-1.5" />
              {t("common.referrals")}
            </Button>
          </Link>
        </div>

        {/* Advert Banner */}
        <AdvertBanner />

        {/* Quick Services Grid */}
        <div className="mb-5">
          <h2 className="text-base font-semibold mb-2">{t("dashboard.services")}</h2>
          <div className="grid grid-cols-2 gap-2">
            {/* Airtime */}
            <Link to="/airtime">
              <Card className="hover:shadow-card hover:border-primary/20 transition-all cursor-pointer h-full">
                <CardContent className="p-2 flex flex-col items-center text-center">
                  <div className="w-8 h-8 rounded-lg bg-primary flex items-center justify-center mb-1.5">
                    <Phone className="h-4 w-4 text-primary-foreground" />
                  </div>
                  <span className="text-[10px] font-semibold">{t("service.airtime")}</span>
                </CardContent>
              </Card>
            </Link>

            {/* Data */}
            <Link to="/data">
              <Card className="hover:shadow-card hover:border-primary/20 transition-all cursor-pointer h-full">
                <CardContent className="p-2 flex flex-col items-center text-center">
                  <div className="w-8 h-8 rounded-lg bg-emerald-500 flex items-center justify-center mb-1.5">
                    <Wifi className="h-4 w-4 text-white" />
                  </div>
                  <span className="text-[10px] font-semibold">{t("service.data")}</span>
                </CardContent>
              </Card>
            </Link>

            {/* Refer & Earn */}
            <Link to="/referrals">
              <Card className="hover:shadow-card hover:border-primary/20 transition-all cursor-pointer h-full">
                <CardContent className="p-2 flex flex-col items-center text-center">
                  <div className="w-8 h-8 rounded-lg bg-purple-500 flex items-center justify-center mb-1.5">
                    <Gift className="h-4 w-4 text-white" />
                  </div>
                  <span className="text-[10px] font-semibold">{t("service.refer")}</span>
                </CardContent>
              </Card>
            </Link>

            {/* Electricity */}
            <Link to="/bills/electricity">
              <Card className="hover:shadow-card hover:border-primary/20 transition-all cursor-pointer h-full">
                <CardContent className="p-2 flex flex-col items-center text-center">
                  <div className="w-8 h-8 rounded-lg bg-yellow-500 flex items-center justify-center mb-1.5">
                    <Zap className="h-4 w-4 text-white" />
                  </div>
                  <span className="text-[10px] font-semibold">{t("service.electricity")}</span>
                </CardContent>
              </Card>
            </Link>

            {/* Cable TV */}
            <Link to="/bills/cable">
              <Card className="hover:shadow-card hover:border-primary/20 transition-all cursor-pointer h-full">
                <CardContent className="p-2 flex flex-col items-center text-center">
                  <div className="w-8 h-8 rounded-lg bg-blue-500 flex items-center justify-center mb-1.5">
                    <Tv className="h-4 w-4 text-white" />
                  </div>
                  <span className="text-[10px] font-semibold">{t("service.cable")}</span>
                </CardContent>
              </Card>
            </Link>

            {/* Internet */}
            <Link to="/bills/internet">
              <Card className="hover:shadow-card hover:border-primary/20 transition-all cursor-pointer h-full">
                <CardContent className="p-2 flex flex-col items-center text-center">
                  <div className="w-8 h-8 rounded-lg bg-violet-500 flex items-center justify-center mb-1.5">
                    <Globe className="h-4 w-4 text-white" />
                  </div>
                  <span className="text-[10px] font-semibold">{t("service.internet")}</span>
                </CardContent>
              </Card>
            </Link>

            {/* Exam PINs */}
            <Link to="/exam-pin">
              <Card className="hover:shadow-card hover:border-primary/20 transition-all cursor-pointer h-full">
                <CardContent className="p-2 flex flex-col items-center text-center">
                  <div className="w-8 h-8 rounded-lg bg-orange-500 flex items-center justify-center mb-1.5">
                    <BookOpen className="h-4 w-4 text-white" />
                  </div>
                  <span className="text-[10px] font-semibold">{t("service.examPin")}</span>
                </CardContent>
              </Card>
            </Link>

            {/* Wallet Top-up */}
            <Link to="/wallet/topup">
              <Card className="hover:shadow-card hover:border-primary/20 transition-all cursor-pointer h-full">
                <CardContent className="p-2 flex flex-col items-center text-center">
                  <div className="w-8 h-8 rounded-lg bg-accent flex items-center justify-center mb-1.5">
                    <Wallet className="h-4 w-4 text-accent-foreground" />
                  </div>
                  <span className="text-[10px] font-semibold">{t("service.topup")}</span>
                </CardContent>
              </Card>
            </Link>

          </div>
        </div>

        {/* Everyday Money & Business Tools */}
        <div className="mb-5">
          <h2 className="text-base font-semibold mb-2">More Tools & Rewards</h2>
          <div className="grid grid-cols-2 gap-2">
            <Link to="/rewards">
              <Card className="hover:shadow-card hover:border-primary/20 transition-all cursor-pointer h-full">
                <CardContent className="p-2 flex flex-col items-center text-center">
                  <div className="w-8 h-8 rounded-lg bg-amber-500 flex items-center justify-center mb-1.5">
                    <Flame className="h-4 w-4 text-white" />
                  </div>
                  <span className="text-[10px] font-semibold">Daily Rewards</span>
                </CardContent>
              </Card>
            </Link>

            <Link to="/savings">
              <Card className="hover:shadow-card hover:border-primary/20 transition-all cursor-pointer h-full">
                <CardContent className="p-2 flex flex-col items-center text-center">
                  <div className="w-8 h-8 rounded-lg bg-teal-500 flex items-center justify-center mb-1.5">
                    <PiggyBank className="h-4 w-4 text-white" />
                  </div>
                  <span className="text-[10px] font-semibold">Savings & Ajo</span>
                </CardContent>
              </Card>
            </Link>

            <Link to="/business">
              <Card className="hover:shadow-card hover:border-primary/20 transition-all cursor-pointer h-full">
                <CardContent className="p-2 flex flex-col items-center text-center">
                  <div className="w-8 h-8 rounded-lg bg-indigo-500 flex items-center justify-center mb-1.5">
                    <Briefcase className="h-4 w-4 text-white" />
                  </div>
                  <span className="text-[10px] font-semibold">Invoices & Debt Book</span>
                </CardContent>
              </Card>
            </Link>

            <Link to="/reseller">
              <Card className="hover:shadow-card hover:border-primary/20 transition-all cursor-pointer h-full">
                <CardContent className="p-2 flex flex-col items-center text-center">
                  <div className="w-8 h-8 rounded-lg bg-rose-500 flex items-center justify-center mb-1.5">
                    <Store className="h-4 w-4 text-white" />
                  </div>
                  <span className="text-[10px] font-semibold">Agent / Reseller Mode</span>
                </CardContent>
              </Card>
            </Link>

            <Link to="/bulk-recharge">
              <Card className="hover:shadow-card hover:border-primary/20 transition-all cursor-pointer h-full">
                <CardContent className="p-2 flex flex-col items-center text-center">
                  <div className="w-8 h-8 rounded-lg bg-cyan-500 flex items-center justify-center mb-1.5">
                    <Send className="h-4 w-4 text-white" />
                  </div>
                  <span className="text-[10px] font-semibold">Bulk Recharge</span>
                </CardContent>
              </Card>
            </Link>

            <Link to="/airtime-to-cash">
              <Card className="hover:shadow-card hover:border-primary/20 transition-all cursor-pointer h-full">
                <CardContent className="p-2 flex flex-col items-center text-center">
                  <div className="w-8 h-8 rounded-lg bg-lime-600 flex items-center justify-center mb-1.5">
                    <ArrowLeftRight className="h-4 w-4 text-white" />
                  </div>
                  <span className="text-[10px] font-semibold">Airtime to Cash</span>
                </CardContent>
              </Card>
            </Link>

            <Link to="/bill-split">
              <Card className="hover:shadow-card hover:border-primary/20 transition-all cursor-pointer h-full">
                <CardContent className="p-2 flex flex-col items-center text-center">
                  <div className="w-8 h-8 rounded-lg bg-sky-500 flex items-center justify-center mb-1.5">
                    <Split className="h-4 w-4 text-white" />
                  </div>
                  <span className="text-[10px] font-semibold">Bill Split</span>
                </CardContent>
              </Card>
            </Link>

            <Link to="/events-dues">
              <Card className="hover:shadow-card hover:border-primary/20 transition-all cursor-pointer h-full">
                <CardContent className="p-2 flex flex-col items-center text-center">
                  <div className="w-8 h-8 rounded-lg bg-fuchsia-500 flex items-center justify-center mb-1.5">
                    <Ticket className="h-4 w-4 text-white" />
                  </div>
                  <span className="text-[10px] font-semibold">Events & Dues</span>
                </CardContent>
              </Card>
            </Link>

            <Link to="/gift-cards">
              <Card className="hover:shadow-card hover:border-primary/20 transition-all cursor-pointer h-full">
                <CardContent className="p-2 flex flex-col items-center text-center">
                  <div className="w-8 h-8 rounded-lg bg-pink-500 flex items-center justify-center mb-1.5">
                    <Gift className="h-4 w-4 text-white" />
                  </div>
                  <span className="text-[10px] font-semibold">Gift Cards</span>
                </CardContent>
              </Card>
            </Link>

            <Link to="/betting">
              <Card className="hover:shadow-card hover:border-primary/20 transition-all cursor-pointer h-full">
                <CardContent className="p-2 flex flex-col items-center text-center">
                  <div className="w-8 h-8 rounded-lg bg-green-600 flex items-center justify-center mb-1.5">
                    <Trophy className="h-4 w-4 text-white" />
                  </div>
                  <span className="text-[10px] font-semibold">Betting Funding</span>
                </CardContent>
              </Card>
            </Link>

            <Link to="/recharge-pins">
              <Card className="hover:shadow-card hover:border-primary/20 transition-all cursor-pointer h-full">
                <CardContent className="p-2 flex flex-col items-center text-center">
                  <div className="w-8 h-8 rounded-lg bg-amber-600 flex items-center justify-center mb-1.5">
                    <Printer className="h-4 w-4 text-white" />
                  </div>
                  <span className="text-[10px] font-semibold">e-PIN Printing</span>
                </CardContent>
              </Card>
            </Link>

            <Link to="/bulk-sms">
              <Card className="hover:shadow-card hover:border-primary/20 transition-all cursor-pointer h-full">
                <CardContent className="p-2 flex flex-col items-center text-center">
                  <div className="w-8 h-8 rounded-lg bg-blue-600 flex items-center justify-center mb-1.5">
                    <MessageSquareText className="h-4 w-4 text-white" />
                  </div>
                  <span className="text-[10px] font-semibold">Bulk SMS</span>
                </CardContent>
              </Card>
            </Link>

            <Link to="/travel">
              <Card className="hover:shadow-card hover:border-primary/20 transition-all cursor-pointer h-full">
                <CardContent className="p-2 flex flex-col items-center text-center">
                  <div className="w-8 h-8 rounded-lg bg-slate-600 flex items-center justify-center mb-1.5">
                    <Bus className="h-4 w-4 text-white" />
                  </div>
                  <span className="text-[10px] font-semibold">Travel & Transport</span>
                </CardContent>
              </Card>
            </Link>
          </div>
        </div>
        {/* Recent Transactions */}
        <RecentTransactions key={refreshKey} />

      </main>

      {/* Render outside the pull-to-refresh transform so it stays viewport-locked. */}
      {createPortal(<nav className="md:hidden fixed bottom-0 left-0 right-0 bg-background/95 backdrop-blur-xl border-t border-border z-50 pb-[env(safe-area-inset-bottom)] overscroll-none touch-none">
        <div className="flex items-center justify-around py-1.5 px-2">
          <Link to="/dashboard" className="flex flex-col items-center gap-0.5 py-1.5 px-2 text-primary">
            <Wallet className="h-4 w-4" />
            <span className="text-[10px] font-medium">{t("common.home")}</span>
          </Link>
          <Link to="/history" className="flex flex-col items-center gap-0.5 py-1.5 px-2 text-muted-foreground hover:text-foreground transition-colors">
            <History className="h-4 w-4" />
            <span className="text-[10px] font-medium">{t("common.history")}</span>
          </Link>
          <Link to="/referrals" className="flex flex-col items-center gap-0.5 py-1.5 px-2 text-muted-foreground hover:text-foreground transition-colors">
            <Users className="h-4 w-4" />
            <span className="text-[10px] font-medium">{t("common.referrals")}</span>
          </Link>
          <Link to="/profile" className="flex flex-col items-center gap-0.5 py-1.5 px-2 text-muted-foreground hover:text-foreground transition-colors">
            <User className="h-4 w-4" />
            <span className="text-[10px] font-medium">{t("common.profile")}</span>
          </Link>
          <Link to="/settings" className="flex flex-col items-center gap-0.5 py-1.5 px-2 text-muted-foreground hover:text-foreground transition-colors">
            <Settings className="h-4 w-4" />
            <span className="text-[10px] font-medium">{t("common.settings")}</span>
          </Link>
        </div>
      </nav>, document.body)}
    </div></PullToRefresh></PageTransition>;
};
export default Dashboard;