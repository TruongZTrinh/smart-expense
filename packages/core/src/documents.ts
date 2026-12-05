import { z } from "zod";
import { sha256 } from "@noble/hashes/sha256";
import { bytesToHex, utf8ToBytes } from "@noble/hashes/utils";
import { parseBankText, parseAmount, type CaptureDraft } from "./parser";
export const documentKinds = [
  "bank",
  "receipt",
  "supermarket",
  "utility",
  "ecommerce",
  "invoice",
  "unknown",
] as const;
export type DocumentKind = (typeof documentKinds)[number];
const minor = z.number().int().nonnegative().safe();
export const ItemSchema = z.object({
  name: z.string().trim().min(1).max(120),
  quantity: z.number().positive().max(100000),
  unitMinor: minor.optional(),
  totalMinor: minor,
});
export const DocumentSchema = z.object({
  kind: z.enum(documentKinds),
  parserId: z.string().max(80),
  textHash: z.string().regex(/^[a-f0-9]{64}$/),
  merchant: z.string().max(120).optional(),
  invoiceNumber: z.string().max(64).optional(),
  subtotalMinor: minor.optional(),
  taxMinor: minor.optional(),
  discountMinor: minor.optional(),
  items: z.array(ItemSchema).max(100),
});
export type DocumentDetails = z.infer<typeof DocumentSchema>;
export const foldDocument = (s: string) =>
  s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/\u0111/gi, "d")
    .toLowerCase();
export function documentMoney(raw: string): number | undefined {
  const t = raw
    .trim()
    .replace(/(?:vnd|vn\u0111|\u20ab|\u0111)/gi, "")
    .replace(/\s/g, "");
  if (/^0(?:[.,]00)?$/.test(t)) return 0;
  const n = /^(?:\d{1,3}(?:,\d{3})+)\.00$|^(?:\d{1,3}(?:\.\d{3})+),00$/.test(t)
    ? t.slice(0, -3)
    : t;
  return parseAmount(n);
}
export function classifyDocument(text: string): DocumentKind {
  const n = foldDocument(text);
  if (
    /(?:^|\n)\s*(?:mb|mb bank)\s*(?:\n|$)/.test(n) &&
    /(?:^|\n)\s*chuyen tien thanh cong[.!]?\s*(?:\n|$)/.test(n)
  )
    return "bank";
  if (
    /hoa don dien tu|electronic invoice|vat invoice|hoa don gia tri gia tang/.test(
      n,
    )
  )
    return "invoice";
  if (/shopee|lazada|tiki|e-commerce|order total|ma don hang/.test(n))
    return "ecommerce";
  if (
    /evn|electricity|tien dien|tien nuoc|water bill|internet bill|cuoc dich vu/.test(
      n,
    )
  )
    return "utility";
  if (/winmart|coopmart|co\.opmart|bach hoa xanh|supermarket|sieu thi/.test(n))
    return "supermarket";
  if (
    /receipt|bien lai|phieu tinh tien|hoa don ban hang|restaurant|nha hang|cafe|cua hang/.test(
      n,
    )
  )
    return "receipt";
  if (
    /mb\s?bank|vietcombank|techcombank|bidv|\bacb\b|momo|transaction|giao dich|so tien chuyen/.test(
      n,
    )
  )
    return "bank";
  if (/invoice|hoa don/.test(n)) return "invoice";
  return "unknown";
}
const clean = (s: string) =>
  s
    .replace(/\b\d{9,19}\b/g, "[redacted]")
    .replace(/[\u0000-\u001f]/g, " ")
    .trim()
    .slice(0, 120);
function dateFrom(lines: string[]) {
  const values: string[] = [];
  for (const line of lines) {
    if (
      !/^(date|ngay|ngay lap|ngay mua|thoi gian|invoice date)\s*:/i.test(
        foldDocument(line),
      )
    )
      continue;
    const m = line.match(
      /:\s*(\d{1,2})[\/-](\d{1,2})[\/-](\d{4})(?:[ ,]+(\d{1,2}):(\d{2})(?::(\d{2}))?)?/,
    );
    if (!m) continue;
    const [, day, month, year, h = "12", min = "00", sec = "00"] = m;
    if (
      +year < 2000 ||
      +year > 2100 ||
      +month < 1 ||
      +month > 12 ||
      +day < 1 ||
      +day > new Date(Date.UTC(+year, +month, 0)).getUTCDate() ||
      +h > 23 ||
      +min > 59 ||
      +sec > 59
    )
      continue;
    values.push(
      `${year}-${month.padStart(2, "0")}-${day.padStart(2, "0")}T${h.padStart(2, "0")}:${min}:${sec}+07:00`,
    );
  }
  return new Set(values).size === 1 ? values[0] : undefined;
}
export interface DocumentParser {
  id: string;
  kinds: readonly DocumentKind[];
  parse: (text: string, kind: DocumentKind) => CaptureDraft;
}
function receiptParser(text: string, kind: DocumentKind): CaptureDraft {
  const lines = text
    .normalize("NFKC")
    .split(/\r?\n/)
    .map((x) => x.trim())
    .filter(Boolean);
  const warnings = [
    "Review the total, date and items against the original document before saving.",
  ];
  const fields = (labels: string[]) =>
    lines.flatMap((line, index) => {
      const normalized = foldDocument(line);
      const label = [...labels]
        .sort((a, b) => b.length - a.length)
        .find(
          (label) =>
            normalized === label ||
            normalized.startsWith(label + ":") ||
            normalized.startsWith(label + " "),
        );
      if (!label) return [];
      const value = line
        .slice(label.length)
        .replace(/^\s*:\s*/, "")
        .trim();
      return [value || lines[index + 1] || ""];
    });
  const moneyField = (labels: string[]) => {
    const raw = fields(labels),
      values = raw.map(documentMoney);
    if (
      raw.length &&
      (values.some((x) => x === undefined) || new Set(values).size !== 1)
    ) {
      warnings.push(
        "Conflicting or unreadable " +
          labels[0] +
          " fields; enter the correct value.",
      );
      return undefined;
    }
    return values[0];
  };
  if (["utility", "invoice", "ecommerce"].includes(kind))
    warnings.push(
      "An invoice, bill or order is not proof of payment. Save an expense only after checking payment.",
    );
  const amountMinor = moneyField([
    "total",
    "grand total",
    "amount due",
    "total payable",
    "tong cong",
    "tong tien",
    "tong thanh toan",
    "tong tien thanh toan",
    "thanh tien",
    "phai thanh toan",
    "order total",
  ]);
  const subtotalMinor = moneyField([
    "subtotal",
    "sub total",
    "tam tinh",
    "cong tien hang",
  ]);
  const taxMinor = moneyField(["vat", "tax", "thue", "tien thue gtgt"]);
  const discountMinor = moneyField(["discount", "giam gia", "chiet khau"]);
  const merchant = fields([
    "merchant",
    "seller",
    "store",
    "don vi ban hang",
    "nguoi ban",
    "cua hang",
  ])[0];
  const title = clean(
    merchant ?? lines.find((x) => !/^\d|:/.test(x)) ?? "Document expense",
  );
  const ref = fields([
    "invoice number",
    "invoice no",
    "so hoa don",
    "receipt no",
    "order id",
    "ma don hang",
    "reference",
  ]);
  const reference =
    ref.length === 1 && /^[\w\/-]{3,64}$/.test(ref[0]) ? ref[0] : undefined;
  const items: DocumentDetails["items"] = [];
  for (const line of lines) {
    // Deliberately conservative: named row | quantity | unit VND | line VND, or name 2 x 25,000 = 50,000.
    const m = line.match(
      /^(.{1,120}?)\s+(\d+(?:[.,]\d{1,3})?)\s*[x\u00d7]\s*([\d.,]+)\s*=\s*([\d.,]+)(?:\s*VND)?$/i,
    );
    const cells = line.split(/\s*\|\s*|\t+/);
    const row = m
      ? [m[1], m[2], m[3], m[4]]
      : cells.length === 4
        ? cells
        : undefined;
    if (!row || !/^\d+(?:[.,]\d{1,3})?$/.test(row[1])) continue;
    const unitMinor = documentMoney(row[2]),
      totalMinor = documentMoney(row[3]),
      quantity = Number(row[1].replace(",", "."));
    if (
      unitMinor === undefined ||
      totalMinor === undefined ||
      !quantity ||
      quantity > 100000
    )
      continue;
    if (items.length === 100)
      throw Error("Review at most 100 line items per document");
    items.push({ name: clean(row[0]), quantity, unitMinor, totalMinor });
    if (Math.abs(quantity * unitMinor - totalMinor) > 0.01)
      warnings.push("A line item quantity and price do not match its total.");
  }
  if (!amountMinor)
    warnings.push(
      "No unambiguous payable total found. Enter the total; balances, cash tendered and change are ignored.",
    );
  if (/\b(?:usd|eur|gbp|jpy|cny)\b|\$|\u20ac/i.test(text))
    warnings.push(
      "Foreign currency found. VND only: verify currency; do not convert automatically.",
    );
  const occurredAt = dateFrom(lines);
  if (!occurredAt)
    warnings.push(
      "Document date is missing or ambiguous; choose the correct date.",
    );
  if (
    subtotalMinor !== undefined &&
    amountMinor !== undefined &&
    subtotalMinor + (taxMinor ?? 0) - (discountMinor ?? 0) !== amountMinor
  )
    warnings.push(
      "Subtotal, tax and discount do not reconcile to the payable total.",
    );
  if (
    items.length &&
    subtotalMinor !== undefined &&
    items.reduce((s, i) => s + i.totalMinor, 0) !== subtotalMinor
  )
    warnings.push("Line items do not reconcile to the subtotal.");
  return {
    title,
    amountMinor,
    occurredAt,
    type: "expense",
    reference,
    source: "receipt",
    parserId: "labeled-document-v1",
    warnings,
    document: {
      kind,
      parserId: "labeled-document-v1",
      textHash: documentHash(text),
      merchant: clean(merchant ?? title),
      invoiceNumber: reference,
      subtotalMinor,
      taxMinor,
      discountMinor,
      items,
    },
  };
}
export const documentParsers: readonly DocumentParser[] = [
  {
    id: "bank-layouts-v1",
    kinds: ["bank"],
    parse: (text, kind) => ({
      ...parseBankText(text),
      document: {
        kind,
        parserId: "bank-layouts-v1",
        textHash: documentHash(text),
        items: [],
      },
    }),
  },
  {
    id: "labeled-document-v1",
    kinds: [
      "receipt",
      "supermarket",
      "utility",
      "ecommerce",
      "invoice",
      "unknown",
    ],
    parse: receiptParser,
  },
];
export function documentHash(text: string) {
  return bytesToHex(
    sha256(utf8ToBytes(foldDocument(text).replace(/\s+/g, " ").trim())),
  );
}
export function parseDocument(
  text: string,
  override?: DocumentKind,
): CaptureDraft {
  if (!text.trim() || text.length > 128000)
    throw Error("Choose a document with between 1 and 128,000 characters");
  if (
    /\b(?:otp|pin|password)(?:\b|(?=\d))|mat khau|xac thuc|verification\s*code/i.test(
      foldDocument(text),
    )
  )
    throw Error("Authentication content is discarded");
  const kind = override ?? classifyDocument(text);
  const parser = documentParsers.find((p) => p.kinds.includes(kind));
  if (!parser) throw Error("Unsupported document type");
  const d = parser.parse(text, kind);
  // Never auto-interpret a foreign-currency number as VND.
  if (/\b(?:usd|eur|gbp|jpy|cny)\b|\$|\u20ac/i.test(text)) {
    d.amountMinor = undefined;
    d.warnings.push(
      "VND only: enter a verified VND total; foreign currency is not converted.",
    );
  }
  return d;
}
export function encodeItems(items: DocumentDetails["items"]) {
  return items
    .map(
      (i) =>
        `${i.name} | ${i.quantity} | ${i.unitMinor ?? ""} | ${i.totalMinor}`,
    )
    .join("\n");
}
export function decodeItems(text: string): DocumentDetails["items"] {
  if (text.length > 24000) throw Error("Line items are too long");
  return z
    .array(ItemSchema)
    .max(100)
    .parse(
      text
        .split("\n")
        .filter((x) => x.trim())
        .map((line) => {
          const p = line.split("|").map((x) => x.trim());
          if (p.length !== 4 || !p[1] || !p[3])
            throw Error(
              "Use one item per line: name | quantity | unit VND | total VND",
            );
          return {
            name: p[0],
            quantity: Number(p[1]),
            unitMinor: p[2] ? Number(p[2]) : undefined,
            totalMinor: Number(p[3]),
          };
        }),
    );
}
