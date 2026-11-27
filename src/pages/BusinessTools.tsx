import { useEffect, useState, useCallback } from "react";
import { Link, useNavigate } from "react-router-dom";
import { ArrowLeft, FileText, BookMarked, Plus, Share2, CheckCircle2, Trash2, Eye } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription, DialogFooter } from "@/components/ui/dialog";
import { useAuth } from "@/contexts/AuthContext";
import { useToast } from "@/hooks/use-toast";
import { useLanguage } from "@/contexts/LanguageContext";
import { supabase } from "@/integrations/supabase/client";
import PageTransition from "@/components/PageTransition";

interface InvoiceRow {
  id: string;
  invoice_number: string;
  business_name: string;
  customer_name: string;
  customer_phone: string | null;
  items: { name: string; amount: number }[];
  total_amount: number;
  status: string;
  created_at: string;
}

interface DebtRow {
  id: string;
  customer_name: string;
  customer_phone: string | null;
  description: string | null;
  total_amount: number;
  amount_paid: number;
  due_date: string | null;
  status: string;
}

const BusinessTools = () => {
  const navigate = useNavigate();
  const { user, profile, isLoading } = useAuth();
  const { toast } = useToast();
  const { formatCurrency } = useLanguage();

  const [invoices, setInvoices] = useState<InvoiceRow[]>([]);
  const [previewInvoiceId, setPreviewInvoiceId] = useState<string | null>(null);
  const previewInvoice = invoices.find((invoice) => invoice.id === previewInvoiceId);
  const [debts, setDebts] = useState<DebtRow[]>([]);

  // Invoice form
  const [bizName, setBizName] = useState("");
  const [custName, setCustName] = useState("");
  const [custPhone, setCustPhone] = useState("");
  const [itemDesc, setItemDesc] = useState("");
  const [itemAmt, setItemAmt] = useState("");

  // Debt form
  const [debtCustomer, setDebtCustomer] = useState("");
  const [debtPhone, setDebtPhone] = useState("");
  const [debtDesc, setDebtDesc] = useState("");
  const [debtAmt, setDebtAmt] = useState("");
  const [debtDue, setDebtDue] = useState("");
  const [payInputs, setPayInputs] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!isLoading && !user) navigate("/auth");
  }, [user, isLoading, navigate]);

  const loadAll = useCallback(async () => {
    if (!user) return;
    const [{ data: inv }, { data: dbt }] = await Promise.all([
      supabase.from("business_invoices" as never).select("*").eq("user_id", user.id).order("created_at", { ascending: false }),
      supabase.from("business_debts" as never).select("*").eq("user_id", user.id).order("created_at", { ascending: false }),
    ]);
    setInvoices((inv as unknown as InvoiceRow[]) ?? []);
    setDebts((dbt as unknown as DebtRow[]) ?? []);
  }, [user]);

  useEffect(() => { loadAll(); }, [loadAll]);

  const createInvoice = async (e: React.FormEvent) => {
    e.preventDefault();
    const amt = Number(itemAmt);
    if (!user || !custName.trim() || !itemDesc.trim() || !Number.isFinite(amt) || amt <= 0) {
      toast({ title: "Enter customer name, item/service, and valid amount", variant: "destructive" });
      return;
    }
    const invNum = `INV-${Date.now().toString().slice(-6)}`;
    const { error } = await supabase.from("business_invoices" as never).insert({
      user_id: user.id,
      invoice_number: invNum,
      business_name: bizName.trim() || profile?.full_name || "My Business",
      customer_name: custName.trim(),
      customer_phone: custPhone.trim() || null,
      items: [{ name: itemDesc.trim(), amount: amt }],
      total_amount: amt,
      status: "unpaid",
    } as never);
    if (error) {
      toast({ title: "Could not save invoice", description: error.message, variant: "destructive" });
      return;
    }
    setCustName(""); setCustPhone(""); setItemDesc(""); setItemAmt("");
    toast({ title: `Invoice ${invNum} created` });
    loadAll();
  };

  const toggleInvoicePaid = async (inv: InvoiceRow) => {
    const next = inv.status === "paid" ? "unpaid" : "paid";
    await supabase.from("business_invoices" as never).update({ status: next } as never).eq("id", inv.id);
    loadAll();
  };

  const shareInvoice = (inv: InvoiceRow) => {
    const payInfo = profile?.dva_account_number
      ? `\n\nPay to:\nBank: ${profile.dva_bank_name}\nAccount: ${profile.dva_account_number}\nName: ${profile.dva_account_name || profile.full_name}`
      : "";
    const itemLines = inv.items.map((i) => `• ${i.name}: ${formatCurrency(i.amount)}`).join("\n");
    const msg = `*${inv.status === "paid" ? "RECEIPT" : "INVOICE"} — ${inv.business_name}*\nRef: ${inv.invoice_number}\nCustomer: ${inv.customer_name}\n\n${itemLines}\n\n*Total: ${formatCurrency(inv.total_amount)}*\nStatus: ${inv.status.toUpperCase()}${inv.status === "unpaid" ? payInfo : ""}\n\nSent via HARMIC RECHARGE`;
    const phone = inv.customer_phone?.replace(/\D/g, "").replace(/^0/, "234") || "";
    window.open(`https://wa.me/${phone}?text=${encodeURIComponent(msg)}`, "_blank");
  };

  const addDebt = async (e: React.FormEvent) => {
    e.preventDefault();
    const amt = Number(debtAmt);
    if (!user || !debtCustomer.trim() || !Number.isFinite(amt) || amt <= 0) {
      toast({ title: "Enter customer name and amount owed", variant: "destructive" });
      return;
    }
    const { error } = await supabase.from("business_debts" as never).insert({
      user_id: user.id,
      customer_name: debtCustomer.trim(),
      customer_phone: debtPhone.trim() || null,
      description: debtDesc.trim() || null,
      total_amount: amt,
      due_date: debtDue || null,
    } as never);
    if (error) {
      toast({ title: "Could not save record", description: error.message, variant: "destructive" });
      return;
    }
    setDebtCustomer(""); setDebtPhone(""); setDebtDesc(""); setDebtAmt(""); setDebtDue("");
    toast({ title: "Debt recorded" });
    loadAll();
  };

  const recordPayment = async (debt: DebtRow) => {
    const paid = Number(payInputs[debt.id]);
    if (!Number.isFinite(paid) || paid <= 0) return;
    const newPaid = Math.min(Number(debt.total_amount), Number(debt.amount_paid) + paid);
    const status = newPaid >= Number(debt.total_amount) ? "settled" : "owed";
    await supabase.from("business_debts" as never).update({ amount_paid: newPaid, status } as never).eq("id", debt.id);
    setPayInputs((p) => ({ ...p, [debt.id]: "" }));
    toast({ title: status === "settled" ? "Debt fully settled!" : "Payment recorded" });
    loadAll();
  };

  const remindDebt = (debt: DebtRow) => {
    const balance = Math.max(0, Number(debt.total_amount) - Number(debt.amount_paid));
    const msg = `Hello ${debt.customer_name}, friendly reminder of your balance of *${formatCurrency(balance)}*${debt.description ? ` for ${debt.description}` : ""}.${profile?.dva_account_number ? `\n\nTransfer to:\n${profile.dva_bank_name} — ${profile.dva_account_number}` : ""}\n\nThank you!`;
    const phone = debt.customer_phone?.replace(/\D/g, "").replace(/^0/, "234") || "";
    window.open(`https://wa.me/${phone}?text=${encodeURIComponent(msg)}`, "_blank");
  };

  const totalOwed = debts.reduce((s, d) => s + Math.max(0, Number(d.total_amount) - Number(d.amount_paid)), 0);

  return (
    <PageTransition>
      <div className="min-h-screen bg-background pb-12">
        <header className="sticky top-0 z-40 border-b border-border/50 bg-background/95 backdrop-blur-xl pt-[env(safe-area-inset-top)]">
          <div className="container flex h-14 items-center gap-3">
            <Link to="/dashboard"><Button variant="ghost" size="icon"><ArrowLeft className="h-5 w-5" /></Button></Link>
            <h1 className="text-lg font-bold">Small Business Tools</h1>
          </div>
        </header>

        <main className="container max-w-xl py-4 space-y-4">
          <Tabs defaultValue="invoices">
            <TabsList className="grid w-full grid-cols-2">
              <TabsTrigger value="invoices"><FileText className="h-4 w-4 mr-1.5" /> Invoices & Receipts</TabsTrigger>
              <TabsTrigger value="debts"><BookMarked className="h-4 w-4 mr-1.5" /> Debt Book</TabsTrigger>
            </TabsList>

            <TabsContent value="invoices" className="space-y-4 mt-3">
              <Card>
                <CardHeader className="pb-2"><CardTitle className="text-sm">Create Invoice / Receipt</CardTitle></CardHeader>
                <CardContent>
                  <form onSubmit={createInvoice} className="space-y-2.5">
                    <Input placeholder="Your Business / Shop Name" value={bizName} onChange={(e) => setBizName(e.target.value)} />
                    <div className="grid grid-cols-2 gap-2">
                      <Input placeholder="Customer Name" value={custName} onChange={(e) => setCustName(e.target.value)} />
                      <Input placeholder="WhatsApp Phone (optional)" value={custPhone} onChange={(e) => setCustPhone(e.target.value)} />
                    </div>
                    <div className="grid grid-cols-2 gap-2">
                      <Input placeholder="Item / Service" value={itemDesc} onChange={(e) => setItemDesc(e.target.value)} />
                      <Input type="number" min={1} placeholder="Amount (₦)" value={itemAmt} onChange={(e) => setItemAmt(e.target.value)} />
                    </div>
                    <Button type="submit" className="w-full"><Plus className="h-4 w-4 mr-1.5" /> Create Invoice</Button>
                  </form>
                </CardContent>
              </Card>

              {invoices.map((inv) => (
                <Card key={inv.id}>
                  <CardContent className="p-4 space-y-2">
                    <div className="flex items-start justify-between">
                      <div>
                        <p className="font-semibold">{inv.customer_name} • {formatCurrency(inv.total_amount)}</p>
                        <p className="text-xs text-muted-foreground">{inv.invoice_number} • {inv.business_name} • {inv.status.toUpperCase()}</p>
                      </div>
                      <Button variant="ghost" size="icon" className="h-8 w-8" onClick={async () => { await supabase.from("business_invoices" as never).delete().eq("id", inv.id); loadAll(); }}>
                        <Trash2 className="h-4 w-4 text-muted-foreground" />
                      </Button>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <Button size="sm" variant="outline" onClick={() => setPreviewInvoiceId(inv.id)}>
                        <Eye className="h-3.5 w-3.5 mr-1" /> Preview
                      </Button>
                      <Button size="sm" variant={inv.status === "paid" ? "secondary" : "default"} onClick={() => toggleInvoicePaid(inv)}>
                        <CheckCircle2 className="h-3.5 w-3.5 mr-1" /> {inv.status === "paid" ? "Paid" : "Mark Paid"}
                      </Button>
                      <Button size="sm" variant="outline" onClick={() => shareInvoice(inv)}>
                        <Share2 className="h-3.5 w-3.5 mr-1" /> Send on WhatsApp
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </TabsContent>

            <TabsContent value="debts" className="space-y-4 mt-3">
              <Card className="gradient-hero text-primary-foreground">
                <CardContent className="p-4 flex items-center justify-between">
                  <div>
                    <p className="text-xs text-primary-foreground/75">Total Customers Owe You</p>
                    <p className="text-2xl font-bold">{formatCurrency(totalOwed)}</p>
                  </div>
                  <BookMarked className="h-8 w-8 text-primary-foreground/80" />
                </CardContent>
              </Card>

              <Card>
                <CardHeader className="pb-2"><CardTitle className="text-sm">Record Customer Credit / Debt</CardTitle></CardHeader>
                <CardContent>
                  <form onSubmit={addDebt} className="space-y-2.5">
                    <div className="grid grid-cols-2 gap-2">
                      <Input placeholder="Customer Name" value={debtCustomer} onChange={(e) => setDebtCustomer(e.target.value)} />
                      <Input placeholder="Phone (for WhatsApp)" value={debtPhone} onChange={(e) => setDebtPhone(e.target.value)} />
                    </div>
                    <Input placeholder="What did they buy?" value={debtDesc} onChange={(e) => setDebtDesc(e.target.value)} />
                    <div className="grid grid-cols-2 gap-2">
                      <Input type="number" min={1} placeholder="Amount Owed (₦)" value={debtAmt} onChange={(e) => setDebtAmt(e.target.value)} />
                      <Input type="date" value={debtDue} onChange={(e) => setDebtDue(e.target.value)} />
                    </div>
                    <Button type="submit" className="w-full"><Plus className="h-4 w-4 mr-1.5" /> Save to Debt Book</Button>
                  </form>
                </CardContent>
              </Card>

              {debts.map((debt) => {
                const balance = Math.max(0, Number(debt.total_amount) - Number(debt.amount_paid));
                return (
                  <Card key={debt.id}>
                    <CardContent className="p-4 space-y-2.5">
                      <div className="flex items-start justify-between">
                        <div>
                          <p className="font-semibold">{debt.customer_name}</p>
                          <p className="text-xs text-muted-foreground">
                            Balance: {formatCurrency(balance)} of {formatCurrency(debt.total_amount)} {debt.description ? `• ${debt.description}` : ""}
                          </p>
                        </div>
                        <Button size="sm" variant="outline" onClick={() => remindDebt(debt)}>
                          <Share2 className="h-3.5 w-3.5 mr-1" /> Remind
                        </Button>
                      </div>
                      {balance > 0 && (
                        <div className="flex gap-2">
                          <Input
                            type="number"
                            min={1}
                            placeholder="Record payment (₦)"
                            value={payInputs[debt.id] ?? ""}
                            onChange={(e) => setPayInputs((p) => ({ ...p, [debt.id]: e.target.value }))}
                          />
                          <Button size="sm" onClick={() => recordPayment(debt)}>Record Paid</Button>
                        </div>
                      )}
                    </CardContent>
                  </Card>
                );
              })}
            </TabsContent>
          </Tabs>
        </main>
        <Dialog open={Boolean(previewInvoice)} onOpenChange={(open) => { if (!open) setPreviewInvoiceId(null); }}>
          <DialogContent className="w-[calc(100%-2rem)] max-w-lg max-h-[85dvh] overflow-y-auto rounded-lg p-4 sm:p-6">
            {previewInvoice && (
              <>
                <DialogHeader className="pr-6 text-left">
                  <DialogTitle>{previewInvoice.status === "paid" ? "Receipt Preview" : "Invoice Preview"}</DialogTitle>
                  <DialogDescription className="break-words">{previewInvoice.invoice_number}</DialogDescription>
                </DialogHeader>
                <div className="space-y-5 min-w-0">
                  <div className="border-b border-border pb-4 space-y-2">
                    <h2 className="text-xl font-bold break-words">{previewInvoice.business_name}</h2>
                    <div className="flex flex-wrap items-center justify-between gap-2 text-sm">
                      <p className="text-muted-foreground">{new Date(previewInvoice.created_at).toLocaleDateString(undefined, { day: "numeric", month: "short", year: "numeric" })}</p>
                      <span className="rounded border border-border bg-muted px-2 py-1 text-xs font-semibold">{previewInvoice.status.toUpperCase()}</span>
                    </div>
                  </div>
                  <div className="space-y-1 break-words">
                    <p className="text-xs text-muted-foreground">Bill to</p>
                    <p className="font-semibold">{previewInvoice.customer_name}</p>
                    {previewInvoice.customer_phone && <p className="text-sm text-muted-foreground">{previewInvoice.customer_phone}</p>}
                  </div>
                  <div>
                    <div className="grid grid-cols-[minmax(0,1fr)_auto] gap-4 border-b border-border pb-2 text-xs text-muted-foreground">
                      <span>Item / Service</span><span>Amount</span>
                    </div>
                    {previewInvoice.items.map((item, index) => (
                      <div key={index} className="grid grid-cols-[minmax(0,1fr)_auto] gap-4 border-b border-border py-3 text-sm">
                        <span className="break-words">{item.name}</span><span className="text-right tabular-nums">{formatCurrency(item.amount)}</span>
                      </div>
                    ))}
                    <div className="flex flex-wrap justify-between gap-2 pt-4 font-bold">
                      <span>Total</span><span className="tabular-nums">{formatCurrency(previewInvoice.total_amount)}</span>
                    </div>
                  </div>
                  {previewInvoice.status === "unpaid" && profile?.dva_account_number && (
                    <div className="border-t border-border pt-4 space-y-1 text-sm break-words">
                      <p className="font-semibold">Pay to</p>
                      <p>{profile.dva_bank_name}</p>
                      <p className="font-mono">{profile.dva_account_number}</p>
                      <p className="text-muted-foreground">{profile.dva_account_name || profile.full_name}</p>
                    </div>
                  )}
                </div>
                <DialogFooter>
                  <Button variant="outline" onClick={() => shareInvoice(previewInvoice)}>
                    <Share2 className="h-4 w-4 mr-2" /> Send on WhatsApp
                  </Button>
                </DialogFooter>
              </>
            )}
          </DialogContent>
        </Dialog>
      </div>
    </PageTransition>
  );
};

export default BusinessTools;