import { describe, expect, it } from "vitest";
import { parseBankText } from "./parser";
import { bankLayouts } from "./bank-layouts";
describe("conservative bank layout profiles", () => {
  it.each([
    [
      "MB Bank",
      "Số tiền chuyển khoản",
      "Người thụ hưởng",
      "Mã giao dịch",
      "mb-labels-v1",
    ],
    ["Vietcombank", "Số tiền", "Người nhận", "Số tham chiếu", "vcb-labels-v1"],
    ["Techcombank", "Amount", "Chuyển đến", "Reference", "tcb-labels-v1"],
    [
      "BIDV",
      "Số tiền thanh toán",
      "Tên người nhận",
      "Mã tham chiếu",
      "bidv-labels-v1",
    ],
    ["ACB", "Số tiền", "Recipient", "Số giao dịch", "acb-labels-v1"],
    ["MoMo", "Tổng tiền", "Đến", "Mã giao dịch", "momo-labels-v1"],
  ])(
    "extracts synthetic labelled %s layouts with next-line values",
    (bank, amount, recipient, reference, id) => {
      const result = parseBankText(
        `${bank}\nGiao dịch thành công\n${amount}\n125.000 VND\nSố dư: +9.000.000 VND\n${recipient}: NGUYEN DEMO 123456789012\n${reference}: DEMO12345\nThời gian\n01/12/2026 00:15:03\nNội dung: Synthetic lunch`,
      );
      expect(result).toMatchObject({
        amountMinor: 125000,
        occurredAt: "2026-12-01T00:15:03+07:00",
        reference: "DEMO12345",
        parserId: id,
        recipient: "NGUYEN DEMO ••••",
        title: "Synthetic lunch",
        type: "expense",
      });
      expect(result.warnings).toEqual([]);
      expect(result.recipient).not.toContain("123456789012");
    },
  );
  it("handles unaccented labels, zero decimal currency and time-before-date", () => {
    expect(
      parseBankText(
        "Techcombank\nSuccessful\nAmount: 125,000.00 VND\nThoi gian thuc hien: 23:59 30-11-2026",
      ),
    ).toMatchObject({
      amountMinor: 125000,
      occurredAt: "2026-11-30T23:59:00+07:00",
    });
  });
  it("refuses conflicting amount fields and nonzero decimal VND", () => {
    const conflict = parseBankText(
      "MB Bank\nSố tiền: 100.000 VND\nAmount: 200.000 VND",
    );
    expect(conflict.amountMinor).toBeUndefined();
    expect(conflict.warnings.join(" ")).toContain("conflict");
    expect(
      parseBankText("MB Bank\nSố tiền: 100,000.50 VND").amountMinor,
    ).toBeUndefined();
  });
  it("never treats balance/fee or a status-bar clock as the transaction", () => {
    const result = parseBankText(
      "09:41\nVietcombank\nSố dư: 900.000 VND\nPhí: 5.000 VND\nGiao dịch thành công",
    );
    expect(result.amountMinor).toBeUndefined();
    expect(result.occurredAt).toBeUndefined();
    expect(parseBankText("ACB\nPhí: 5.000 VND").amountMinor).toBeUndefined();
    expect(
      parseBankText("BIDV\nSố tiền: 10.000 VND\nThời gian: 31/02/2026 10:00")
        .occurredAt,
    ).toBeUndefined();
  });
  it("warns for failed/unknown layouts and rejects sensitive or oversized input", () => {
    expect(
      parseBankText("Unknown bank\nAmount: 10,000 VND\nFailed").warnings.join(
        " ",
      ),
    ).toContain("failed");
    for (const value of [
      "OTP: 123456",
      "Mã xác thực: 123456",
      "password: synthetic",
      "a".repeat(128001),
    ])
      expect(() => parseBankText(value)).toThrow();
    expect(new Set(bankLayouts.map((p) => p.id)).size).toBe(bankLayouts.length);
  });
  it("keeps direction tied to transaction text instead of positive available balance", () => {
    expect(
      parseBankText("MB Bank\nSố tiền: -125.000 VND\nSố dư: +800.000 VND").type,
    ).toBe("expense");
    expect(parseBankText("ACB\nGhi có\nSố tiền: +125.000 VND").type).toBe(
      "income",
    );
  });
});
