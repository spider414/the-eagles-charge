import { useEffect, useState, useCallback } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowLeft, Ticket, Plus, Share2, CheckCircle2, Trash2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/use-toast";
import { useLanguage } from "@/contexts/LanguageContext";
import { supabase } from "@/integrations/supabase/client";
import PageTransition from "@/components/PageTransition";

interface TicketEntry {
  name: string;
  phone: string;
  code: string;
  checked_in: boolean;
}

interface CollectionRow {
  id: string;
  title: string;
  kind: string;
  amount: number;
  venue_or_note: string | null;
  event_date: string | null;
  entries: TicketEntry[];
}

const EventsDues = () => {
  const navigate = useNavigate();
  const { user, profile, isLoading } = useAuth();
  const { toast } = useToast();
  const { formatCurrency } = useLanguage();

  const [items, setItems] = useState<CollectionRow[]>([]);
  const [title, setTitle] = useState("");
  const [kind, setKind] = useState("event");
  const [amount, setAmount] = useState("");
  const [venue, setVenue] = useState("");
  const [eventDate, setEventDate] = useState("");
  const [buyerNames, setBuyerNames] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!isLoading && !user) navigate("/auth");
  }, [user, isLoading, navigate]);

  const loadItems = useCallback(async () => {
    if (!user) return;
    const { data } = await supabase
      .from("event_collections" as never)
      .select("*")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false });
    setItems((data as unknown as CollectionRow[]) ?? []);
  }, [user]);

  useEffect(() => { loadItems(); }, [loadItems]);

  const createCollection = async (e: React.FormEvent) => {
    e.preventDefault();
    const amt = Number(amount);
    if (!user || !title.trim() || !Number.isFinite(amt) || amt <= 0) {
      toast({ title: "Enter a title and valid fee/ticket price", variant: "destructive" });
      return;
    }
    const { error } = await supabase.from("event_collections" as never).insert({
      user_id: user.id,
      title: title.trim(),
      kind,
      amount: amt,
      venue_or_note: venue.trim() || null,
      event_date: eventDate || null,
    } as never);
    if (error) {
      toast({ title: "Could not create collection", description: error.message, variant: "destructive" });
      return;
    }
    setTitle(""); setAmount(""); setVenue(""); setEventDate("");
    toast({ title: kind === "event" ? "Event created!" : "Dues collection created!" });
    loadItems();
  };

  const issueTicket = async (col: CollectionRow) => {
    const name = (buyerNames[col.id] || "").trim();
    if (!name) return;
    const code = `HRM-${Math.random().toString(36).substring(2, 8).toUpperCase()}`;
    const updated: TicketEntry[] = [...col.entries, { name, phone: "", code, checked_in: false }];
    await supabase.from("event_collections" as never).update({ entries: updated } as never).eq("id", col.id);
    setBuyerNames((p) => ({ ...p, [col.id]: "" }));
    toast({ title: `Issued ${code} for ${name}` });
    loadItems();
  };

  const toggleCheckIn = async (col: CollectionRow, idx: number) => {
    const updated = col.entries.map((e, i) => (i === idx ? { ...e, checked_in: !e.checked_in } : e));
    await supabase.from("event_collections" as never).update({ entries: updated } as never).eq("id", col.id);
    loadItems();
  };

  const shareTicket = (col: CollectionRow, entry: TicketEntry) => {
    const msg = `*${col.kind === "event" ? "EVENT TICKET" : "PAYMENT RECEIPT"}*\n${col.title}\nName: ${entry.name}\nCode: *${entry.code}*\nAmount: ${formatCurrency(col.amount)}${col.event_date ? `\nDate: ${col.event_date}` : ""}${col.venue_or_note ? `\nVenue/Note: ${col.venue_or_note}` : ""}\n\nVerified on HARMIC RECHARGE`;
    window.open(`https://wa.me/?text=${encodeURIComponent(msg)}`, "_blank");
  };

  const shareInvite = (col: CollectionRow) => {
    const pay = profile?.dva_account_number
      ? `\n\nPay to:\n${profile.dva_bank_name} — ${profile.dva_account_number}`
      : "";
    const msg = `*${col.title}*\n${col.kind === "event" ? "Ticket" : "Fee"}: ${formatCurrency(col.amount)}${col.event_date ? `\nDate: ${col.event_date}` : ""}${col.venue_or_note ? `\nInfo: ${col.venue_or_note}` : ""}${pay}`;
    window.open(`https://wa.me/?text=${encodeURIComponent(msg)}`, "_blank");
  };

  return (
    <PageTransition>
      <div className="min-h-screen bg-background pb-12">
        <header className="sticky top-0 z-40 border-b border-border/50 bg-background/95 backdrop-blur-xl pt-[env(safe-area-inset-top)]">
          <div className="container flex h-14 items-center gap-3">
            <Link to="/dashboard"><Button variant="ghost" size="icon"><ArrowLeft className="h-5 w-5" /></Button></Link>
            <h1 className="text-lg font-bold">Event Tickets & Dues</h1>
          </div>
        </header>

        <main className="container max-w-xl py-4 space-y-4">
          <Card>
            <CardHeader className="pb-2">
              <CardTitle className="text-sm flex items-center gap-2"><Ticket className="h-4 w-4 text-primary" /> Create Event or Fee Collection</CardTitle>
            </CardHeader>
            <CardContent>
              <form onSubmit={createCollection} className="space-y-2.5">
                <Input placeholder="Title (e.g. Youth Concert, Estate Dues, PTA Levy)" value={title} onChange={(e) => setTitle(e.target.value)} />
                <div className="grid grid-cols-2 gap-2">
                  <Select value={kind} onValueChange={setKind}>
                    <SelectTrigger><SelectValue /></SelectTrigger>
                    <SelectContent>
                      <SelectItem value="event">Event Ticket</SelectItem>
                      <SelectItem value="dues">School / Church / Estate Dues</SelectItem>
                    </SelectContent>
                  </Select>
                  <Input type="number" min={100} placeholder="Fee / Price (₦)" value={amount} onChange={(e) => setAmount(e.target.value)} />
                </div>
                <div className="grid grid-cols-2 gap-2">
                  <Input placeholder="Venue or Note" value={venue} onChange={(e) => setVenue(e.target.value)} />
                  <Input type="date" value={eventDate} onChange={(e) => setEventDate(e.target.value)} />
                </div>
                <Button type="submit" className="w-full"><Plus className="h-4 w-4 mr-1.5" /> Create</Button>
              </form>
            </CardContent>
          </Card>

          {items.map((col) => (
            <Card key={col.id}>
              <CardContent className="p-4 space-y-3">
                <div className="flex items-start justify-between gap-2">
                  <div>
                    <h3 className="font-semibold">{col.title}</h3>
                    <p className="text-xs text-muted-foreground">
                      {formatCurrency(col.amount)} • {col.entries.length} issued • Total {formatCurrency(col.entries.length * col.amount)}
                    </p>
                  </div>
                  <div className="flex gap-1">
                    <Button size="sm" variant="outline" onClick={() => shareInvite(col)}><Share2 className="h-3.5 w-3.5 mr-1" /> Share</Button>
                    <Button size="icon" variant="ghost" className="h-8 w-8" onClick={async () => { await supabase.from("event_collections" as never).delete().eq("id", col.id); loadItems(); }}>
                      <Trash2 className="h-4 w-4 text-muted-foreground" />
                    </Button>
                  </div>
                </div>

                <div className="flex gap-2">
                  <Input
                    placeholder="Attendee / Payer name"
                    value={buyerNames[col.id] ?? ""}
                    onChange={(e) => setBuyerNames((p) => ({ ...p, [col.id]: e.target.value }))}
                  />
                  <Button size="sm" onClick={() => issueTicket(col)}>Issue Code</Button>
                </div>

                {col.entries.length > 0 && (
                  <div className="space-y-1.5">
                    {col.entries.map((entry, idx) => (
                      <div key={entry.code} className="flex items-center justify-between text-xs py-1.5 border-b border-border/40 last:border-0">
                        <div>
                          <span className="font-medium">{entry.name}</span>
                          <span className="ml-2 font-mono text-muted-foreground">{entry.code}</span>
                        </div>
                        <div className="flex gap-1">
                          <Button size="sm" variant={entry.checked_in ? "default" : "outline"} className="h-7 text-xs" onClick={() => toggleCheckIn(col, idx)}>
                            <CheckCircle2 className="h-3 w-3 mr-1" /> {entry.checked_in ? "Verified" : "Verify"}
                          </Button>
                          <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => shareTicket(col, entry)}>
                            <Share2 className="h-3.5 w-3.5" />
                          </Button>
                        </div>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>
          ))}
        </main>
      </div>
    </PageTransition>
  );
};

export default EventsDues;