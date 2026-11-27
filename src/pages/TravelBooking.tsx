import { useEffect, useState, useCallback } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowLeft, Bus, Plane } from "lucide-react";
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

const CITIES = ["Lagos", "Abuja", "Port Harcourt", "Enugu", "Kano", "Benin City", "Ibadan", "Owerri", "Asaba", "Kaduna"];
const BUS_OPERATORS = ["GIGM", "Peace Mass Transit", "ABC Transport", "Chisco Transport", "GUO Transport"];
const AIRLINES = ["Air Peace", "Ibom Air", "United Nigeria", "ValueJet", "Green Africa"];

const TravelBooking = () => {
  const navigate = useNavigate();
  const { user, profile, isLoading, refreshProfile } = useAuth();
  const { toast } = useToast();
  const { formatCurrency } = useLanguage();

  const [mode, setMode] = useState<"bus" | "flight">("bus");
  const [operator, setOperator] = useState(BUS_OPERATORS[0]);
  const [fromCity, setFromCity] = useState("Lagos");
  const [toCity, setToCity] = useState("Abuja");
  const [travelDate, setTravelDate] = useState("");
  const [passenger, setPassenger] = useState("");
  const [fare, setFare] = useState("25000");
  const [orders, setOrders] = useState<ServiceOrder[]>([]);
  const [busy, setBusy] = useState(false);

  useEffect(() => { if (!isLoading && !user) navigate("/auth"); }, [user, isLoading, navigate]);

  const loadOrders = useCallback(async () => {
    if (!user) return;
    const { data } = await supabase.from("service_orders" as never).select("*").eq("category", "travel").order("created_at", { ascending: false }).limit(20);
    setOrders((data as unknown as ServiceOrder[]) ?? []);
  }, [user]);

  useEffect(() => { loadOrders(); }, [loadOrders]);

  const switchMode = (m: "bus" | "flight") => {
    setMode(m);
    setOperator(m === "bus" ? BUS_OPERATORS[0] : AIRLINES[0]);
    setFare(m === "bus" ? "25000" : "95000");
  };

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const amt = Number(fare);
    if (!passenger.trim() || !travelDate || fromCity === toCity || !Number.isFinite(amt) || amt < 1000) {
      toast({ title: "Choose different cities, travel date, passenger name, and valid fare", variant: "destructive" });
      return;
    }
    setBusy(true);
    try {
      const { data, error } = await supabase.functions.invoke("harmic-tools", {
        body: {
          action: "place_service_order",
          category: "travel",
          title: `${mode === "bus" ? "Bus" : "Flight"}: ${fromCity} → ${toCity} (${operator})`,
          amount: amt,
          details: { Mode: mode.toUpperCase(), Operator: operator, Route: `${fromCity} → ${toCity}`, Date: travelDate, Passenger: passenger.trim() },
        },
      });
      if (error || data?.error) throw new Error(data?.error || error?.message);
      toast({ title: "Travel booking submitted!", description: "Your ticket/PNR code will appear below once confirmed." });
      setPassenger("");
      await Promise.all([loadOrders(), refreshProfile()]);
    } catch (err) {
      toast({ title: "Booking failed", description: err instanceof Error ? err.message : "Try again", variant: "destructive" });
    } finally { setBusy(false); }
  };

  return (
    <PageTransition>
      <div className="min-h-screen bg-background pb-12">
        <header className="sticky top-0 z-40 border-b border-border/50 bg-background/95 backdrop-blur-xl pt-[env(safe-area-inset-top)]">
          <div className="container flex h-14 items-center justify-between">
            <div className="flex items-center gap-3">
              <Link to="/dashboard"><Button variant="ghost" size="icon"><ArrowLeft className="h-5 w-5" /></Button></Link>
              <h1 className="text-lg font-bold">Travel & Transport</h1>
            </div>
            <span className="text-xs text-muted-foreground">{formatCurrency(profile?.wallet_balance ?? 0)}</span>
          </div>
        </header>
        <main className="container max-w-xl py-4 space-y-4">
          <Card>
            <CardHeader className="pb-2">
              <div className="flex gap-2">
                <Button size="sm" variant={mode === "bus" ? "default" : "outline"} className="flex-1" onClick={() => switchMode("bus")}>
                  <Bus className="h-4 w-4 mr-1.5" /> Interstate Bus
                </Button>
                <Button size="sm" variant={mode === "flight" ? "default" : "outline"} className="flex-1" onClick={() => switchMode("flight")}>
                  <Plane className="h-4 w-4 mr-1.5" /> Domestic Flight
                </Button>
              </div>
              <CardTitle className="text-sm pt-2">Book Your Trip</CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={submit} className="space-y-3">
                <Select value={operator} onValueChange={setOperator}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {(mode === "bus" ? BUS_OPERATORS : AIRLINES).map((op) => <SelectItem key={op} value={op}>{op}</SelectItem>)}
                  </SelectContent>
                </Select>
                <div className="grid grid-cols-2 gap-2">
                  <Select value={fromCity} onValueChange={setFromCity}>
                    <SelectTrigger><SelectValue placeholder="From" /></SelectTrigger>
                    <SelectContent>{CITIES.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
                  </Select>
                  <Select value={toCity} onValueChange={setToCity}>
                    <SelectTrigger><SelectValue placeholder="To" /></SelectTrigger>
                    <SelectContent>{CITIES.map((c) => <SelectItem key={c} value={c}>{c}</SelectItem>)}</SelectContent>
                  </Select>
                </div>
                <Input placeholder="Passenger Full Name" value={passenger} onChange={(e) => setPassenger(e.target.value)} />
                <div className="grid grid-cols-2 gap-2">
                  <Input type="date" value={travelDate} onChange={(e) => setTravelDate(e.target.value)} />
                  <Input type="number" min={1000} placeholder="Fare Estimate (₦)" value={fare} onChange={(e) => setFare(e.target.value)} />
                </div>
                <Button type="submit" className="w-full gradient-gold text-secondary-foreground" disabled={busy}>
                  Book & Pay {formatCurrency(Number(fare) || 0)}
                </Button>
              </form>
            </CardContent>
          </Card>
          <ServiceOrderList orders={orders} deliveryPlaceholder="Ticket / PNR booking code..." printable onRefresh={loadOrders} />
        </main>
      </div>
    </PageTransition>
  );
};
export default TravelBooking;