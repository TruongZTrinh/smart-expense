import { describe, expect, it } from "vitest";
import { parseBankText } from "./parser";
import { parseDocument, classifyDocument } from "./documents";
// Synthetic values only; this models the reported layout, not the owner's receipt.
const card = (amount = "246,810 VND", date = "16:25 - 05/12/2026") =>
  `20:37\nMB\nChuy\u1ec3n ti\u1ec1n th\u00e0nh c\u00f4ng\n${amount}\n${date}\nSYNTHETIC SUPERMARKET\nVietinbank (CTG)\n123456789012\nGiao d\u1ecbch \u0111\u01b0\u1ee3c x\u00e1c nh\u1eadn b\u1edfi MB`;
describe("MB unlabelled success card", () => {
  it.each(["246,810 VND", "246.810 VND", "246, 810 VND", "246,810\nVND"])(
    "extracts %s next to the success heading",
    (amount) => {
      expect(parseDocument(card(amount))).toMatchObject({
        amountMinor: 246810,
        provider: "MB Bank",
        type: "expense",
        occurredAt: "2026-12-05T16:25:00+07:00",
        document: { kind: "bank" },
      });
    },
  );
  it("keeps a transfer to a supermarket in the bank parser", () => {
    expect(
      classifyDocument(
        card().replace("SYNTHETIC SUPERMARKET", "BACH HOA XANH SYNTHETIC"),
      ),
    ).toBe("bank");
  });
  it("does not let fee/balance elsewhere suppress the explicit card amount", () => {
    expect(
      parseBankText(card() + "\nPhi: 0 VND\nSo du: 900,000 VND").amountMinor,
    ).toBe(246810);
  });
  it("rejects conflicting card and labelled amounts", () => {
    expect(
      parseBankText(card() + "\nSo tien: 999,000 VND").amountMinor,
    ).toBeUndefined();
    expect(
      parseBankText(card() + "\nChuyen tien thanh cong\n888,000 VND")
        .amountMinor,
    ).toBeUndefined();
  });
  it.each([
    "123456789012",
    "Phi: 5,000 VND",
    "So du: 900,000 VND",
    "246,81 VND",
    "246,810 USD",
  ])("never guesses a card total from %s", (amount) => {
    expect(parseDocument(card(amount)).amountMinor).toBeUndefined();
  });
  it("requires a complete valid date next to the card amount", () => {
    expect(parseBankText(card(undefined, "20:37")).occurredAt).toBeUndefined();
    expect(
      parseBankText(card(undefined, "16:25 - 31/02/2026")).occurredAt,
    ).toBeUndefined();
  });
});
