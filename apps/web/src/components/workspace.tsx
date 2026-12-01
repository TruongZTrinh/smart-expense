"use client";
import { useEffect, useState } from "react";
import {
  LayoutDashboard,
  ArrowLeftRight,
  ScanLine,
  ChartNoAxesCombined,
  Wallet,
  Settings,
  Plus,
  ShieldCheck,
  Leaf,
  ChevronDown,
  ArrowDownLeft,
  ArrowUpRight,
  Search,
  Sun,
  Moon,
  LockKeyhole,
  Utensils,
  ShoppingBag,
  Car,
  House,
  Repeat,
  Briefcase,
  CircleDot,
  ChevronRight,
} from "lucide-react";
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from "recharts";
import { motion, MotionConfig } from "motion/react";
import {
  monthOf,
  vietnamDate,
  balance,
  totals,
  categorySpend,
  moneyText,
  translator,
  type Transaction,
  type CaptureDraft,
} from "@expense/core";
import { useLedger } from "../lib/store";
import { Dialog } from "./ui/dialog";
import { TransactionForm } from "./transaction-form";
import { Capture } from "./capture";
import { Accounts, Reports, SettingsPanel } from "./panels";
const nav = [
  ["overview", LayoutDashboard],
  ["transactions", ArrowLeftRight],
  ["capture", ScanLine],
  ["reports", ChartNoAxesCombined],
  ["accounts", Wallet],
  ["settings", Settings],
] as const;
export const categoryIcons: Record<string, typeof Utensils> = {
  Utensils,
  ShoppingBag,
  Car,
  House,
  Repeat,
  Briefcase,
  CircleDot,
};
export function Workspace() {
  const state = useLedger();
  const { ledger: l, mode, notice, setNotice } = state;
  const [page, setPage] = useState("overview"),
    [month, setMonth] = useState(""),
    [query, setQuery] = useState(""),
    [filter, setFilter] = useState("all"),
    [account, setAccount] = useState("all"),
    [category, setCategory] = useState("all"),
    [limit, setLimit] = useState(50);
  const [form, setForm] = useState<{
    existing?: Transaction;
    draft?: CaptureDraft;
    onSaved?: () => void;
  } | null>(null);
  useEffect(() => {
    void state.init();
    setMonth(monthOf(new Date().toISOString()));
    const hash = () => {
      const p = location.hash.slice(1);
      if (p === "main") return;
      setPage(nav.some(([key]) => key === p) ? p : "overview");
    };
    hash();
    window.addEventListener("hashchange", hash);
    if ("serviceWorker" in navigator && process.env.NODE_ENV === "production")
      void navigator.serviceWorker.register("/sw.js");
    return () => window.removeEventListener("hashchange", hash);
  }, []);
  useEffect(() => {
    if (!l) return;
    document.documentElement.dataset.theme = l.settings.theme;
    document.documentElement.lang = l.settings.locale;
  }, [l?.settings]);
  useEffect(() => {
    if (mode !== "vault") return;
    let timer: ReturnType<typeof setTimeout>;
    const reset = () => {
      clearTimeout(timer);
      timer = setTimeout(
        () => {
          void state.lock().catch((e) => setNotice(String(e)));
        },
        5 * 60 * 1000,
      );
    };
    const hidden = () => {
      if (document.hidden) {
        clearTimeout(timer);
        timer = setTimeout(
          () => void state.lock().catch((e) => setNotice(String(e))),
          60000,
        );
      } else reset();
    };
    reset();
    window.addEventListener("pointerdown", reset);
    window.addEventListener("keydown", reset);
    document.addEventListener("visibilitychange", hidden);
    return () => {
      clearTimeout(timer);
      window.removeEventListener("pointerdown", reset);
      window.removeEventListener("keydown", reset);
      document.removeEventListener("visibilitychange", hidden);
    };
  }, [mode]);
  useEffect(() => {
    if (l) document.getElementById("main")?.focus({ preventScroll: true });
  }, [page]);
  if (!l) return <Gate />;
  const tr = translator(l.settings.locale),
    money = (v: number) => moneyText(v, l.settings.locale),
    summary = totals(l.transactions, month),
    total = l.accounts.reduce((n, a) => n + balance(a, l.transactions), 0),
    remaining = l.settings.monthlyBudget - summary.expense;
  const rows = l.transactions
    .filter(
      (t) =>
        !t.deletedAt &&
        monthOf(t.occurredAt) === month &&
        (filter === "all" ||
          (filter === "pending"
            ? t.status === "pending"
            : t.type === filter)) &&
        (account === "all" ||
          t.accountId === account ||
          t.destinationAccountId === account) &&
        (category === "all" || t.categoryId === category) &&
        `${t.title} ${t.note ?? ""}`
          .toLowerCase()
          .includes(query.toLowerCase()),
    )
    .sort((a, b) => b.occurredAt.localeCompare(a.occurredAt));
  const chart = Array.from(
    {
      length:
        new Date(
          Number(month.slice(0, 4)),
          Number(month.slice(5)),
          0,
        ).getDate() || 30,
    },
    (_, i) => ({
      day: i + 1,
      expense: l.transactions
        .filter(
          (t) =>
            t.status === "confirmed" &&
            !t.deletedAt &&
            t.type === "expense" &&
            monthOf(t.occurredAt) === month &&
            Number(vietnamDate(t.occurredAt).slice(8, 10)) <= i + 1,
        )
        .reduce((n, t) => n + t.amountMinor, 0),
    }),
  );
  const pendingCount = l.transactions.filter(
    (t) =>
      !t.deletedAt && t.status === "pending" && monthOf(t.occurredAt) === month,
  ).length;
  const cats = l.categories
    .map((c) => ({ ...c, value: categorySpend(l.transactions, c.id, month) }))
    .filter((c) => c.value > 0)
    .sort((a, b) => b.value - a.value);
  return (
    <MotionConfig reducedMotion="user">
      <div className="app-shell">
        <a href="#main" className="skip-link">
          Skip to content
        </a>
        <aside className="sidebar">
          <a href="#overview" className="brand">
            <span className="brand-mark">
              <Leaf aria-hidden size={23} />
            </span>
            SmartExpense<span className="brand-dot">.</span>
          </a>
          <div className="workspace-label">Personal workspace</div>
          <nav aria-label="Main navigation">
            {nav.map(([key, Icon]) => (
              <a
                key={key}
                href={`#${key}`}
                aria-current={page === key ? "page" : undefined}
                aria-label={tr(key)}
                className={page === key ? "nav-link active" : "nav-link"}
              >
                <Icon size={20} aria-hidden />
                <span>{tr(key)}</span>
                {key === "capture" && <span className="new-label">Local</span>}
              </a>
            ))}
          </nav>
          <div className="privacy-note">
            <ShieldCheck size={24} aria-hidden />
            <strong>{tr("offline")}</strong>
            <p>{tr("local")}</p>
          </div>
          <div className="sidebar-footer">
            <span className="avatar">You</span>
            <div>
              <strong>Personal vault</strong>
              <small>
                {mode === "demo"
                  ? "In-memory demo"
                  : "Encrypted on this device"}
              </small>
            </div>
            <button
              className="icon-button"
              aria-label={tr("lock")}
              onClick={() =>
                mode === "demo"
                  ? setNotice(
                      "Create a vault in Settings to save your records.",
                    )
                  : void state.lock().catch((e) => setNotice(String(e)))
              }
            >
              <LockKeyhole size={18} />
            </button>
          </div>
        </aside>
        <div className="main-column">
          <header className="topbar">
            <span className="breadcrumb">
              <span className="breadcrumb-root">Workspace</span>{" "}
              <ChevronRight size={14} aria-hidden />{" "}
              <strong>{tr(page as Parameters<typeof tr>[0])}</strong>
            </span>
            <div className="top-actions">
              <a
                href="#settings"
                className="icon-button mobile-only"
                aria-label="Settings"
              >
                <Settings size={19} />
              </a>
              <span
                className="local-indicator"
                aria-label="Stored on this device"
              >
                <ShieldCheck size={15} aria-hidden /> Local storage
              </span>
              <button
                className="icon-button"
                aria-label="Toggle color theme"
                aria-pressed={l.settings.theme === "dark"}
                onClick={() =>
                  void state
                    .commit({
                      ...l,
                      settings: {
                        ...l.settings,
                        theme: l.settings.theme === "light" ? "dark" : "light",
                      },
                    })
                    .catch((e) => setNotice(String(e)))
                }
              >
                {l.settings.theme === "light" ? (
                  <Moon size={19} />
                ) : (
                  <Sun size={19} />
                )}
              </button>
            </div>
          </header>
          <main id="main" tabIndex={-1}>
            <div className="page-heading">
              <div>
                <p className="eyebrow">
                  {mode === "demo"
                    ? tr("demo")
                    : new Intl.DateTimeFormat(l.settings.locale, {
                        weekday: "long",
                        month: "long",
                        day: "numeric",
                      }).format(new Date())}
                </p>
                <h1>
                  {page === "overview"
                    ? tr("welcome")
                    : tr(page as Parameters<typeof tr>[0])}
                </h1>
                <p className="muted">
                  {page === "overview"
                    ? tr("subtitle")
                    : page === "transactions"
                      ? "Every little transaction, in one place."
                      : page === "capture"
                        ? "Less typing. More time for everything else."
                        : page === "reports"
                          ? "Know where it goes. Make room for what matters."
                          : page === "accounts"
                            ? "A clear picture across your everyday accounts."
                            : "Make this space yours."}
                </p>
              </div>
              <button className="button primary" onClick={() => setForm({})}>
                <Plus size={19} aria-hidden />
                {tr("add")}
              </button>
            </div>
            {notice && (
              <div className="notice" role="status">
                {notice}
                <button className="text-button" onClick={() => setNotice("")}>
                  Dismiss
                </button>
              </div>
            )}
            {(page === "overview" ||
              page === "transactions" ||
              page === "reports") && (
              <div className="period-row">
                <div className="period-context">
                  <span>{tr(page as Parameters<typeof tr>[0])}</span>
                  <span className="muted">
                    {new Intl.DateTimeFormat(l.settings.locale, {
                      month: "long",
                      year: "numeric",
                    }).format(
                      new Date(
                        `${month || monthOf(new Date().toISOString())}-01T12:00:00`,
                      ),
                    )}
                  </span>
                </div>
                <label className="month-input">
                  <input
                    type="month"
                    aria-label="Report month"
                    value={month}
                    onChange={(e) => {
                      if (e.target.value) setMonth(e.target.value);
                    }}
                  />
                  <ChevronDown size={16} aria-hidden />
                </label>
              </div>
            )}
            {page === "overview" && (
              <>
                {pendingCount > 0 && (
                  <a
                    href="#transactions"
                    className="review-callout"
                    onClick={() => {
                      setFilter("pending");
                      setQuery("");
                      setAccount("all");
                      setCategory("all");
                    }}
                  >
                    <span className="review-icon">
                      <ScanLine size={20} aria-hidden />
                    </span>
                    <span className="grow">
                      <strong>
                        {pendingCount}{" "}
                        {pendingCount === 1
                          ? "transaction needs"
                          : "transactions need"}{" "}
                        your review
                      </strong>
                      <span>
                        Confirm captured details before they affect your
                        balance.
                      </span>
                    </span>
                    <ChevronRight size={20} aria-hidden />
                  </a>
                )}
                <section className="summary-grid" aria-label="Monthly summary">
                  <div className="balance-panel">
                    <div className="balance-top">
                      <span>{tr("balance")}</span>
                      <Wallet size={22} aria-hidden />
                    </div>
                    <strong className="balance-number">{money(total)}</strong>
                    <div className="balance-bottom">
                      <span>Across {l.accounts.length} accounts</span>
                      <a href="#accounts">
                        Manage accounts <ChevronRight size={15} aria-hidden />
                      </a>
                    </div>
                  </div>
                  <div className="metric-panel">
                    <span className="metric-icon income">
                      <ArrowDownLeft size={20} aria-hidden />
                    </span>
                    <span className="muted">{tr("income")}</span>
                    <strong>{money(summary.income)}</strong>
                    <small>Selected month</small>
                  </div>
                  <div className="metric-panel">
                    <span className="metric-icon expense">
                      <ArrowUpRight size={20} aria-hidden />
                    </span>
                    <span className="muted">{tr("expense")}</span>
                    <strong>{money(summary.expense)}</strong>
                    <small>Selected month</small>
                  </div>
                </section>
                <div className="overview-grid">
                  <section className="panel spending-panel">
                    <div className="section-head">
                      <div>
                        <h2>{tr("spending")}</h2>
                        <p className="muted">
                          Confirmed expenses, added up through the month
                        </p>
                      </div>
                      <span className="chart-key">
                        <i />
                        Cumulative expenses
                      </span>
                    </div>
                    <div className="chart-summary">
                      <strong>{money(summary.expense)}</strong>
                      <span className="muted">
                        of {money(l.settings.monthlyBudget)} budget
                      </span>
                    </div>
                    <div
                      className="chart"
                      role="img"
                      aria-label={`Cumulative expenses for ${month}: ${money(summary.expense)}`}
                    >
                      <ResponsiveContainer
                        width="100%"
                        height="100%"
                        initialDimension={{ width: 500, height: 190 }}
                      >
                        <AreaChart
                          data={chart}
                          margin={{ top: 15, right: 12, left: 0, bottom: 0 }}
                        >
                          <defs>
                            <linearGradient
                              id="spend-fill"
                              x1="0"
                              y1="0"
                              x2="0"
                              y2="1"
                            >
                              <stop
                                offset="0%"
                                stopColor="var(--accent)"
                                stopOpacity={0.22}
                              />
                              <stop
                                offset="100%"
                                stopColor="var(--accent)"
                                stopOpacity={0}
                              />
                            </linearGradient>
                          </defs>
                          <CartesianGrid
                            stroke="var(--border)"
                            vertical={false}
                          />
                          <YAxis
                            width={48}
                            tickLine={false}
                            axisLine={false}
                            tick={{ fill: "var(--muted)", fontSize: 11 }}
                            tickFormatter={(v: number) =>
                              new Intl.NumberFormat(l.settings.locale, {
                                notation: "compact",
                                maximumFractionDigits: 1,
                              }).format(v)
                            }
                          />
                          <XAxis
                            dataKey="day"
                            tickLine={false}
                            axisLine={false}
                            minTickGap={30}
                            tick={{ fill: "var(--muted)", fontSize: 12 }}
                          />
                          <Tooltip
                            formatter={(v) => money(Number(v))}
                            labelFormatter={(v) => `Day ${v}`}
                            contentStyle={{
                              background: "var(--surface)",
                              border: "1px solid var(--border)",
                              borderRadius: 10,
                            }}
                          />
                          <Area
                            type="monotone"
                            dataKey="expense"
                            name="Expenses"
                            stroke="var(--accent)"
                            fill="url(#spend-fill)"
                            strokeWidth={2.5}
                            isAnimationActive={false}
                          />
                        </AreaChart>
                      </ResponsiveContainer>
                    </div>
                    <details className="chart-data">
                      <summary>View daily spending data (VND)</summary>
                      <div className="table-scroll">
                        <table>
                          <caption className="sr-only">
                            Cumulative confirmed expenses by day, VND
                          </caption>
                          <thead>
                            <tr>
                              <th scope="col">Day</th>
                              <th scope="col">Cumulative expenses</th>
                            </tr>
                          </thead>
                          <tbody>
                            {chart.map((point) => (
                              <tr key={point.day}>
                                <th scope="row">{point.day}</th>
                                <td>{money(point.expense)}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                      </div>
                    </details>
                  </section>
                  <section className="panel budget-panel">
                    <div className="section-head">
                      <h2>{tr("budget")}</h2>
                      <a href="#reports" className="text-button">
                        Edit
                      </a>
                    </div>
                    <div
                      className="budget-ring"
                      style={{
                        background: `conic-gradient(var(--accent) ${Math.min(100, (summary.expense / l.settings.monthlyBudget) * 100)}%, var(--soft) 0)`,
                      }}
                    >
                      <div>
                        <strong>
                          {Math.round(
                            (summary.expense / l.settings.monthlyBudget) * 100,
                          )}
                          <span>%</span>
                        </strong>
                        <small>of budget used</small>
                      </div>
                    </div>
                    <div className="remaining">
                      <strong>{money(remaining)}</strong>
                      <span className="muted">
                        {remaining >= 0 ? tr("remaining") : "over budget"}
                      </span>
                    </div>
                    <div className="budget-caption">
                      {remaining >= 0
                        ? "Confirmed spending against your monthly limit."
                        : "Review your budget or adjust spending."}
                    </div>
                  </section>
                </div>
                <div className="overview-grid lower-grid">
                  <section className="panel ledger-panel">
                    <div className="section-head">
                      <h2>{tr("recent")}</h2>
                      <a href="#transactions" className="text-button">
                        View all <ChevronRight size={15} aria-hidden />
                      </a>
                    </div>
                    <TransactionList
                      rows={rows.slice(0, 5)}
                      onEdit={(existing) => setForm({ existing })}
                    />
                  </section>
                  <section className="panel">
                    <div className="section-head">
                      <h2>Where it goes</h2>
                      <a
                        href="#reports"
                        className="icon-button"
                        aria-label="View category report"
                      >
                        <ChevronRight size={18} />
                      </a>
                    </div>
                    <div className="category-list">
                      {cats.slice(0, 4).map((c) => {
                        const Icon = categoryIcons[c.icon] ?? CircleDot;
                        return (
                          <div className="category-row" key={c.id}>
                            <span
                              className="category-icon"
                              style={{
                                color: c.color,
                                background: `${c.color}18`,
                              }}
                            >
                              <Icon size={19} aria-hidden />
                            </span>
                            <div>
                              <div className="category-title">
                                <strong>{c.name}</strong>
                                <span>
                                  {Math.round(
                                    (c.value / (summary.expense || 1)) * 100,
                                  )}
                                  %
                                </span>
                              </div>
                              <div className="progress">
                                <span
                                  style={{
                                    width: `${(c.value / (summary.expense || 1)) * 100}%`,
                                    background: c.color,
                                  }}
                                />
                              </div>
                            </div>
                          </div>
                        );
                      })}
                      {!cats.length && (
                        <p className="muted">
                          Add an expense to see the breakdown.
                        </p>
                      )}
                    </div>
                    <a href="#capture" className="capture-prompt">
                      <ScanLine size={23} aria-hidden />
                      <div>
                        <strong>Skip the typing</strong>
                        <span>Turn a screenshot into a transaction</span>
                      </div>
                      <ChevronRight size={18} aria-hidden />
                    </a>
                  </section>
                </div>
              </>
            )}
            {page === "transactions" && (
              <section className="panel">
                <div className="filters">
                  <label className="search">
                    <Search size={18} aria-hidden />
                    <input
                      aria-label="Search transactions"
                      name="transaction-search"
                      autoComplete="off"
                      placeholder={tr("search")}
                      value={query}
                      onChange={(e) => {
                        setQuery(e.target.value);
                        setLimit(50);
                      }}
                    />
                  </label>
                  <select
                    aria-label="Transaction type"
                    value={filter}
                    onChange={(e) => setFilter(e.target.value)}
                  >
                    <option value="all">{tr("all")}</option>
                    <option value="expense">{tr("expense")}</option>
                    <option value="income">{tr("income")}</option>
                    <option value="transfer">{tr("transfer")}</option>
                    <option value="pending">Pending review</option>
                  </select>
                  <select
                    aria-label="Account filter"
                    value={account}
                    onChange={(e) => setAccount(e.target.value)}
                  >
                    <option value="all">All accounts</option>
                    {l.accounts.map((a) => (
                      <option key={a.id} value={a.id}>
                        {a.name}
                      </option>
                    ))}
                  </select>
                  <select
                    aria-label="Category filter"
                    value={category}
                    onChange={(e) => setCategory(e.target.value)}
                  >
                    <option value="all">All categories</option>
                    {l.categories.map((c) => (
                      <option key={c.id} value={c.id}>
                        {c.name}
                      </option>
                    ))}
                  </select>
                </div>
                <div className="section-head">
                  <h2 aria-live="polite">{rows.length} transactions</h2>
                  <span className="muted">Select a transaction to edit</span>
                </div>
                <TransactionList
                  rows={rows.slice(0, limit)}
                  onEdit={(existing) => setForm({ existing })}
                />
                {rows.length > limit && (
                  <button
                    className="button secondary"
                    onClick={() => setLimit(limit + 50)}
                  >
                    Show more
                  </button>
                )}
              </section>
            )}
            {page === "capture" && (
              <Capture
                onDraft={(draft, onSaved) => setForm({ draft, onSaved })}
              />
            )}
            {page === "reports" && <Reports month={month} />}
            {page === "accounts" && (
              <Accounts
                onTransfer={() =>
                  setForm({
                    draft: {
                      title: "Account transfer",
                      type: "transfer",
                      warnings: [],
                    },
                  })
                }
              />
            )}
            {page === "settings" && <SettingsPanel />}
            <footer className="content-footer">
              <span>
                <Leaf size={14} aria-hidden />
                Small habits. A clearer tomorrow.
              </span>
              <span>
                {mode === "demo"
                  ? "Demo changes are not saved"
                  : "Encrypted locally · No cloud sync"}
              </span>
            </footer>
          </main>
        </div>
        <nav className="mobile-nav" aria-label="Mobile navigation">
          {nav.slice(0, 5).map(([key, Icon]) => (
            <a
              href={`#${key}`}
              key={key}
              aria-current={page === key ? "page" : undefined}
            >
              <Icon size={21} aria-hidden />
              <span>{key === "capture" ? "Scan" : tr(key)}</span>
            </a>
          ))}
        </nav>
        <Dialog
          open={form !== null}
          onOpenChange={(v) => {
            if (!v) setForm(null);
          }}
          title={
            form?.existing
              ? "Edit transaction"
              : form?.draft
                ? tr("review")
                : tr("add")
          }
        >
          {form && <TransactionForm {...form} done={() => setForm(null)} />}
          {form?.existing && (
            <button
              className="button danger delete-button"
              onClick={async () => {
                if (
                  !confirm(
                    "Delete this transaction? Your account balance will be updated.",
                  )
                )
                  return;
                try {
                  await state.commit({
                    ...l,
                    transactions: l.transactions.map((t) =>
                      t.id === form.existing!.id
                        ? {
                            ...t,
                            deletedAt: new Date().toISOString(),
                            version: t.version + 1,
                          }
                        : t,
                    ),
                  });
                  setForm(null);
                } catch (e) {
                  setNotice(String(e));
                }
              }}
            >
              Delete transaction
            </button>
          )}
        </Dialog>
      </div>
    </MotionConfig>
  );
}
export function TransactionList({
  rows,
  onEdit,
}: {
  rows: Transaction[];
  onEdit: (t: Transaction) => void;
}) {
  const l = useLedger((s) => s.ledger)!;
  if (!rows.length)
    return (
      <div className="empty-state">
        <ArrowLeftRight size={30} aria-hidden />
        <h3>
          {l.transactions.some((t) => !t.deletedAt)
            ? "No matching transactions"
            : "No transactions yet"}
        </h3>
        <p>Try another filter, add a transaction, or use Smart Capture.</p>
        <a className="button secondary" href="#capture">
          Open Smart Capture
        </a>
      </div>
    );
  return (
    <div className="transaction-list">
      {rows.map((t) => {
        const c = l.categories.find((c) => c.id === t.categoryId),
          Icon = categoryIcons[c?.icon ?? ""] ?? ArrowLeftRight;
        return (
          <button
            className="transaction-row"
            key={t.id}
            onClick={() => onEdit(t)}
          >
            <span
              className="category-icon"
              style={{
                color: c?.color,
                background: c ? `${c.color}18` : undefined,
              }}
            >
              <Icon size={20} aria-hidden />
            </span>
            <span className="transaction-main">
              <strong>{t.title}</strong>
              <small>
                {c?.name ?? "Transfer"} <span>·</span>{" "}
                {l.accounts.find((a) => a.id === t.accountId)?.name}{" "}
                {t.status === "pending" ? "· Review needed" : ""}
              </small>
            </span>
            <span className="transaction-end">
              <strong className={t.type === "income" ? "positive" : ""}>
                {t.type === "income" ? "+" : t.type === "expense" ? "−" : ""}
                {moneyText(t.amountMinor, l.settings.locale)}
              </strong>
              <small>
                {new Intl.DateTimeFormat(l.settings.locale, {
                  month: "short",
                  day: "numeric",
                }).format(new Date(t.occurredAt))}
              </small>
            </span>
          </button>
        );
      })}
    </div>
  );
}
function Gate() {
  const s = useLedger();
  const [password, setPassword] = useState(""),
    [verify, setVerify] = useState(""),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  return (
    <main className="gate">
      <div className="gate-art">
        <span className="gate-logo">
          <Leaf size={40} aria-hidden />
        </span>
        <h1>
          Your money,
          <br />a little clearer.
        </h1>
        <p>
          Less effort tracking.
          <br />
          More confidence living.
        </p>
        <div className="gate-trust">
          <ShieldCheck size={22} aria-hidden />
          <span>Private. Local. Yours.</span>
        </div>
      </div>
      <section className="gate-form">
        <a className="brand" href="#overview">
          SmartExpense<span className="brand-dot">.</span>
        </a>
        <h2>
          {s.mode === "locked"
            ? "Welcome back."
            : "A fresh start for your spending."}
        </h2>
        <p className="muted">
          {s.mode === "locked"
            ? "Unlock the vault stored in this browser."
            : "Create a private vault. Your passphrase encrypts your records and never leaves this device."}
        </p>
        {s.mode === "loading" ? (
          <p role="status">Opening workspace…</p>
        ) : (
          <form
            onSubmit={async (e) => {
              e.preventDefault();
              setError("");
              if (s.mode !== "locked" && password !== verify) {
                setError("Passphrases do not match");
                return;
              }
              setBusy(true);
              try {
                if (s.mode === "locked") await s.open(password);
                else await s.create(password, false);
              } catch (e) {
                setError(
                  e instanceof Error ? e.message : "Unable to open vault",
                );
              } finally {
                setBusy(false);
              }
            }}
          >
            <label>
              Passphrase
              <input
                name="passphrase"
                type="password"
                minLength={10}
                required
                autoComplete={
                  s.mode === "locked" ? "current-password" : "new-password"
                }
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </label>
            {s.mode !== "locked" && (
              <>
                <label>
                  Confirm passphrase
                  <input
                    name="confirm-passphrase"
                    type="password"
                    required
                    autoComplete="new-password"
                    value={verify}
                    onChange={(e) => setVerify(e.target.value)}
                  />
                </label>
                <p className="helper">
                  At least 10 characters. Keep it somewhere safe; there is no
                  password recovery.
                </p>
              </>
            )}
            {error && (
              <p className="field-error" role="alert">
                {error}
              </p>
            )}
            <button disabled={busy} className="button primary full-width">
              {busy
                ? "Unlocking…"
                : s.mode === "locked"
                  ? "Unlock vault"
                  : "Create private vault"}
            </button>
          </form>
        )}
        <div className="gate-divider">or take a look around</div>
        <button className="button secondary full-width" onClick={s.demo}>
          Explore demo workspace
        </button>
        <p className="helper">
          Synthetic sample data. Demo changes stay in memory.
        </p>
        {s.notice && <p role="status">{s.notice}</p>}
      </section>
    </main>
  );
}
