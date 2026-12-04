"use client";
import { useState } from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import {
  categorize,
  documentKinds,
  decodeItems,
  encodeItems,
  duplicate,
  upsert,
  translator,
  type Transaction,
  type CaptureDraft,
} from "@expense/core";
import { useLedger } from "../lib/store";
const schema = z.object({
  type: z.enum(["income", "expense", "transfer"]),
  title: z.string().trim().min(1, "Enter a title").max(120),
  amount: z.coerce
    .number()
    .int()
    .positive("Enter a positive whole VND amount")
    .max(Number.MAX_SAFE_INTEGER),
  accountId: z.string().min(1),
  destinationAccountId: z.string(),
  categoryId: z.string(),
  occurredAt: z.string().min(1),
  note: z.string().max(500),
  provider: z.string(),
  reference: z.string(),
});
type Fields = z.input<typeof schema>;
function localDate(iso?: string) {
  const d = new Date(iso ?? Date.now());
  return new Date(+d - d.getTimezoneOffset() * 60000)
    .toISOString()
    .slice(0, 16);
}
export function TransactionForm({
  existing,
  draft,
  done,
  onSaved,
}: {
  existing?: Transaction;
  draft?: CaptureDraft;
  done: () => void;
  onSaved?: () => void;
}) {
  const { ledger, commit } = useLedger();
  const l = ledger!;
  const tr = translator(l.settings.locale);
  const initialDocument = existing?.document ?? draft?.document;
  const [kind, setKind] = useState(initialDocument?.kind ?? "unknown");
  const [items, setItems] = useState(encodeItems(initialDocument?.items ?? []));
  const [subtotal, setSubtotal] = useState(
    String(initialDocument?.subtotalMinor ?? ""),
  );
  const [tax, setTax] = useState(String(initialDocument?.taxMinor ?? ""));
  const [discount, setDiscount] = useState(
    String(initialDocument?.discountMinor ?? ""),
  );
  const [merchant, setMerchant] = useState(initialDocument?.merchant ?? "");
  const [error, setError] = useState("");
  const [duplicateConfirmed, setDuplicateConfirmed] = useState(false);
  const {
    register,
    handleSubmit,
    watch,
    setValue,
    formState: { errors, isSubmitting },
  } = useForm<Fields, unknown, z.output<typeof schema>>({
    resolver: zodResolver(schema),
    defaultValues: {
      type: existing?.type ?? draft?.type ?? "expense",
      title: existing?.title ?? draft?.title ?? "",
      amount: existing?.amountMinor ?? draft?.amountMinor ?? "",
      accountId: existing?.accountId ?? l.accounts[0].id,
      destinationAccountId: existing?.destinationAccountId ?? "",
      categoryId: existing?.categoryId ?? categorize(draft?.title ?? "", l),
      occurredAt: localDate(existing?.occurredAt ?? draft?.occurredAt),
      note: existing?.note ?? "",
      provider: existing?.provider ?? draft?.provider ?? "",
      reference: existing?.reference ?? draft?.reference ?? "",
    },
  });
  const type = watch("type");
  return (
    <form
      className="form-grid"
      onSubmit={handleSubmit(async (f) => {
        setError("");
        try {
          const now = new Date().toISOString();
          const t: Transaction = {
            id: existing?.id ?? crypto.randomUUID(),
            document: initialDocument
              ? {
                  ...initialDocument,
                  kind,
                  merchant,
                  invoiceNumber: f.reference || undefined,
                  subtotalMinor: subtotal !== "" ? Number(subtotal) : undefined,
                  taxMinor: tax !== "" ? Number(tax) : undefined,
                  discountMinor: discount !== "" ? Number(discount) : undefined,
                  items: decodeItems(items),
                }
              : undefined,
            type: f.type,
            title: f.title,
            amountMinor: f.amount,
            currency: "VND",
            accountId: f.accountId,
            destinationAccountId:
              f.type === "transfer" ? f.destinationAccountId : undefined,
            categoryId: f.type === "transfer" ? undefined : f.categoryId,
            occurredAt: new Date(f.occurredAt).toISOString(),
            note: f.note,
            source:
              existing?.source ??
              draft?.source ??
              (draft?.provider ? "screenshot" : draft ? "text" : "manual"),
            provider: f.provider || undefined,
            reference: f.reference || undefined,
            status: "confirmed",
            createdAt: existing?.createdAt ?? now,
            updatedAt: now,
            version: existing?.version ?? 1,
          };
          const dupe = duplicate(
            t,
            l.transactions.filter((x) => x.id !== t.id),
          );
          if (dupe && !duplicateConfirmed)
            throw Error(
              `Possible duplicate: ${dupe.title}. Check the existing record, or confirm below that this is a separate transaction.`,
            );
          await commit(upsert(l, t));
          onSaved?.();
          done();
        } catch (e) {
          setError(
            e instanceof Error ? e.message : "Could not save transaction",
          );
        }
      })}
    >
      {error.startsWith("Possible duplicate") && (
        <label className="checkbox full">
          <input
            type="checkbox"
            checked={duplicateConfirmed}
            onChange={(e) => setDuplicateConfirmed(e.target.checked)}
          />
          I checked: this is a separate transaction
        </label>
      )}
      {(draft?.provider || draft?.recipient) && (
        <section
          className="capture-review full"
          aria-label="Recognized details"
        >
          <strong>{draft.provider ?? "Unrecognized bank"}</strong>
          {draft.recipient && (
            <div>
              <span>Recipient: {draft.recipient}</span>
              <button
                type="button"
                className="text-button"
                onClick={() =>
                  setValue("title", draft.recipient!, { shouldDirty: true })
                }
              >
                Use recipient as title
              </button>
            </div>
          )}
        </section>
      )}
      {draft?.warnings.length ? (
        <div className="warning full">
          {draft.warnings.map((w) => (
            <p key={w}>{w}</p>
          ))}
        </div>
      ) : null}
      <label className="full">
        Type
        <select {...register("type")}>
          <option value="expense">{tr("expense")}</option>
          <option value="income">{tr("income")}</option>
          <option value="transfer">{tr("transfer")}</option>
        </select>
      </label>
      <label>
        {tr("amount")} (VND)
        <input
          inputMode="numeric"
          type="number"
          step="1"
          aria-invalid={!!errors.amount}
          aria-describedby={errors.amount ? "amount-error" : undefined}
          {...register("amount")}
        />
        {errors.amount && (
          <span className="field-error" id="amount-error" role="alert">
            {errors.amount.message}
          </span>
        )}
      </label>
      <label>
        {tr("date")}
        <input
          type="datetime-local"
          aria-invalid={!!errors.occurredAt}
          aria-describedby={errors.occurredAt ? "occurredAt-error" : undefined}
          {...register("occurredAt")}
        />
        {errors.occurredAt && (
          <span className="field-error" id="occurredAt-error" role="alert">
            {errors.occurredAt.message}
          </span>
        )}
      </label>
      <label className="full">
        {tr("title")}
        <input
          autoComplete="off"
          placeholder="Coffee, groceries, salary…"
          aria-invalid={!!errors.title}
          aria-describedby={errors.title ? "title-error" : undefined}
          {...register("title")}
        />
        {errors.title && (
          <span className="field-error" id="title-error" role="alert">
            {errors.title.message}
          </span>
        )}
      </label>
      <label>
        {tr("account")}
        <select {...register("accountId")}>
          {l.accounts.map((a) => (
            <option key={a.id} value={a.id}>
              {a.name}
            </option>
          ))}
        </select>
      </label>
      {type === "transfer" ? (
        <label>
          Destination
          <select {...register("destinationAccountId")}>
            <option value="">Choose an account</option>
            {l.accounts
              .filter((a) => a.id !== watch("accountId"))
              .map((a) => (
                <option key={a.id} value={a.id}>
                  {a.name}
                </option>
              ))}
          </select>
        </label>
      ) : (
        <label>
          {tr("category")}
          <select {...register("categoryId")}>
            {l.categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </label>
      )}
      <label className="full">
        {tr("note")}
        <textarea rows={2} {...register("note")} />
      </label>
      {initialDocument && (
        <fieldset className="full document-review">
          <legend>Document details</legend>
          <label>
            Document type
            <select
              value={kind}
              onChange={(e) => setKind(e.target.value as typeof kind)}
            >
              {documentKinds.map((k) => (
                <option key={k} value={k}>
                  {k}
                </option>
              ))}
            </select>
          </label>
          <label>
            Merchant
            <input
              value={merchant}
              maxLength={120}
              onChange={(e) => setMerchant(e.target.value)}
            />
          </label>
          <label>
            Line items
            <textarea
              rows={5}
              maxLength={24000}
              value={items}
              onChange={(e) => setItems(e.target.value)}
              aria-describedby="item-format"
            />
          </label>
          <p id="item-format" className="helper">
            One item per line: name | quantity | unit VND | total VND. Items are
            details of this transaction, never extra expenses.
          </p>
          <label>
            Subtotal (VND)
            <input
              type="number"
              min="0"
              step="1"
              value={subtotal}
              onChange={(e) => setSubtotal(e.target.value)}
            />
          </label>
          <label>
            Tax (VND)
            <input
              type="number"
              min="0"
              step="1"
              value={tax}
              onChange={(e) => setTax(e.target.value)}
            />
          </label>
          <label>
            Discount (VND)
            <input
              type="number"
              min="0"
              step="1"
              value={discount}
              onChange={(e) => setDiscount(e.target.value)}
            />
          </label>
        </fieldset>
      )}
      <details className="capture-metadata full">
        <summary>Bank and reference</summary>
        <label>
          Bank or provider
          <input autoComplete="off" maxLength={80} {...register("provider")} />
        </label>
        <label>
          Transaction reference
          <input
            autoComplete="off"
            spellCheck={false}
            maxLength={64}
            {...register("reference")}
          />
        </label>
      </details>
      {error && (
        <p role="alert" className="field-error full">
          {error}
        </p>
      )}
      <div className="form-actions full">
        <button type="button" className="button secondary" onClick={done}>
          {tr("cancel")}
        </button>
        <button className="button primary" disabled={isSubmitting}>
          {isSubmitting ? "Saving…" : tr("save")}
        </button>
      </div>
    </form>
  );
}
