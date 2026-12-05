import type { DocumentDetails } from "./documents";
import { bankLayouts, genericBankLayout } from "./bank-layouts";
export { bankLayouts } from "./bank-layouts";
export interface CaptureDraft {
  document?: DocumentDetails;
  title: string;
  amountMinor?: number;
  type: "income" | "expense" | "transfer";
  occurredAt?: string;
  provider?: string;
  reference?: string;
  recipient?: string;
  parserId?: string;
  warnings: string[];
  source?: "text" | "screenshot" | "notification" | "receipt";
}
function plain(s: string) {
  return s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/[đĐ]/g, "d")
    .toLowerCase();
}
export function parseAmount(raw: string): number | undefined {
  const text = raw.trim().toLowerCase().replace(/\s/g, "");
  const m = text.match(/^([\d.,]+)(k|tr|m|vnd|d|đ|₫)?$/);
  if (!m) return;
  let n: number;
  if (["k", "tr", "m"].includes(m[2]))
    n = Number(m[1].replace(",", ".")) * (m[2] === "k" ? 1000 : 1000000);
  else if (/^\d{1,3}([.,]\d{3})+$/.test(m[1]))
    n = Number(m[1].replace(/[.,]/g, ""));
  else if (/^\d+$/.test(m[1])) n = Number(m[1]);
  else return;
  return Number.isSafeInteger(n) && n > 0 ? n : undefined;
}
export function parseText(text: string, now = new Date()): CaptureDraft[] {
  if (
    /\b(?:otp|pin|password)(?:\b|(?=\d))|mat khau|xac thuc|verification\s*code/i.test(
      plain(text),
    )
  )
    throw Error("Sensitive authentication content is not supported");
  return text
    .split(/,(?!\d)|[;\n]+/)
    .filter((x) => x.trim())
    .map((line) => {
      const match =
        line.match(/(\d+(?:[.,]\d+)*\s*(?:tr|k|m|vnd|đ|₫))/i) ??
        line.match(/(\d[\d.,]*)(?=\s*$)/);
      const amountMinor = match ? parseAmount(match[1]) : undefined;
      const title =
        line.replace(match?.[0] ?? "", "").trim() || "Captured transaction";
      return {
        title,
        amountMinor,
        type: /salary|luong|income|thu nhap/i.test(plain(title))
          ? "income"
          : "expense",
        occurredAt: now.toISOString(),
        warnings: amountMinor ? [] : ["Enter the amount before saving"],
      };
    });
}

export function parseBankText(text: string): CaptureDraft {
  if (text.length > 128000)
    throw Error("Capture text exceeds the local processing limit");
  const normalized = plain(text);
  if (
    /\b(?:otp|pin|password)(?:\b|(?=\d))|mat khau|xac thuc|verification\s*code/.test(
      normalized,
    )
  )
    throw Error("Authentication messages are discarded");
  const layout =
    bankLayouts.find((p) => p.detect.test(normalized)) ?? genericBankLayout;
  const lines = text
    .normalize("NFKC")
    .replace(/\r/g, "")
    .split("\n")
    .map((v) => v.trim())
    .filter(Boolean);
  function fields(labels: readonly string[], multiline = false): string[] {
    const values: string[] = [];
    for (let i = 0; i < lines.length; i++) {
      const match = plain(lines[i]).match(/^([^:]+):\s*(.*)$/);
      const label = match ? match[1].trim() : plain(lines[i]);
      if (!labels.includes(label)) continue;
      const value = match
        ? lines[i].slice(lines[i].indexOf(":") + 1).trim()
        : "";
      values.push(
        value ||
          [lines[i + 1] ?? "", ...(multiline ? [lines[i + 2] ?? ""] : [])].join(
            " ",
          ),
      );
    }
    return values;
  }
  const warnings: string[] = [];
  if (!layout.provider) warnings.push("Provider not recognized");
  if (!/thanh cong|successful|success|hoan tat/.test(normalized))
    warnings.push("Successful transaction could not be verified");
  if (/that bai|failed|huy giao dich/.test(normalized))
    warnings.push(
      "This transaction may have failed. Do not save without checking.",
    );
  // MB success cards place an unlabelled amount directly below the heading.
  // Keep this local to the card; never select an arbitrary account/balance row.
  const mbCardAmounts: string[] = [];
  const mbCardDates: string[] = [];
  if (layout.provider === "MB Bank") {
    for (let i = 0; i < lines.length; i++) {
      if (!/^chuyen tien thanh cong[.!]?$/.test(plain(lines[i]))) continue;
      const candidate = lines[i + 1] ?? "";
      const unit = /^(?:vnd|vn\u0111|\u20ab)$/i.test(lines[i + 2] ?? "");
      const completeMoney =
        /^[-+]?\s*\d[\d., \u00a0]*\s*(?:vnd|vn\u0111|\u20ab)$/i.test(candidate);
      if (
        completeMoney ||
        (unit && /^[-+]?\s*\d[\d., \u00a0]*$/.test(candidate))
      ) {
        mbCardAmounts.push(candidate);
        const afterAmount = i + (completeMoney ? 2 : 3);
        // A full calendar date is required. A status-bar clock is never enough.
        const date = lines[afterAmount] ?? "";
        if (
          /^\d{2}:\d{2}(?::\d{2})?\s*[-\u2013\u2014]\s*\d{2}[/-]\d{2}[/-]\d{4}$/.test(
            date,
          )
        )
          mbCardDates.push(
            date.replace(
              /\s*[-\u2013\u2014]\s*(?=\d{2}[/-]\d{2}[/-]\d{4}$)/,
              " ",
            ),
          );
      }
    }
  }
  const amountFields = [...fields(layout.amount), ...mbCardAmounts];
  function wholeVnd(value: string): number | undefined {
    const raw = value
      .replace(/(?:VND|VNĐ|đ|₫)/gi, "")
      .replace(/\s/g, "")
      .replace(/^[-+]/, "");
    const zeroDecimal =
      /^(?:\d{1,3}(?:,\d{3})+)\.00$/.test(raw) ||
      /^(?:\d{1,3}(?:\.\d{3})+),00$/.test(raw);
    return parseAmount(zeroDecimal ? raw.slice(0, -3) : raw);
  }
  const amounts = amountFields.map(wholeVnd);
  const distinct = new Set(amounts);
  let amountMinor =
    amounts.length && distinct.size === 1 ? amounts[0] : undefined;
  if (distinct.size > 1)
    warnings.push("Amount fields conflict; review the transaction amount");
  if (
    !amountFields.length &&
    !/so du|balance|\bphi\b|\bfee\b/.test(normalized)
  ) {
    const currencyValues = [
      ...text.matchAll(/([-+]?\s*\d[\d., ]*)\s*(?:VND|VNĐ|₫)/gi),
    ];
    if (currencyValues.length === 1)
      amountMinor = wholeVnd(currencyValues[0][1]);
  }
  if (!amountMinor)
    warnings.push("Amount is uncertain; choose it from the screenshot");
  let occurredAt: string | undefined;
  const timestamps: string[] = [];
  for (const raw of [...fields(layout.date, true), ...mbCardDates]) {
    const forward = raw.match(
      /^(\d{2})[/-](\d{2})[/-](\d{4})[\s,]+(\d{2}):(\d{2})(?::(\d{2}))?/,
    );
    const reverse = raw.match(
      /^(\d{2}):(\d{2})(?::(\d{2}))?[\s,]+(\d{2})[/-](\d{2})[/-](\d{4})/,
    );
    const parts = forward
      ? forward.slice(1)
      : reverse
        ? [
            reverse[4],
            reverse[5],
            reverse[6],
            reverse[1],
            reverse[2],
            reverse[3],
          ]
        : undefined;
    if (!parts) continue;
    const [d, m, y, h, min, second = "00"] = parts;
    const sec = second || "00";
    if (
      +m >= 1 &&
      +m <= 12 &&
      +d >= 1 &&
      +d <= new Date(Date.UTC(+y, +m, 0)).getUTCDate() &&
      +h < 24 &&
      +min < 60 &&
      +sec < 60
    )
      timestamps.push(`${y}-${m}-${d}T${h}:${min}:${sec}+07:00`);
  }
  if (new Set(timestamps).size === 1) occurredAt = timestamps[0];
  if (!occurredAt)
    warnings.push("Confirm the transaction date; status-bar time is ignored");
  const safeLabel = (value: string) =>
    value.replace(/\b\d{9,19}\b/g, "••••").slice(0, 120);
  const uniqueField = (labels: readonly string[]) => {
    const values = [...new Set(fields(labels))];
    return values.length === 1 ? values[0] : undefined;
  };
  const referenceRaw = uniqueField(layout.reference);
  const reference = referenceRaw?.match(/^[A-Z0-9-]{5,40}$/i)?.[0];
  const recipient = uniqueField(layout.recipient);
  const description = uniqueField(layout.description);
  return {
    title: safeLabel(description || `${layout.provider || "Bank"} transaction`),
    amountMinor,
    occurredAt,
    provider: layout.provider || undefined,
    reference,
    recipient: recipient ? safeLabel(recipient) : undefined,
    parserId: layout.id,
    type:
      /nhan tien|credited|ghi co/.test(normalized) ||
      amountFields.some((v) => /^\+\s*\d/.test(v))
        ? "income"
        : "expense",
    warnings,
    source: "screenshot",
  };
}
/** Public local-only recognition contract; always returns a draft requiring confirmation. */
export const recognizeTransaction = parseBankText;
