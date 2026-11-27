import { describe, expect, it } from "vitest";
import { parseRechargeVouchers } from "@/lib/rechargeVouchers";

describe("recharge voucher fulfillment parsing", () => {
  it("preserves a bare PIN without inventing a serial", () => {
    expect(parseRechargeVouchers("112334343434")).toEqual([{ pin: "112334343434" }]);
  });
  it("separates serial and PIN provider pairs for each voucher", () => {
    expect(parseRechargeVouchers("S001<=>123456789012\r\nS002<=>987654321098")).toEqual([
      { serial: "S001", pin: "123456789012" }, { serial: "S002", pin: "987654321098" },
    ]);
  });
  it("reads labeled fulfillment without including labels in the PIN", () => {
    expect(parseRechargeVouchers("Serial: ABC123 • PIN: 1234 5678 9012")).toEqual([
      { serial: "ABC123", pin: "1234 5678 9012" },
    ]);
  });
  it("does not generate vouchers for empty fulfillment", () => {
    expect(parseRechargeVouchers(" \n ")).toEqual([]);
  });
});