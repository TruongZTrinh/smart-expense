import { z } from "zod";
import { DocumentSchema, foldDocument } from "./documents";
export * from "./documents";
import { addMonths, addWeeks, addYears, format } from "date-fns";
export * from "./parser";
export * from "./crypto";
export * from "./localization";

const money = z.number().int().nonnegative().max(Number.MAX_SAFE_INTEGER);
export const AccountSchema = z.object({
  id: z.string().min(1),
  name: z.string().trim().min(1).max(80),
  kind: z.enum(["bank", "cash", "wallet"]),
  openingMinor: z.number().int().safe(),
  color: z.string().default("#185B46"),
});
export const CategorySchema = z.object({
  id: z.string().min(1),
  name: z.string().trim().min(1).max(60),
  color: z.string(),
  icon: z.string(),
});
export const TransactionSchema = z
  .object({
    id: z.string().min(1),
    type: z.enum(["income", "expense", "transfer"]),
    amountMinor: money.positive(),
    currency: z.literal("VND"),
    accountId: z.string().min(1),
    destinationAccountId: z.string().optional(),
    categoryId: z.string().optional(),
    title: z.string().trim().min(1).max(120),
    note: z.string().max(500).optional(),
    occurredAt: z.iso.datetime({ offset: true }),
    document: DocumentSchema.optional(),
    source: z.enum([
      "manual",
      "screenshot",
      "notification",
      "receipt",
      "text",
      "csv",
      "recurring",
    ]),
    status: z.enum(["pending", "confirmed"]),
    provider: z.string().optional(),
    reference: z.string().optional(),
    createdAt: z.iso.datetime({ offset: true }),
    updatedAt: z.iso.datetime({ offset: true }),
    deletedAt: z.string().optional(),
    version: z.number().int().positive(),
  })
  .superRefine((v, c) => {
    if (
      v.type === "transfer" &&
      (!v.destinationAccountId || v.accountId === v.destinationAccountId)
    )
      c.addIssue({
        code: "custom",
        message: "Choose a different destination account",
        path: ["destinationAccountId"],
      });
  });
export const BudgetSchema = z.object({
  id: z.string(),
  categoryId: z.string(),
  month: z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/),
  limitMinor: money.positive(),
});
export const RecurringSchema = z.object({
  id: z.string(),
  title: z.string().min(1).max(120),
  amountMinor: money.positive(),
  type: z.enum(["expense", "income"]),
  accountId: z.string(),
  categoryId: z.string(),
  frequency: z.enum(["weekly", "monthly", "yearly"]),
  nextDate: z.iso.date(),
  anchorDay: z.number().int().min(1).max(31).optional(),
  active: z.boolean(),
});
export const RuleSchema = z.object({
  id: z.string(),
  keyword: z.string().min(1),
  categoryId: z.string(),
});
export const LedgerSchema = z
  .object({
    schemaVersion: z.literal(1),
    accounts: z.array(AccountSchema).max(100),
    categories: z.array(CategorySchema).max(200),
    transactions: z.array(TransactionSchema).max(100000),
    budgets: z.array(BudgetSchema),
    recurring: z.array(RecurringSchema),
    rules: z.array(RuleSchema),
    settings: z.object({
      locale: z.enum(["en", "vi"]),
      theme: z.enum(["light", "dark"]),
      monthlyBudget: money.positive(),
      widgetEnabled: z.boolean().optional(),
    }),
  })
  .superRefine((v, c) => {
    for (const key of [
      "accounts",
      "categories",
      "transactions",
      "budgets",
      "recurring",
      "rules",
    ] as const)
      if (new Set(v[key].map((x) => x.id)).size !== v[key].length)
        c.addIssue({ code: "custom", message: `Duplicate ${key} IDs` });
    const a = new Set(v.accounts.map((x) => x.id)),
      cats = new Set(v.categories.map((x) => x.id));
    if (!a.size || !cats.size)
      c.addIssue({
        code: "custom",
        message: "Keep at least one account and category",
      });
    for (const key of ["accounts", "categories"] as const)
      if (
        new Set(v[key].map((x) => x.name.trim().toLowerCase())).size !==
        v[key].length
      )
        c.addIssue({ code: "custom", message: `Use unique ${key} names` });
    const magnitude =
      v.transactions.reduce((n, t) => n + BigInt(t.amountMinor), 0n) +
      v.accounts.reduce((n, a) => n + BigInt(Math.abs(a.openingMinor)), 0n);
    if (magnitude > BigInt(Number.MAX_SAFE_INTEGER))
      c.addIssue({
        code: "custom",
        message: "Ledger exceeds the safe integer money limit",
      });
    for (const r of v.rules)
      if (!cats.has(r.categoryId))
        c.addIssue({ code: "custom", message: "Rule category missing" });
    for (const t of v.transactions)
      if (
        !a.has(t.accountId) ||
        (t.destinationAccountId && !a.has(t.destinationAccountId)) ||
        (t.categoryId && !cats.has(t.categoryId))
      )
        c.addIssue({
          code: "custom",
          message: "Transaction references a missing account or category",
        });
    for (const b of v.budgets)
      if (!cats.has(b.categoryId))
        c.addIssue({ code: "custom", message: "Budget category missing" });
    for (const r of v.recurring)
      if (!a.has(r.accountId) || !cats.has(r.categoryId))
        c.addIssue({
          code: "custom",
          message: "Recurring account or category missing",
        });
  });
export type Transaction = z.infer<typeof TransactionSchema>;
export type Account = z.infer<typeof AccountSchema>;
export type Category = z.infer<typeof CategorySchema>;
export type Budget = z.infer<typeof BudgetSchema>;
export type Recurring = z.infer<typeof RecurringSchema>;
export type Ledger = z.infer<typeof LedgerSchema>;
export const csvFields = [
  "type",
  "amountMinor",
  "currency",
  "account",
  "destinationAccount",
  "category",
  "title",
  "note",
  "occurredAt",
];
export function csvRows(l: Ledger) {
  return l.transactions
    .filter((t) => !t.deletedAt && t.status === "confirmed")
    .map((t) => [
      t.type,
      t.amountMinor,
      t.currency,
      l.accounts.find((a) => a.id === t.accountId)?.name ?? "",
      l.accounts.find((a) => a.id === t.destinationAccountId)?.name ?? "",
      l.categories.find((c) => c.id === t.categoryId)?.name ?? "",
      t.title,
      t.note ?? "",
      t.occurredAt,
    ]);
}
export function importRows(
  rows: Record<string, string>[],
  ledger: Ledger,
  id: () => string,
  now = new Date().toISOString(),
) {
  if (!rows.length || rows.length > 10000)
    throw Error("Import between 1 and 10,000 CSV rows");
  let next = ledger,
    count = 0;
  for (const row of rows) {
    const findAccount = (value: string | undefined) =>
      ledger.accounts.find(
        (a) => a.id === value || a.name.toLowerCase() === value?.toLowerCase(),
      )?.id;
    const category = ledger.categories.find(
      (c) =>
        c.id === (row.categoryId || row.category) ||
        c.name.toLowerCase() ===
          (row.categoryId || row.category)?.toLowerCase(),
    )?.id;
    if ((row.categoryId || row.category) && !category)
      throw Error(`Unknown category: ${row.categoryId || row.category}`);
    const t = TransactionSchema.parse({
      ...row,
      id: id(),
      accountId: findAccount(row.accountId || row.account),
      destinationAccountId: findAccount(
        row.destinationAccountId || row.destinationAccount,
      ),
      categoryId: category,
      currency: row.currency || "VND",
      source: "csv",
      status: "confirmed",
      amountMinor: Number(row.amountMinor),
      createdAt: now,
      updatedAt: now,
      version: 1,
    });
    if (!duplicate(t, next.transactions)) {
      next = upsert(next, t);
      count++;
    }
  }
  return { ledger: LedgerSchema.parse(next), count };
}
export const tokens = {
  light: {
    bg: "#F2F5F4",
    surface: "#FFFFFF",
    text: "#17392E",
    muted: "#53665D",
    accent: "#185B46",
    border: "#D4DFD8",
  },
  dark: {
    bg: "#101D18",
    surface: "#1A2C23",
    text: "#EDF5EF",
    muted: "#B7C8BE",
    accent: "#8DD7B3",
    border: "#3C5447",
  },
  radius: 20,
};
export function vietnamDate(iso: string) {
  return (
    new Date(Date.parse(iso) + 7 * 60 * 60 * 1000).toISOString().slice(0, 19) +
    "+07:00"
  );
}
export function monthOf(iso: string) {
  return vietnamDate(iso).slice(0, 7);
}
export function live(transactions: Transaction[]) {
  return transactions.filter((t) => !t.deletedAt && t.status === "confirmed");
}
export function totals(transactions: Transaction[], month?: string) {
  return live(transactions)
    .filter((t) => !month || monthOf(t.occurredAt) === month)
    .reduce(
      (r, t) => {
        if (t.type === "income") r.income += t.amountMinor;
        if (t.type === "expense") r.expense += t.amountMinor;
        return r;
      },
      { income: 0, expense: 0 },
    );
}
export function balance(account: Account, transactions: Transaction[]) {
  return live(transactions).reduce(
    (n, t) =>
      n +
      (t.destinationAccountId === account.id && t.type === "transfer"
        ? t.amountMinor
        : 0) +
      (t.accountId === account.id
        ? t.type === "income"
          ? t.amountMinor
          : -t.amountMinor
        : 0),
    account.openingMinor,
  );
}
export function categorySpend(
  transactions: Transaction[],
  categoryId: string,
  month: string,
) {
  return totals(
    transactions.filter((t) => t.categoryId === categoryId),
    month,
  ).expense;
}
export function duplicate(
  candidate: Pick<
    Transaction,
    | "amountMinor"
    | "type"
    | "occurredAt"
    | "accountId"
    | "reference"
    | "provider"
    | "document"
    | "title"
  >,
  transactions: Transaction[],
) {
  return transactions.find(
    (t) =>
      !t.deletedAt &&
      ((candidate.document?.textHash &&
        t.document?.textHash === candidate.document.textHash) ||
        (candidate.document &&
          t.amountMinor === candidate.amountMinor &&
          t.type === candidate.type &&
          t.accountId === candidate.accountId &&
          vietnamDate(t.occurredAt).slice(0, 10) ===
            vietnamDate(candidate.occurredAt).slice(0, 10) &&
          foldDocument(t.document?.merchant || t.title).trim() ===
            foldDocument(
              candidate.document.merchant || candidate.title,
            ).trim()) ||
        (candidate.reference &&
          t.reference === candidate.reference &&
          t.provider === candidate.provider) ||
        (t.amountMinor === candidate.amountMinor &&
          t.type === candidate.type &&
          t.accountId === candidate.accountId &&
          Math.abs(
            Date.parse(t.occurredAt) - Date.parse(candidate.occurredAt),
          ) <= 120000)),
  );
}
export function assertTransaction(t: Transaction, ledger: Ledger) {
  TransactionSchema.parse(t);
  if (
    !ledger.accounts.some((a) => a.id === t.accountId) ||
    (t.destinationAccountId &&
      !ledger.accounts.some((a) => a.id === t.destinationAccountId))
  )
    throw Error("Account not found");
  if (t.categoryId && !ledger.categories.some((c) => c.id === t.categoryId))
    throw Error("Category not found");
}
export function upsert(ledger: Ledger, t: Transaction) {
  assertTransaction(t, ledger);
  const old = ledger.transactions.find((x) => x.id === t.id);
  const value = {
    ...t,
    createdAt: old?.createdAt ?? t.createdAt,
    updatedAt: new Date().toISOString(),
    version: (old?.version ?? 0) + 1,
  };
  return {
    ...ledger,
    transactions: [value, ...ledger.transactions.filter((x) => x.id !== t.id)],
  };
}
export function categorize(
  title: string,
  ledger: Pick<Ledger, "rules" | "categories">,
) {
  const text = normalize(title);
  const rule = ledger.rules.find((r) => text.includes(normalize(r.keyword)));
  if (rule) return rule.categoryId;
  const groups: [string, string[]][] = [
    [
      "food",
      [
        "coffee",
        "cafe",
        "ca phe",
        "an sang",
        "an trua",
        "food",
        "restaurant",
        "com",
        "lunch",
        "highlands",
      ],
    ],
    ["transport", ["grab", "xang", "petrol", "taxi", "parking"]],
    ["shopping", ["shopee", "shopping", "lazada", "uniqlo"]],
    ["bills", ["electric", "internet", "dien", "nuoc", "rent"]],
    ["subscriptions", ["netflix", "spotify", "youtube"]],
    ["salary", ["salary", "luong"]],
  ];
  const matched = groups.find(([, words]) =>
    words.some((w) => text.includes(w)),
  )?.[0];
  return (
    ledger.categories.find((c) => c.id === matched)?.id ??
    ledger.categories.find((c) => c.id === "other")?.id ??
    ledger.categories[0]?.id ??
    ""
  );
}
export function normalize(s: string) {
  return s
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .replace(/đ/g, "d")
    .replace(/Đ/g, "D")
    .toLowerCase();
}
export function moneyText(amount: number, locale: "en" | "vi" = "en") {
  return new Intl.NumberFormat(locale === "vi" ? "vi-VN" : "en-US", {
    style: "currency",
    currency: "VND",
    maximumFractionDigits: 0,
  }).format(amount);
}
export function processRecurring(
  ledger: Ledger,
  today: string,
  id: () => string,
): Ledger {
  let next = {
    ...ledger,
    transactions: [...ledger.transactions],
    recurring: ledger.recurring.map((r) => ({ ...r })),
  };
  for (const r of next.recurring) {
    r.anchorDay ??= Number(r.nextDate.slice(8, 10));
    let count = 0;
    while (r.active && r.nextDate <= today && count++ < 366) {
      const stamp = `recurring:${r.id}:${r.nextDate}`;
      if (!next.transactions.some((t) => t.reference === stamp)) {
        const now = new Date().toISOString();
        const t: Transaction = {
          id: id(),
          title: r.title,
          type: r.type,
          amountMinor: r.amountMinor,
          currency: "VND",
          accountId: r.accountId,
          categoryId: r.categoryId,
          occurredAt: `${r.nextDate}T12:00:00+07:00`,
          source: "recurring",
          status: "pending",
          reference: stamp,
          createdAt: now,
          updatedAt: now,
          version: 1,
        };
        next.transactions.unshift(t);
      }
      const date = new Date(`${r.nextDate}T12:00:00`);
      const following =
        r.frequency === "weekly"
          ? addWeeks(date, 1)
          : r.frequency === "yearly"
            ? addYears(date, 1)
            : addMonths(date, 1);
      if (r.frequency !== "weekly")
        following.setDate(
          Math.min(
            r.anchorDay,
            new Date(
              following.getFullYear(),
              following.getMonth() + 1,
              0,
            ).getDate(),
          ),
        );
      r.nextDate = format(following, "yyyy-MM-dd");
    }
  }
  return next;
}
export function emptyLedger(): Ledger {
  return {
    schemaVersion: 1,
    accounts: [
      {
        id: "cash",
        name: "Cash",
        kind: "cash",
        openingMinor: 0,
        color: "#185B46",
      },
    ],
    categories: defaultCategories,
    transactions: [],
    budgets: [],
    recurring: [],
    rules: [],
    settings: { locale: "en", theme: "light", monthlyBudget: 8000000 },
  };
}
export const defaultCategories: Category[] = [
  { id: "food", name: "Food & drinks", color: "#318568", icon: "Utensils" },
  { id: "shopping", name: "Shopping", color: "#B16E35", icon: "ShoppingBag" },
  { id: "transport", name: "Transport", color: "#5277AC", icon: "Car" },
  { id: "bills", name: "Bills & utilities", color: "#9673B8", icon: "House" },
  {
    id: "subscriptions",
    name: "Subscriptions",
    color: "#B35878",
    icon: "Repeat",
  },
  { id: "salary", name: "Salary", color: "#318568", icon: "Briefcase" },
  { id: "other", name: "Other", color: "#738276", icon: "CircleDot" },
];
export function demoLedger(now = new Date()): Ledger {
  const l = emptyLedger(),
    month = format(now, "yyyy-MM");
  l.accounts = [
    {
      id: "mb",
      name: "MB Bank",
      kind: "bank",
      openingMinor: 5200000,
      color: "#185B46",
    },
    {
      id: "cash",
      name: "Everyday cash",
      kind: "cash",
      openingMinor: 1500000,
      color: "#B16E35",
    },
    {
      id: "momo",
      name: "MoMo wallet",
      kind: "wallet",
      openingMinor: 800000,
      color: "#9673B8",
    },
  ];
  const entries: [string, number, string, number, string][] = [
    ["Highlands Coffee", 65000, "food", 2, "mb"],
    ["Weekly groceries", 485000, "food", 4, "mb"],
    ["Grab ride home", 72000, "transport", 6, "momo"],
    ["Uniqlo essentials", 650000, "shopping", 8, "mb"],
    ["Internet", 250000, "bills", 10, "mb"],
    ["Lunch with friends", 185000, "food", 12, "cash"],
    ["Spotify Premium", 59000, "subscriptions", 14, "momo"],
    ["Dinner at home", 328000, "food", 17, "mb"],
    ["Petrol", 100000, "transport", 19, "cash"],
    ["Weekend groceries", 520000, "food", 22, "mb"],
    ["Shopee order", 289000, "shopping", 24, "mb"],
    ["Morning coffee", 45000, "food", 26, "cash"],
  ];
  const stamp = now.toISOString();
  l.transactions = entries.map(
    ([title, amountMinor, categoryId, day, accountId], i) => ({
      id: `demo-${i}`,
      type: "expense",
      amountMinor,
      currency: "VND",
      accountId,
      categoryId,
      title,
      occurredAt: `${month}-${String(Math.min(day, now.getDate())).padStart(2, "0")}T09:00:00+07:00`,
      source: "manual",
      status: "confirmed",
      createdAt: stamp,
      updatedAt: stamp,
      version: 1,
    }),
  );
  l.transactions.push({
    id: "salary",
    type: "income",
    amountMinor: 18500000,
    currency: "VND",
    accountId: "mb",
    categoryId: "salary",
    title: "Monthly salary",
    occurredAt: `${month}-01T09:00:00+07:00`,
    source: "manual",
    status: "confirmed",
    createdAt: stamp,
    updatedAt: stamp,
    version: 1,
  });
  l.budgets = [
    { id: "b-food", categoryId: "food", month, limitMinor: 3000000 },
    { id: "b-shopping", categoryId: "shopping", month, limitMinor: 2000000 },
    { id: "b-transport", categoryId: "transport", month, limitMinor: 800000 },
  ];
  l.recurring = [
    {
      id: "r-spotify",
      title: "Spotify Premium",
      amountMinor: 59000,
      type: "expense",
      accountId: "momo",
      categoryId: "subscriptions",
      frequency: "monthly",
      nextDate: format(addMonths(now, 1), "yyyy-MM") + "-14",
      active: true,
    },
  ];
  return l;
}
