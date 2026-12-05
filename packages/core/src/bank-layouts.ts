/** Synthetic-layout-tested label profiles, not a guarantee of every bank app version. */
export interface BankLayout {
  id: string;
  provider: string;
  detect: RegExp;
  amount: readonly string[];
  date: readonly string[];
  recipient: readonly string[];
  description: readonly string[];
  reference: readonly string[];
}
const common = {
  amount: [
    "so tien",
    "so tien giao dich",
    "so tien chuyen",
    "amount",
    "gia tri",
  ],
  date: [
    "thoi gian",
    "ngay giao dich",
    "transaction date",
    "transaction time",
    "date",
  ],
  recipient: [
    "nguoi nhan",
    "ten nguoi nhan",
    "nguoi thu huong",
    "beneficiary",
    "recipient",
  ],
  description: ["noi dung", "noi dung chuyen tien", "description", "merchant"],
  reference: ["ma giao dich", "ma tham chieu", "transaction id", "reference"],
} as const;
export const bankLayouts: readonly BankLayout[] = [
  {
    ...common,
    id: "mb-labels-v1",
    provider: "MB Bank",
    detect: /\bmb\s?bank\b|ngan hang quan doi|(?:^|\n)\s*mb\s*(?:\n|$)/,
    amount: [...common.amount, "so tien chuyen khoan"],
  },
  {
    ...common,
    id: "vcb-labels-v1",
    provider: "Vietcombank",
    detect: /vietcombank|\bvcb\b/,
    date: [...common.date, "ngay thuc hien"],
    reference: [...common.reference, "so tham chieu"],
  },
  {
    ...common,
    id: "tcb-labels-v1",
    provider: "Techcombank",
    detect: /techcombank|\btcb\b/,
    recipient: [...common.recipient, "chuyen den"],
    date: [...common.date, "thoi gian thuc hien"],
  },
  {
    ...common,
    id: "bidv-labels-v1",
    provider: "BIDV",
    detect: /\bbidv\b/,
    amount: [...common.amount, "so tien thanh toan"],
  },
  {
    ...common,
    id: "acb-labels-v1",
    provider: "ACB",
    detect: /\bacb\b/,
    reference: [...common.reference, "so giao dich"],
  },
  {
    ...common,
    id: "momo-labels-v1",
    provider: "MoMo",
    detect: /\bmomo\b/,
    amount: [...common.amount, "tong tien"],
    recipient: [...common.recipient, "den"],
  },
];
export const genericBankLayout: BankLayout = {
  ...common,
  id: "generic-labels-v1",
  provider: "",
  detect: /$^/,
};
