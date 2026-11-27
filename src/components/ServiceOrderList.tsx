import { useState } from "react";
import { CheckCircle2, XCircle, Copy, Printer, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { useIsAdmin } from "@/hooks/useIsAdmin";
import { useToast } from "@/hooks/use-toast";
import { useLanguage } from "@/contexts/LanguageContext";
import { supabase } from "@/integrations/supabase/client";

export interface ServiceOrder {
  id: string;
  category: string;
  title: string;
  amount: number;
  details: Record<string, string | number | undefined>;
  delivery_output: string | null;
  status: string;
  created_at: string;
}

interface Props {
  orders: ServiceOrder[];
  deliveryPlaceholder: string;
  printable?: boolean;
  onRefresh: () => void;
}

const ServiceOrderList = ({ orders, deliveryPlaceholder, printable, onRefresh }: Props) => {
  const { isAdmin } = useIsAdmin();
  const { toast } = useToast();
  const { formatCurrency } = useLanguage();
  const [outputs, setOutputs] = useState<Record<string, string>>({});
  const [busyId, setBusyId] = useState<string | null>(null);

  const handleProcess = async (id: string, decision: "completed" | "refunded") => {
    setBusyId(id);
    try {
      const { data, error } = await supabase.functions.invoke("harmic-tools", {
        body: {
          action: "process_service_order",
          order_id: id,
          decision,
          delivery_output: outputs[id]?.trim() || null,
        },
      });
      if (error || data?.error) throw new Error(data?.error || error?.message);
      toast({ title: decision === "completed" ? "Order completed & delivered!" : "Order refunded to wallet" });
      onRefresh();
    } catch (err) {
      toast({ title: "Action failed", description: err instanceof Error ? err.message : "Try again", variant: "destructive" });
    } finally {
      setBusyId(null);
    }
  };

  const copyText = async (text: string) => {
    await navigator.clipboard.writeText(text);
    toast({ title: "Copied to clipboard!" });
  };

  const printVoucher = (order: ServiceOrder) => {
    const w = window.open("", "_blank", "width=420,height=600");
    if (!w) return;
    w.document.write(`<pre style="font-family:monospace;padding:16px;font-size:14px">HARMIC RECHARGE\n${order.title}\nAmount: ${formatCurrency(order.amount)}\nDate: ${new Date(order.created_at).toLocaleString()}\n\n${order.delivery_output || ""}</pre>`);
    w.document.close();
    w.print();
  };

  return (
    <Card>
      <CardHeader className="pb-2">
        <CardTitle className="text-sm flex items-center gap-2">
          {isAdmin && <ShieldCheck className="h-4 w-4 text-primary" />}
          {isAdmin ? "Orders (Admin Fulfillment Desk)" : "Your Orders"}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-2.5">
        {orders.length === 0 ? (
          <p className="text-sm text-muted-foreground text-center py-4">No orders yet.</p>
        ) : (
          orders.map((o) => (
            <div key={o.id} className="p-3 rounded-lg border border-border/50 space-y-2">
              <div className="flex items-start justify-between gap-2 text-sm">
                <div>
                  <p className="font-semibold">{o.title}</p>
                  <p className="text-xs text-muted-foreground">
                    {formatCurrency(o.amount)} • {new Date(o.created_at).toLocaleDateString()}
                  </p>
                </div>
                <span className={`text-xs font-semibold uppercase ${o.status === "completed" ? "text-emerald-500" : o.status === "refunded" ? "text-destructive" : "text-amber-500"}`}>
                  {o.status}
                </span>
              </div>
              {Object.keys(o.details || {}).length > 0 && (
                <p className="text-xs text-muted-foreground">
                  {Object.entries(o.details).filter(([, v]) => v).map(([k, v]) => `${k}: ${v}`).join(" • ")}
                </p>
              )}
              {o.delivery_output && (
                <div className="rounded-md bg-muted/60 p-2 text-xs font-mono whitespace-pre-wrap flex items-start justify-between gap-2">
                  <span className="break-all">{o.delivery_output}</span>
                  <div className="flex gap-1 shrink-0">
                    <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => copyText(o.delivery_output!)}>
                      <Copy className="h-3.5 w-3.5" />
                    </Button>
                    {printable && (
                      <Button size="icon" variant="ghost" className="h-7 w-7" onClick={() => printVoucher(o)}>
                        <Printer className="h-3.5 w-3.5" />
                      </Button>
                    )}
                  </div>
                </div>
              )}
              {isAdmin && o.status === "pending" && (
                <div className="space-y-2 pt-1">
                  <Input
                    placeholder={deliveryPlaceholder}
                    value={outputs[o.id] ?? ""}
                    onChange={(e) => setOutputs((p) => ({ ...p, [o.id]: e.target.value }))}
                  />
                  <div className="flex gap-2">
                    <Button size="sm" disabled={busyId === o.id} onClick={() => handleProcess(o.id, "completed")}>
                      <CheckCircle2 className="h-3.5 w-3.5 mr-1" /> Complete & Deliver
                    </Button>
                    <Button size="sm" variant="destructive" disabled={busyId === o.id} onClick={() => handleProcess(o.id, "refunded")}>
                      <XCircle className="h-3.5 w-3.5 mr-1" /> Refund Wallet
                    </Button>
                  </div>
                </div>
              )}
            </div>
          ))
        )}
      </CardContent>
    </Card>
  );
};

export default ServiceOrderList;