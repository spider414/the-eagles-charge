import { describe, expect, it } from "vitest";
import { parseRechargeVouchers, paginateRechargeVouchers } from "@/lib/rechargeVouchers";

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

describe("A4 voucher pagination", () => {
  it("packs 30 vouchers on each full sheet without losing or duplicating PINs", () => {
    const vouchers = Array.from({ length: 61 }, (_, index) => ({ pin: String(100000000000 + index) }));
    const pages = paginateRechargeVouchers(vouchers);
    expect(pages.map((page) => page.length)).toEqual([30, 30, 1]);
    expect(pages.flat()).toEqual(vouchers);
  });
  it("does not add an empty page for an exact full sheet", () => {
    expect(paginateRechargeVouchers(Array.from({ length: 30 }, () => ({ pin: "123456789012" })))).toHaveLength(1);
    expect(paginateRechargeVouchers([])).toEqual([]);
  });
});