"use client";
import { useState } from "react";
import {
  Wallet,
  Plus,
  ArrowLeftRight,
  ShieldCheck,
  Download,
  Upload,
  LockKeyhole,
  Repeat,
  Tag,
  Trash2,
  Check,
} from "lucide-react";
import {
  csvFields,
  csvRows,
  importRows,
  balance,
  totals,
  moneyText,
  categorySpend,
  BudgetSchema,
  AccountSchema,
  CategorySchema,
  RecurringSchema,
  LedgerSchema,
  unseal,
  type Ledger,
  type Recurring,
} from "@expense/core";
import { useLedger } from "../lib/store";
import { exportBackup } from "../lib/vault";
import { Dialog } from "./ui/dialog";
import Papa from "papaparse";
function useActions() {
  const s = useLedger();
  return {
    ...s,
    l: s.ledger!,
    save: async (l: Ledger) => {
      try {
        await s.commit(l);
        s.setNotice("Changes saved.");
      } catch (e) {
        s.setNotice(e instanceof Error ? e.message : "Could not save.");
      }
    },
  };
}
export function Reports({ month }: { month: string }) {
  const { l, save, setNotice } = useActions();
  const [budget, setBudget] = useState(false),
    [recurring, setRecurring] = useState(false),
    [error, setError] = useState("");
  const m = (v: number) => moneyText(v, l.settings.locale),
    summary = totals(l.transactions, month),
    previous = new Date(`${month}-01T12:00:00`);
  previous.setMonth(previous.getMonth() - 1);
  const prevMonth = `${previous.getFullYear()}-${String(previous.getMonth() + 1).padStart(2, "0")}`,
    prev = totals(l.transactions, prevMonth);
  const cats = l.categories.map((c) => ({
    ...c,
    spend: categorySpend(l.transactions, c.id, month),
    budget: l.budgets.find((b) => b.categoryId === c.id && b.month === month),
  }));
  const yearTotals = Array.from({ length: 12 }, (_, i) => ({
    month: `${month.slice(0, 4)}-${String(i + 1).padStart(2, "0")}`,
    label: new Intl.DateTimeFormat(l.settings.locale, {
      month: "short",
    }).format(new Date(2026, i, 1)),
  })).map((x) => ({ ...x, ...totals(l.transactions, x.month) }));
  return (
    <div className="stack">
      <section className="panel">
        <div className="section-head">
          <div>
            <h2>A plan for your spending</h2>
            <p className="muted">
              {m(summary.expense)} spent ·{" "}
              {m(l.settings.monthlyBudget - summary.expense)} left this month
            </p>
          </div>
          <button className="button secondary" onClick={() => setBudget(true)}>
            <Plus size={17} aria-hidden />
            Set budget
          </button>
        </div>
        <div className="budget-breakdown">
          {cats
            .filter((c) => c.spend || c.budget)
            .map((c) => (
              <div key={c.id} className="budget-line">
                <div>
                  <strong>{c.name}</strong>
                  <span>
                    {m(c.spend)} {c.budget && ` / ${m(c.budget.limitMinor)}`}
                  </span>
                </div>
                <div className="progress">
                  <span
                    style={{
                      width: `${Math.min(100, (c.spend / (c.budget?.limitMinor ?? summary.expense ?? 1)) * 100)}%`,
                      background:
                        c.spend > (c.budget?.limitMinor ?? Infinity)
                          ? "var(--danger)"
                          : c.color,
                    }}
                  />
                </div>
                <small className="muted">
                  {c.budget
                    ? c.spend > c.budget.limitMinor
                      ? `${m(c.spend - c.budget.limitMinor)} over budget`
                      : `${m(c.budget.limitMinor - c.spend)} remaining`
                    : "No category limit"}
                </small>
              </div>
            ))}
        </div>
        <div className="comparison">
          <div>
            <span className="muted">Previous month</span>
            <strong>{m(prev.expense)}</strong>
          </div>
          <div>
            <span className="muted">This month</span>
            <strong>{m(summary.expense)}</strong>
          </div>
          <div>
            <span className="muted">Change in spending</span>
            <strong>
              {prev.expense
                ? `${Math.round(((summary.expense - prev.expense) / prev.expense) * 100)}%`
                : "No previous expenses"}
            </strong>
          </div>
        </div>
      </section>
      <section className="panel">
        <div className="section-head">
          <h2>{month.slice(0, 4)} at a glance</h2>
          <span className="muted">Income & expenses</span>
        </div>
        <div className="report-legend" aria-label="Chart legend">
          <span>
            <i aria-hidden="true" />
            Income
          </span>
          <span>
            <i aria-hidden="true" />
            Expenses
          </span>
        </div>
        <div className="year-chart">
          {yearTotals.map((x) => (
            <div key={x.month} className="year-col">
              <div className="year-bars">
                <span
                  title={`Income ${m(x.income)}`}
                  style={{
                    height: `${Math.max(1, (x.income / Math.max(...yearTotals.map((y) => Math.max(y.income, y.expense)), 1)) * 120)}px`,
                  }}
                />
                <span
                  title={`Expenses ${m(x.expense)}`}
                  style={{
                    height: `${Math.max(1, (x.expense / Math.max(...yearTotals.map((y) => Math.max(y.income, y.expense)), 1)) * 120)}px`,
                  }}
                />
              </div>
              <small>{x.label}</small>
            </div>
          ))}
        </div>
        <details>
          <summary>View report data</summary>
          <div className="table-scroll">
            <table>
              <thead>
                <tr>
                  <th>Month</th>
                  <th>Income</th>
                  <th>Expenses</th>
                  <th>Net</th>
                </tr>
              </thead>
              <tbody>
                {yearTotals.map((x) => (
                  <tr key={x.month}>
                    <td>{x.month}</td>
                    <td>{m(x.income)}</td>
                    <td>{m(x.expense)}</td>
                    <td>{m(x.income - x.expense)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </details>
      </section>
      <section className="panel">
        <div className="section-head">
          <div>
            <h2>Recurring & subscriptions</h2>
            <p className="muted">
              Due entries become drafts when you unlock. Confirm them in
              Transactions.
            </p>
          </div>
          <button
            className="button secondary"
            onClick={() => setRecurring(true)}
          >
            <Plus size={17} aria-hidden />
            Add recurring
          </button>
        </div>
        {l.recurring.length ? (
          l.recurring.map((r) => (
            <div className="draft-row" key={r.id}>
              <span className="category-icon">
                <Repeat size={20} aria-hidden />
              </span>
              <div className="grow">
                <strong>{r.title}</strong>
                <p className="muted">
                  {m(r.amountMinor)} · {r.frequency} · next {r.nextDate}
                </p>
              </div>
              <button
                className="button secondary"
                onClick={() =>
                  void save({
                    ...l,
                    recurring: l.recurring.map((x) =>
                      x.id === r.id ? { ...x, active: !x.active } : x,
                    ),
                  })
                }
              >
                {r.active ? "Pause" : "Resume"}
              </button>
              <button
                className="icon-button"
                aria-label={`Delete ${r.title}`}
                onClick={() => {
                  if (confirm("Remove this recurring schedule?"))
                    void save({
                      ...l,
                      recurring: l.recurring.filter((x) => x.id !== r.id),
                    });
                }}
              >
                <Trash2 size={18} />
              </button>
            </div>
          ))
        ) : (
          <p className="empty-inline">
            Add a recurring bill, subscription, or income.
          </p>
        )}
      </section>
      <Dialog
        open={budget}
        onOpenChange={setBudget}
        title="Set a monthly budget"
      >
        <form
          className="form-grid"
          onSubmit={async (e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget);
            try {
              const amount = Number(f.get("amount"));
              if (f.get("category") === "all") {
                if (!Number.isSafeInteger(amount) || amount <= 0)
                  throw Error("Enter a positive whole VND amount");
                await save({
                  ...l,
                  settings: { ...l.settings, monthlyBudget: amount },
                });
              } else {
                const b = BudgetSchema.parse({
                  id: crypto.randomUUID(),
                  categoryId: f.get("category"),
                  month,
                  limitMinor: amount,
                });
                await save({
                  ...l,
                  budgets: [
                    ...l.budgets.filter(
                      (x) =>
                        !(x.categoryId === b.categoryId && x.month === month),
                    ),
                    b,
                  ],
                });
              }
              setBudget(false);
            } catch (e) {
              setError(e instanceof Error ? e.message : "Invalid budget");
            }
          }}
        >
          <label className="full">
            Category
            <select name="category">
              <option value="all">Overall monthly budget</option>
              {l.categories.map((c) => (
                <option value={c.id} key={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </label>
          <label className="full">
            Limit (VND)
            <input
              name="amount"
              type="number"
              step="1"
              min="1"
              required
              defaultValue={l.settings.monthlyBudget}
            />
          </label>
          {error && (
            <p role="alert" className="field-error full">
              {error}
            </p>
          )}
          <button className="button primary full">Save budget</button>
        </form>
      </Dialog>
      <Dialog
        open={recurring}
        onOpenChange={setRecurring}
        title="Add recurring transaction"
      >
        <form
          className="form-grid"
          onSubmit={async (e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget);
            try {
              const r = RecurringSchema.parse({
                id: crypto.randomUUID(),
                title: f.get("title"),
                amountMinor: Number(f.get("amount")),
                type: f.get("type"),
                accountId: f.get("account"),
                categoryId: f.get("category"),
                frequency: f.get("frequency"),
                nextDate: f.get("date"),
                active: true,
              });
              await save({ ...l, recurring: [...l.recurring, r] });
              setRecurring(false);
            } catch {
              setNotice("Check the recurring details and amount.");
            }
          }}
        >
          <label className="full">
            Title
            <input name="title" required maxLength={120} />
          </label>
          <label>
            Amount (VND)
            <input name="amount" type="number" required min="1" step="1" />
          </label>
          <label>
            Type
            <select name="type">
              <option value="expense">Expense</option>
              <option value="income">Income</option>
            </select>
          </label>
          <label>
            Account
            <select name="account">
              {l.accounts.map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name}
                </option>
              ))}
            </select>
          </label>
          <label>
            Category
            <select name="category">
              {l.categories.map((c) => (
                <option key={c.id} value={c.id}>
                  {c.name}
                </option>
              ))}
            </select>
          </label>
          <label>
            Frequency
            <select name="frequency">
              <option value="monthly">Monthly</option>
              <option value="weekly">Weekly</option>
              <option value="yearly">Yearly</option>
            </select>
          </label>
          <label>
            Next due date
            <input name="date" type="date" required />
          </label>
          <button className="button primary full">Save schedule</button>
        </form>
      </Dialog>
    </div>
  );
}
export function Accounts({ onTransfer }: { onTransfer: () => void }) {
  const { l, save, setNotice } = useActions();
  const [editing, setEditing] = useState<string | null>(null);
  return (
    <div className="stack">
      <div className="accounts-grid">
        {l.accounts.map((a) => (
          <button
            className="account-card panel"
            key={a.id}
            onClick={() => setEditing(a.id)}
          >
            <div className="account-card-top">
              <span
                className="category-icon"
                style={{ color: a.color, background: `${a.color}18` }}
              >
                <Wallet size={24} aria-hidden />
              </span>
              <span className="kind-label">{a.kind}</span>
            </div>
            <h2>{a.name}</h2>
            <strong className="account-balance">
              {moneyText(balance(a, l.transactions), l.settings.locale)}
            </strong>
            <span className="muted">Current balance</span>
          </button>
        ))}
        <button className="new-account" onClick={() => setEditing("new")}>
          <Plus size={28} aria-hidden />
          <strong>Add an account</strong>
          <span>Bank, wallet, or cash</span>
        </button>
      </div>
      <div className="panel transfer-panel">
        <span className="metric-icon income">
          <ArrowLeftRight size={24} aria-hidden />
        </span>
        <div className="grow">
          <h2>Moving money between accounts?</h2>
          <p className="muted">
            Transfers update both balances without counting as spending or
            income.
          </p>
        </div>
        <button className="button secondary" onClick={onTransfer}>
          Make a transfer
        </button>
      </div>
      <Dialog
        open={editing !== null}
        onOpenChange={(v) => {
          if (!v) setEditing(null);
        }}
        title={editing === "new" ? "Add an account" : "Edit account"}
      >
        {editing &&
          (() => {
            const a = l.accounts.find((x) => x.id === editing);
            return (
              <form
                className="form-grid"
                onSubmit={async (e) => {
                  e.preventDefault();
                  const f = new FormData(e.currentTarget);
                  try {
                    const value = AccountSchema.parse({
                      id: a?.id ?? crypto.randomUUID(),
                      name: f.get("name"),
                      kind: f.get("kind"),
                      openingMinor: Number(f.get("opening")),
                      color: a?.color ?? "#185B46",
                    });
                    await save({
                      ...l,
                      accounts: [
                        ...l.accounts.filter((x) => x.id !== value.id),
                        value,
                      ],
                    });
                    setEditing(null);
                  } catch {
                    setNotice(
                      "Enter a name and a valid whole VND opening balance.",
                    );
                  }
                }}
              >
                <label className="full">
                  Account name
                  <input
                    name="name"
                    maxLength={80}
                    defaultValue={a?.name}
                    required
                  />
                </label>
                <label>
                  Type
                  <select name="kind" defaultValue={a?.kind ?? "bank"}>
                    <option value="bank">Bank</option>
                    <option value="cash">Cash</option>
                    <option value="wallet">E-wallet</option>
                  </select>
                </label>
                <label>
                  Opening balance (VND)
                  <input
                    type="number"
                    step="1"
                    name="opening"
                    defaultValue={a?.openingMinor ?? 0}
                    required
                  />
                </label>
                <p className="helper full">
                  The opening balance is before the first tracked transaction.
                </p>
                <button className="button primary full">Save account</button>
                {a && (
                  <button
                    type="button"
                    className="button danger full"
                    onClick={() => {
                      if (
                        l.accounts.length === 1 ||
                        l.transactions.some(
                          (t) =>
                            t.accountId === a.id ||
                            t.destinationAccountId === a.id,
                        ) ||
                        l.recurring.some((r) => r.accountId === a.id)
                      ) {
                        setNotice(
                          "Keep at least one account. Accounts used by transactions or schedules cannot be removed.",
                        );
                        return;
                      }
                      if (confirm("Delete this empty account?")) {
                        void save({
                          ...l,
                          accounts: l.accounts.filter((x) => x.id !== a.id),
                        });
                        setEditing(null);
                      }
                    }}
                  >
                    Delete empty account
                  </button>
                )}
              </form>
            );
          })()}
      </Dialog>
    </div>
  );
}
function download(content: string, name: string, type = "application/json") {
  const url = URL.createObjectURL(new Blob([content], { type }));
  const a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
export function SettingsPanel() {
  const { l, mode, save, create, lock, commit, setNotice, init } = useActions();
  const [dialog, setDialog] = useState<
      "backup" | "restore" | "vault" | "category" | "rule" | null
    >(null),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  async function importCsv(file: File) {
    if (file.size > 5000000) throw Error("CSV must be under 5 MB");
    const { data, errors } = Papa.parse<Record<string, string>>(
      await file.text(),
      { header: true, skipEmptyLines: true },
    );
    if (errors.length) throw Error("CSV format is invalid");
    const imported = importRows(data, l, () => crypto.randomUUID());
    await commit(imported.ledger);
    setNotice(`${imported.count} transactions imported. Duplicates skipped.`);
  }
  return (
    <div className="settings-grid">
      <section className="panel">
        <h2>Your workspace</h2>
        <div className="setting-row">
          <div>
            <strong>Appearance</strong>
            <p>Choose a comfortable color theme.</p>
          </div>
          <select
            aria-label="Appearance"
            value={l.settings.theme}
            onChange={(e) =>
              void save({
                ...l,
                settings: {
                  ...l.settings,
                  theme: e.target.value as "light" | "dark",
                },
              })
            }
          >
            <option value="light">Light</option>
            <option value="dark">Dark</option>
          </select>
        </div>
        <div className="setting-row">
          <div>
            <strong>Language</strong>
            <p>Navigation and number formatting.</p>
          </div>
          <select
            aria-label="Language"
            value={l.settings.locale}
            onChange={(e) =>
              void save({
                ...l,
                settings: {
                  ...l.settings,
                  locale: e.target.value as "en" | "vi",
                },
              })
            }
          >
            <option value="en">English</option>
            <option value="vi">Tiếng Việt</option>
          </select>
        </div>
        <p className="helper">
          Core navigation and transaction fields are translated. Detailed setup
          guidance is currently in English.
        </p>
        <div className="setting-row">
          <div>
            <strong>Currency</strong>
            <p>Whole Vietnamese đồng. No exchange-rate estimates.</p>
          </div>
          <span>VND</span>
        </div>
      </section>
      <section className="panel">
        <h2>Security & backups</h2>
        {mode === "demo" && (
          <button
            className="text-button"
            onClick={() =>
              void lock()
                .then(init)
                .catch((e) => setNotice(String(e)))
            }
          >
            Exit demo
          </button>
        )}
        <p className="muted">
          {mode === "demo"
            ? "Demo data exists in memory. Create a vault to keep changes."
            : "Your encrypted vault is stored in this browser. There is no cloud copy."}
        </p>
        <div className="settings-actions">
          {mode === "demo" ? (
            <button
              className="button primary"
              onClick={() => setDialog("vault")}
            >
              <ShieldCheck size={18} aria-hidden />
              Create a vault
            </button>
          ) : (
            <button
              className="button secondary"
              onClick={() => void lock().catch((e) => setNotice(String(e)))}
            >
              <LockKeyhole size={18} aria-hidden />
              Lock now
            </button>
          )}
          <button
            className="button secondary"
            onClick={() => setDialog("backup")}
          >
            <Download size={18} aria-hidden />
            Encrypted backup
          </button>
          <button
            className="button secondary"
            onClick={() => setDialog("restore")}
          >
            <Upload size={18} aria-hidden />
            Restore backup
          </button>
        </div>
        <p className="helper">
          Auto-lock: 5 minutes idle, or 1 minute in the background. Keep a
          backup: clearing browser data removes the vault.
        </p>
      </section>
      <section className="panel">
        <div className="section-head">
          <h2>Categories</h2>
          <button
            className="button secondary"
            onClick={() => setDialog("category")}
          >
            <Plus size={17} aria-hidden />
            Add
          </button>
        </div>
        <div className="category-tags">
          {l.categories.map((c) => (
            <span key={c.id}>
              <Tag size={14} aria-hidden />
              {c.name}
              <button
                aria-label={`Remove ${c.name}`}
                onClick={() => {
                  if (
                    l.transactions.some((t) => t.categoryId === c.id) ||
                    l.budgets.some((b) => b.categoryId === c.id) ||
                    l.recurring.some((r) => r.categoryId === c.id) ||
                    l.rules.some((r) => r.categoryId === c.id)
                  ) {
                    setNotice(
                      "This category is in use. Keep it to preserve your records.",
                    );
                    return;
                  }
                  if (confirm(`Remove ${c.name}?`))
                    void save({
                      ...l,
                      categories: l.categories.filter((x) => x.id !== c.id),
                    });
                }}
              >
                <Trash2 size={14} />
              </button>
            </span>
          ))}
        </div>
      </section>
      <section className="panel">
        <div className="section-head">
          <h2>Categorization rules</h2>
          <button
            className="button secondary"
            onClick={() => setDialog("rule")}
          >
            <Plus size={17} aria-hidden />
            Add rule
          </button>
        </div>
        <p className="muted">
          Match a merchant keyword locally when reviewing captures.
        </p>
        {l.rules.map((r) => (
          <div className="setting-row" key={r.id}>
            <span>
              {r.keyword} →{" "}
              {l.categories.find((c) => c.id === r.categoryId)?.name}
            </span>
            <button
              className="icon-button"
              aria-label={`Remove rule ${r.keyword}`}
              onClick={() =>
                void save({ ...l, rules: l.rules.filter((x) => x.id !== r.id) })
              }
            >
              <Trash2 size={18} />
            </button>
          </div>
        ))}
      </section>
      <section className="panel full">
        <h2>Take your records with you</h2>
        <p className="muted">
          CSV is readable and unencrypted. Export only where you trust the
          device.
        </p>
        <div className="settings-actions">
          <button
            className="button secondary"
            onClick={() => {
              download(
                Papa.unparse(
                  {
                    fields: csvFields,
                    data: csvRows(l),
                  },
                  { escapeFormulae: true },
                ),
                "smart-expense.csv",
                "text/csv",
              );
            }}
          >
            Export CSV
          </button>
          <label className="button secondary file-label">
            Import CSV
            <input
              type="file"
              accept=".csv"
              disabled={busy}
              onChange={async (e) => {
                const f = e.target.files?.[0];
                if (!f) return;
                setBusy(true);
                try {
                  await importCsv(f);
                } catch (e) {
                  setNotice(
                    e instanceof Error ? e.message : "CSV import failed",
                  );
                } finally {
                  setBusy(false);
                  e.target.value = "";
                }
              }}
            />
          </label>
        </div>
        <p className="helper">
          Import with account and category names that already exist in your
          workspace. Export a CSV to see the template. Imports are atomic;
          duplicates are skipped.
        </p>
        <p className="helper">
          Create any missing accounts or categories before importing.
        </p>
      </section>
      <div className="soft-note full">
        <Check size={20} aria-hidden />
        No sign-in, no trackers, no remote OCR. Each device is independent. Use
        encrypted backups to transfer records.
      </div>
      <Dialog
        open={dialog !== null}
        onOpenChange={(v) => {
          if (!v) {
            setDialog(null);
            setError("");
          }
        }}
        title={
          dialog === "backup"
            ? "Create encrypted backup"
            : dialog === "restore"
              ? "Restore encrypted backup"
              : dialog === "vault"
                ? "Create a private vault"
                : dialog === "category"
                  ? "Add a category"
                  : "Add a categorization rule"
        }
      >
        <form
          className="form-grid"
          onSubmit={async (e) => {
            e.preventDefault();
            const f = new FormData(e.currentTarget);
            setBusy(true);
            setError("");
            try {
              if (dialog === "category") {
                const c = CategorySchema.parse({
                  id: crypto.randomUUID(),
                  name: f.get("name"),
                  color: f.get("color"),
                  icon: "CircleDot",
                });
                await commit({ ...l, categories: [...l.categories, c] });
              } else if (dialog === "rule") {
                await commit({
                  ...l,
                  rules: [
                    {
                      id: crypto.randomUUID(),
                      keyword: String(f.get("name")).trim(),
                      categoryId: String(f.get("category")),
                    },
                    ...l.rules,
                  ],
                });
              } else {
                const p = String(f.get("password"));
                if (dialog === "vault") {
                  if (p !== f.get("confirm"))
                    throw Error("Passphrases do not match");
                  await create(p, f.get("samples") === "on");
                } else if (dialog === "backup") {
                  download(
                    JSON.stringify(await exportBackup(l, p)),
                    "smart-expense-backup.json",
                  );
                } else {
                  const file = f.get("file") as File;
                  if (!file.size || file.size > 50000000)
                    throw Error("Choose a backup under 50 MB");
                  const restored = LedgerSchema.parse(
                    await unseal(JSON.parse(await file.text()), p),
                  );
                  if (
                    !confirm(
                      "Replace all current records with this backup? Export a backup first if you need to keep them.",
                    )
                  )
                    return;
                  await commit(restored);
                }
              }
              setDialog(null);
              setNotice("Done.");
            } catch (e) {
              setError(
                e instanceof Error
                  ? e.message
                  : "Operation failed. Check your file and passphrase.",
              );
            } finally {
              setBusy(false);
            }
          }}
        >
          {dialog === "category" || dialog === "rule" ? (
            <>
              <label className="full">
                {dialog === "category" ? "Category name" : "Merchant keyword"}
                <input name="name" required maxLength={60} />
              </label>
              {dialog === "category" ? (
                <label className="full">
                  Color
                  <input name="color" type="color" defaultValue="#5277AC" />
                </label>
              ) : (
                <label className="full">
                  Category
                  <select name="category">
                    {l.categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </label>
              )}
            </>
          ) : (
            <>
              <label className="full">
                {dialog === "restore"
                  ? "Backup passphrase"
                  : "Passphrase (at least 10 characters)"}
                <input
                  type="password"
                  name="password"
                  required
                  minLength={10}
                  autoComplete={
                    dialog === "restore" ? "current-password" : "new-password"
                  }
                />
              </label>
              {dialog === "vault" && (
                <>
                  <label className="full">
                    Confirm passphrase
                    <input
                      name="confirm"
                      type="password"
                      required
                      autoComplete="new-password"
                    />
                  </label>
                  <label className="checkbox full">
                    <input name="samples" type="checkbox" />
                    Keep current demo data
                  </label>
                  <p className="helper full">
                    There is no password recovery. Save your passphrase safely.
                  </p>
                </>
              )}
              {dialog === "restore" && (
                <label className="full">
                  Backup file
                  <input name="file" type="file" required accept=".json" />
                </label>
              )}
            </>
          )}
          {error && (
            <p role="alert" className="field-error full">
              {error}
            </p>
          )}
          <button className="button primary full" disabled={busy}>
            {busy
              ? "Working…"
              : dialog === "backup"
                ? "Download backup"
                : dialog === "restore"
                  ? "Restore backup"
                  : dialog === "vault"
                    ? "Create vault"
                    : "Save"}
          </button>
        </form>
      </Dialog>
    </div>
  );
}
