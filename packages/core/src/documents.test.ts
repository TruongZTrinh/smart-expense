import { describe, it, expect } from "vitest";
import {
  parseDocument,
  classifyDocument,
  decodeItems,
  encodeItems,
  LedgerSchema,
  emptyLedger,
  duplicate,
  seal,
  unseal,
  type Transaction,
} from "./index";
const receipt =
  "Restaurant Receipt\nMerchant: Synthetic Cafe\nDate: 03/12/2026 10:30\nCoffee 2 x 25,000 = 50,000\nCake | 1 | 30000 | 30000\nSubtotal: 80,000 VND\nVAT: 8,000 VND\nDiscount: 5,000 VND\nTotal: 83,000 VND\nCash: 100,000 VND\nChange: 17,000 VND\nInvoice no: SYNTH030";
function transaction(text = receipt): Transaction {
  const d = parseDocument(text);
  return {
    id: "synthetic",
    title: d.title,
    type: d.type,
    amountMinor: d.amountMinor!,
    occurredAt: d.occurredAt!,
    currency: "VND",
    accountId: "cash",
    source: "receipt",
    status: "confirmed",
    createdAt: "2026-12-03T00:00:00Z",
    updatedAt: "2026-12-03T00:00:00Z",
    version: 1,
    document: d.document,
    reference: d.reference,
  };
}
describe("local multi-document parser", () => {
  it.each([
    ["MB Bank\nTransaction successful", "bank"],
    ["WinMart Supermarket", "supermarket"],
    ["EVN electricity bill", "utility"],
    ["Shopee order total", "ecommerce"],
    ["Electronic invoice VAT", "invoice"],
    ["Restaurant Receipt", "receipt"],
    ["unfamiliar document", "unknown"],
  ])("classifies %s", (text, kind) =>
    expect(classifyDocument(text)).toBe(kind),
  );
  it("uses payable total, not cash/change/balance or summed items", () => {
    const d = parseDocument(receipt);
    expect(d.amountMinor).toBe(83000);
    expect(d.document?.items).toHaveLength(2);
    expect(d.document?.taxMinor).toBe(8000);
    expect(d.occurredAt).toBe("2026-12-03T10:30:00+07:00");
    expect(d.document?.merchant).toBe("Synthetic Cafe");
    expect(d.warnings).toHaveLength(1);
  });
  it("reads thermal total labels without punctuation", () =>
    expect(
      parseDocument("Restaurant Receipt\nTong tien 83,000 VND").amountMinor,
    ).toBe(83000));
  it("warns that an invoice does not prove payment", () =>
    expect(
      parseDocument("Electronic invoice\nTotal: 10000").warnings.join(),
    ).toContain("proof of payment"));
  it("does not guess conflicting totals or add invalid row numbers", () => {
    const d = parseDocument(
      receipt + "\nTotal: 84,000 VND\nCard 123456789012 | not | numbers | 42",
    );
    expect(d.amountMinor).toBeUndefined();
    expect(d.document?.items).toHaveLength(2);
    expect(d.warnings.join()).toContain("Conflicting");
  });
  it("requires a labeled total for unknown formats", () =>
    expect(
      parseDocument("Unfamiliar\nBalance 999,000\nTax code: 1234567890")
        .amountMinor,
    ).toBeUndefined());
  it("keeps foreign currency out of VND amount", () =>
    expect(
      parseDocument("Receipt\nTotal: 100 USD").amountMinor,
    ).toBeUndefined());
  it("rejects auth data and excessive processing input", () => {
    expect(() => parseDocument("OTP: 123456\nTotal: 50000")).toThrow(
      /Authentication/,
    );
    expect(() => parseDocument("x".repeat(128001))).toThrow(/128,000/);
    expect(() => parseDocument(" ")).toThrow();
  });
  it("does not normalize impossible calendar dates", () =>
    expect(
      parseDocument("Receipt\nDate: 31/02/2026\nTotal: 10000").occurredAt,
    ).toBeUndefined());
  it("reports item/subtotal/payable discrepancies", () => {
    const d = parseDocument(
      receipt
        .replace("25,000 = 50,000", "20,000 = 50,000")
        .replace("80,000 VND", "90,000 VND"),
    );
    expect(d.warnings.join()).toContain("quantity");
    expect(d.warnings.join()).toContain("reconcile");
  });
  it("roundtrips reviewed items and rejects unsafe input", () => {
    const items = parseDocument(receipt).document!.items;
    expect(decodeItems(encodeItems(items))).toEqual(items);
    expect(() => decodeItems("coffee | 0 | 10 | 10")).toThrow();
    expect(() => decodeItems("coffee | 1 | 10 | -10")).toThrow();
    expect(() => decodeItems("coffee | 1 | 10")).toThrow();
  });
  it("keeps bank parser profiles in the same pipeline", () => {
    const d = parseDocument(
      "Techcombank\nTransaction successful\nAmount: 125,000 VND\nTransaction date: 03/12/2026 10:30\nReference: SYNTH030",
    );
    expect(d.amountMinor).toBe(125000);
    expect(d.document?.kind).toBe("bank");
  });
  it("detects repeated text and same merchant/day/amount across different documents", () => {
    const t = transaction();
    expect(
      duplicate(
        { ...t, reference: undefined, occurredAt: "2026-12-04T00:00:00Z" },
        [t],
      )?.id,
    ).toBe(t.id);
    const changed = transaction(
      receipt
        .replace("Restaurant Receipt", "Electronic invoice")
        .replace("Invoice no: SYNTH030", "Invoice no: OTHER030")
        .replace("10:30", "19:45"),
    );
    expect(duplicate(changed, [t])?.id).toBe(t.id);
    expect(duplicate({ ...changed, amountMinor: 100000 }, [t])).toBeUndefined();
  });
  it("accepts old V1 ledgers and encrypts only confirmed metadata/items", async () => {
    const ledger = emptyLedger();
    expect(LedgerSchema.parse(ledger).schemaVersion).toBe(1);
    const t = transaction();
    t.accountId = ledger.accounts[0].id;
    ledger.transactions = [t];
    const validated = LedgerSchema.parse(ledger);
    expect(JSON.stringify(validated)).not.toContain("Cash: 100,000");
    const envelope = await seal(
      validated,
      "synthetic document passphrase",
      (n) => crypto.getRandomValues(new Uint8Array(n)),
    );
    expect(
      LedgerSchema.parse(
        await unseal(envelope, "synthetic document passphrase"),
      ),
    ).toEqual(validated);
  });
});
