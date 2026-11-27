export interface RechargeVoucher { pin: string; serial?: string }

// Fulfillment may contain bare PINs, labeled pairs, or provider-delimited pairs.
export function parseRechargeVouchers(output: string): RechargeVoucher[] {
  return output.split(/\r?\n/).map((line) => line.trim()).filter(Boolean).map((line) => {
    const labeledPin = line.match(/\bpin\s*[:=]\s*([\d\s-]+)/i);
    const labeledSerial = line.match(/\bserial(?:\s*(?:no\.?|number))?\s*[:=]\s*([\w-]+)/i);
    if (labeledPin) return { pin: labeledPin[1].trim(), serial: labeledSerial?.[1] };
    const pair = line.split(/<=>|\s*\|\s*|\s*•\s*/);
    if (pair.length === 2) return { serial: pair[0].trim(), pin: pair[1].trim() };
    return { pin: line };
  });
}