import { useRef } from "react";
import { Copy, Printer, Zap } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogDescription } from "@/components/ui/dialog";
import { useToast } from "@/hooks/use-toast";
import { parseRechargeVouchers, paginateRechargeVouchers, VOUCHERS_PER_A4 } from "@/lib/rechargeVouchers";
import type { ServiceOrder } from "@/components/ServiceOrderList";
import mtnLogo from "@/assets/networks/mtn-logo.png";
import gloLogo from "@/assets/networks/glo-logo.png";
import airtelLogo from "@/assets/networks/airtel-logo.png";
import mobileLogo from "@/assets/networks/9mobile-logo.png";

const networks: Record<string, { name: string; logo: string; theme: string }> = {
  mtn: { name: "MTN", logo: mtnLogo, theme: "voucher-mtn" },
  glo: { name: "Glo", logo: gloLogo, theme: "voucher-glo" },
  airtel: { name: "Airtel", logo: airtelLogo, theme: "voucher-airtel" },
  "9mobile": { name: "9mobile", logo: mobileLogo, theme: "voucher-mobile" },
};

interface Props { order: ServiceOrder | undefined; onClose: () => void }

export default function RechargePinPreview({ order, onClose }: Props) {
  const sheet = useRef<HTMLDivElement>(null);
  const { toast } = useToast();
  const network = networks[String(order?.details.Network || "").toLowerCase()];
  const vouchers = parseRechargeVouchers(order?.delivery_output || "");
  const pages = paginateRechargeVouchers(vouchers);

  const copyPin = async (pin: string) => {
    try {
      await navigator.clipboard.writeText(pin);
      toast({ title: "PIN copied!" });
    } catch {
      toast({ title: "Couldn't copy PIN", description: "Select the PIN to copy it manually.", variant: "destructive" });
    }
  };

  const print = () => {
    if (!sheet.current) return;
    const popup = window.open("", "_blank", "width=850,height=700");
    if (!popup) {
      toast({ title: "Print window blocked", description: "Allow pop-ups to print your PINs.", variant: "destructive" });
      return;
    }
    popup.document.title = "HARMIC RECHARGE — Recharge PINs";
    document.querySelectorAll('style, link[rel="stylesheet"]').forEach((style) => {
      popup.document.head.appendChild(style.cloneNode(true));
    });
    const content = sheet.current.cloneNode(true) as HTMLDivElement;
    content.querySelectorAll("button").forEach((button) => button.remove());
    popup.document.body.className = "voucher-print-page";
    popup.document.body.appendChild(content);
    const images = Array.from(popup.document.images);
    Promise.all(images.map((image) => image.decode().catch(() => undefined)))
      .then(() => popup.document.fonts.ready)
      .then(() => { if (!popup.closed) { popup.focus(); popup.print(); } });
  };

  return (
    <Dialog open={Boolean(order)} onOpenChange={(open) => { if (!open) onClose(); }}>
      <DialogContent className="max-w-2xl w-[calc(100%-2rem)] max-h-[85dvh] overflow-y-auto p-4 sm:p-6">
        <DialogHeader className="pr-7">
          <DialogTitle className="tracking-normal">Recharge PIN preview</DialogTitle>
          <DialogDescription>{order?.title} · {pages.length} A4 {pages.length === 1 ? "sheet" : "sheets"}</DialogDescription>
        </DialogHeader>
        <div ref={sheet} className="voucher-sheet space-y-3">
          {pages.map((page, pageIndex) => (
          <div key={pageIndex} className="voucher-a4-sheet grid grid-cols-1 sm:grid-cols-2 gap-3">
          {page.map((voucher, index) => (
            <article key={index} className={`recharge-voucher ${network?.theme || "voucher-default"}`}>
              <header className="voucher-band">
                {network && <img src={network.logo} alt={network.name} className="voucher-logo" />}
                <div className="min-w-0 flex-1">
                  <p className="voucher-network font-bold text-sm">{network?.name || String(order?.details.Network || "Recharge")}</p>
                  <p className="voucher-subtitle text-xs">Recharge voucher</p>
                </div>
                <strong className="voucher-value text-lg shrink-0">{order?.details.Value}</strong>
              </header>
              <div className="voucher-body space-y-3">
                <p className="voucher-business text-sm font-semibold break-words" title={String(order?.details.Business || "HARMIC RECHARGE")}>{order?.details.Business || "HARMIC RECHARGE"}</p>
                <div className="voucher-pin-block">
                  <p className="voucher-pin-label text-xs font-semibold"><Zap className="inline h-3 w-3 mr-1" aria-hidden="true" />Recharge PIN</p>
                  <p className="voucher-pin font-mono text-lg font-bold break-all select-all">{voucher.pin}</p>
                </div>
                {voucher.serial && <p className="voucher-serial text-xs break-all">Serial: <span className="font-mono select-all">{voucher.serial}</span></p>}
                <p className="voucher-dial text-xs">Dial <strong className="font-mono break-all">*311*{voucher.pin.replace(/[\s-]/g, "")}#</strong></p>
                <footer className="voucher-footer">
                  <span className="text-[10px] font-semibold">HARMIC RECHARGE</span>
                  <span className="voucher-number text-[10px]">{String(pageIndex * VOUCHERS_PER_A4 + index + 1).padStart(2, "0")} / {vouchers.length}</span>
                  <Button variant="ghost" size="icon" className="h-7 w-7" aria-label={`Copy PIN ${pageIndex * VOUCHERS_PER_A4 + index + 1}`} title="Copy PIN" onClick={() => copyPin(voucher.pin)}>
                    <Copy className="h-3.5 w-3.5" />
                  </Button>
                </footer>
              </div>
            </article>
          ))}
          </div>
          ))}
        </div>
        <Button onClick={print} disabled={!vouchers.length}><Printer className="h-4 w-4 mr-2" />Print A4 sheets</Button>
      </DialogContent>
    </Dialog>
  );
}