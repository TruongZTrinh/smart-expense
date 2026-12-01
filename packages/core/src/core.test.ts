import { describe, it, expect } from "vitest";
import {
  csvFields,
  csvRows,
  importRows,
  monthOf,
  demoLedger,
  emptyLedger,
  totals,
  balance,
  duplicate,
  upsert,
  LedgerSchema,
  processRecurring,
  parseAmount,
  parseText,
  parseBankText,
  seal,
  unseal,
} from "./index";
const random = (n: number) => crypto.getRandomValues(new Uint8Array(n));
describe("integer finance and ledgers", () => {
  it("groups late-night UTC stamps into Vietnam reporting months", () => {
    expect(monthOf("2026-10-31T18:00:00Z")).toBe("2026-11");
  });
  it("moves a transfer between balances without inflating cash flow", () => {
    const l = demoLedger(new Date("2026-11-30T00:00:00Z"));
    const before = totals(l.transactions),
      a = l.accounts[0],
      b = l.accounts[1],
      now = new Date().toISOString();
    const next = upsert(l, {
      id: "transfer",
      title: "Move money",
      type: "transfer",
      amountMinor: 125000,
      currency: "VND",
      accountId: a.id,
      destinationAccountId: b.id,
      occurredAt: now,
      source: "manual",
      status: "confirmed",
      createdAt: now,
      updatedAt: now,
      version: 1,
    });
    expect(totals(next.transactions)).toEqual(before);
    expect(balance(a, next.transactions)).toBe(
      balance(a, l.transactions) - 125000,
    );
    expect(balance(b, next.transactions)).toBe(
      balance(b, l.transactions) + 125000,
    );
  });
  it("ignores pending and deleted transactions", () => {
    const l = demoLedger();
    expect(
      totals(l.transactions.map((t) => ({ ...t, status: "pending" }))),
    ).toEqual({ income: 0, expense: 0 });
    expect(
      totals(l.transactions.map((t) => ({ ...t, deletedAt: "now" }))),
    ).toEqual({ income: 0, expense: 0 });
  });
  it("rejects fractional money, missing accounts and duplicate IDs on restore", () => {
    const l = demoLedger();
    expect(() =>
      upsert(l, { ...l.transactions[0], amountMinor: 1.5 }),
    ).toThrow();
    expect(() =>
      upsert(l, { ...l.transactions[0], accountId: "missing" }),
    ).toThrow();
    expect(() =>
      LedgerSchema.parse({
        ...l,
        transactions: [l.transactions[0], l.transactions[0]],
      }),
    ).toThrow();
  });
  it("detects same references across screenshot and notification sources", () => {
    const l = demoLedger(),
      t = { ...l.transactions[0], provider: "MB Bank", reference: "FT1234567" };
    expect(
      duplicate({ ...t, occurredAt: "2025-01-01T00:00:00Z" }, [t])?.id,
    ).toBe(t.id);
    expect(
      duplicate(
        { ...t, reference: undefined, amountMinor: t.amountMinor + 1 },
        [t],
      ),
    ).toBeUndefined();
  });
  it("creates due recurring drafts once and respects month boundaries", () => {
    const l = emptyLedger();
    l.recurring = [
      {
        id: "r",
        title: "Rent",
        amountMinor: 1000000,
        type: "expense",
        accountId: "cash",
        categoryId: "bills",
        frequency: "monthly",
        nextDate: "2026-01-31",
        active: true,
      },
    ];
    let n = 0;
    const next = processRecurring(l, "2026-02-28", () => `id-${n++}`);
    expect(next.transactions).toHaveLength(2);
    expect(next.recurring[0].nextDate).toBe("2026-03-31");
    expect(next.transactions.every((t) => t.status === "pending")).toBe(true);
    expect(
      processRecurring(next, "2026-02-28", () => `id-${n++}`).transactions,
    ).toHaveLength(2);
  });
});
describe("capture certainty and privacy", () => {
  it("recognizes integer VND and shorthand", () => {
    expect(parseAmount("1.250.000")).toBe(1250000);
    expect(parseAmount("35k")).toBe(35000);
    expect(parseAmount("1,5tr")).toBe(1500000);
    expect(parseAmount("1.25")).toBeUndefined();
  });
  it("creates three Vietnamese drafts without an API", () => {
    const d = parseText("Ăn sáng 35k, cà phê 25k, đổ xăng 50k");
    expect(d.map((x) => x.amountMinor)).toEqual([35000, 25000, 50000]);
  });
  it("extracts labeled MB fields and ignores the status bar and balance", () => {
    const d = parseBankText(
      "09:41\nMB Bank\nGiao dịch thành công\nSố tiền: 125,000 VND\nSố dư: 8,950,000 VND\nThời gian: 30/11/2026 09:30:45\nMã giao dịch: FT123456789\nNội dung: Coffee",
    );
    expect(d.amountMinor).toBe(125000);
    expect(d.occurredAt).toBe("2026-11-30T09:30:45+07:00");
    expect(d.reference).toBe("FT123456789");
    expect(d.warnings).toEqual([]);
  });
  it("does not guess an amount from a balance or invent a timestamp", () => {
    const d = parseBankText(
      "09:41\nMB Bank\nGiao dịch thành công\nSố dư: 9,000,000 VND",
    );
    expect(d.amountMinor).toBeUndefined();
    expect(d.occurredAt).toBeUndefined();
    expect(d.warnings.length).toBeGreaterThan(0);
  });
  it("rejects OTP content and impossible dates", () => {
    expect(() => parseBankText("MB Bank OTP 123456")).toThrow();
    expect(() => parseText('OTP123456 payment 50k')).toThrow();
    expect(() => parseText("Mã xác thực 123456")).toThrow();
    expect(
      parseBankText("MB Bank\nSố tiền: 10,000 VND\nThời gian: 31/02/2026 10:15")
        .occurredAt,
    ).toBeUndefined();
  });
});
describe("portable authenticated backups", () => {
  it("imports named CSV rows atomically and rejects unknown relationships", () => {
    const l = demoLedger();
    const row = Object.fromEntries(
      csvFields.map((f, i) => [f, String(csvRows(l)[0][i])]),
    );
    let n = 0;
    expect(importRows([row], l, () => `csv-${n++}`).count).toBe(0);
    const changed = { ...row, amountMinor: "91000" };
    const imported = importRows([changed], l, () => `csv-${n++}`);
    expect(imported.count).toBe(1);
    expect(() =>
      importRows(
        [changed, { ...row, account: "Missing" }],
        l,
        () => `csv-${n++}`,
      ),
    ).toThrow();
    expect(l.transactions).toHaveLength(demoLedger().transactions.length);
  });
  it("roundtrips an encrypted vault and rejects wrong passwords and tampering", async () => {
    const l = demoLedger();
    const backup = await seal(l, "correct horse battery", random);
    expect(JSON.stringify(backup)).not.toContain("Highlands");
    expect(
      LedgerSchema.parse(await unseal(backup, "correct horse battery")),
    ).toEqual(l);
    await expect(unseal(backup, "wrong password here")).rejects.toThrow();
    backup.ciphertext[5] ^= 1;
    await expect(unseal(backup, "correct horse battery")).rejects.toThrow();
  });
});
