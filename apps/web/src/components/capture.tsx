"use client";
import { useState, useRef, useEffect } from "react";
import {
  ImagePlus,
  ScanLine,
  TextCursorInput,
  ShieldCheck,
  Check,
  FileText,
  LoaderCircle,
} from "lucide-react";
import {
  parseBankText,
  parseDocument,
  parseText,
  moneyText,
  type CaptureDraft,
} from "@expense/core";
import { readPdf } from "../lib/documents";
export function Capture({
  onDraft,
}: {
  onDraft: (d: CaptureDraft, onSaved: () => void) => void;
}) {
  const [tab, setTab] = useState("screenshot"),
    [text, setText] = useState(""),
    [drafts, setDrafts] = useState<CaptureDraft[]>([]),
    [busy, setBusy] = useState(false),
    [progress, setProgress] = useState(""),
    [error, setError] = useState("");
  const input = useRef<HTMLInputElement>(null);

  type Worker = Awaited<ReturnType<typeof import("tesseract.js").createWorker>>;
  const workerRef = useRef<Worker | null>(null);
  const controller = useRef<AbortController | null>(null);
  const generation = useRef(0);
  useEffect(
    () => () => {
      generation.current++;
      controller.current?.abort();
      void workerRef.current?.terminate().catch(() => {});
    },
    [],
  );
  function cancel() {
    generation.current++;
    controller.current?.abort();
    void workerRef.current?.terminate().catch(() => {});
    workerRef.current = null;
    setBusy(false);
    setProgress("");
    setError("Recognition cancelled. Completed drafts remain available.");
    if (input.current) input.current.value = "";
  }
  async function scan(files: FileList | null) {
    if (!files?.length || busy) return;
    setError("");
    if (
      files.length > 10 ||
      drafts.length + files.length > 100 ||
      Array.from(files).some(
        (f) =>
          ![
            "image/png",
            "image/jpeg",
            "image/webp",
            "application/pdf",
          ].includes(f.type) || f.size > 15000000,
      ) ||
      Array.from(files).reduce((sum, f) => sum + f.size, 0) > 50000000
    ) {
      setError(
        "Choose up to 10 PNG, JPG, WebP or PDF files; 15 MB each, 50 MB total, 12 PDF pages, 100 queued drafts.",
      );
      if (input.current) input.current.value = "";
      return;
    }
    const current = ++generation.current;
    const abort = new AbortController();
    controller.current = abort;
    setBusy(true);
    setProgress("Preparing local recognition…");
    let worker: Worker | null = null;
    const failed: number[] = [];
    try {
      const { createWorker } = await import("tesseract.js");
      if (abort.signal.aborted) return;
      worker = await createWorker(["eng", "vie"], 1, {
        workerPath: "/ocr/worker.min.js",
        corePath: "/ocr/core",
        langPath: "/ocr/lang",
        logger: (m) => {
          if (m.status === "recognizing text" && generation.current === current)
            setProgress(`Reading text… ${Math.round(m.progress * 100)}%`);
        },
      });
      if (abort.signal.aborted || current !== generation.current) return;
      workerRef.current = worker;
      for (const [i, file] of Array.from(files).entries()) {
        if (abort.signal.aborted) break;
        setProgress(`Processing image ${i + 1} of ${files.length}…`);
        const canvas = document.createElement("canvas");
        let bitmap: ImageBitmap | undefined;
        try {
          if (file.type === "application/pdf") {
            const draft = await readPdf(
              file,
              abort.signal,
              async (canvas) => (await worker!.recognize(canvas)).data.text,
              setProgress,
            );
            if (!abort.signal.aborted && generation.current === current)
              setDrafts((prev) => [...prev, draft]);
            continue;
          }
          bitmap = await createImageBitmap(file);
          if (bitmap.width * bitmap.height > 40000000)
            throw Error("Image exceeds the local pixel limit");
          if (abort.signal.aborted) break;
          const scale = Math.min(
            2,
            2200 / Math.max(bitmap.width, bitmap.height),
          );
          canvas.width = Math.max(1, Math.round(bitmap.width * scale));
          canvas.height = Math.max(1, Math.round(bitmap.height * scale));
          const ctx = canvas.getContext("2d");
          if (!ctx) throw Error("Image preprocessing is unavailable");
          ctx.fillStyle = "white";
          ctx.fillRect(0, 0, canvas.width, canvas.height);
          ctx.filter = "grayscale(1) contrast(1.2)";
          ctx.drawImage(bitmap, 0, 0, canvas.width, canvas.height);
          let stop: () => void = () => {};
          try {
            const cancelled = new Promise<never>((_, reject) => {
              stop = () => reject(Error("Cancelled"));
              abort.signal.addEventListener("abort", stop, { once: true });
            });
            const { data } = await Promise.race([
              worker.recognize(canvas),
              cancelled,
            ]);
            if (!abort.signal.aborted && generation.current === current) {
              const draft = parseDocument(data.text);
              setDrafts((prev) => [...prev, draft]);
            }
          } finally {
            abort.signal.removeEventListener("abort", stop);
          }
        } catch {
          if (!abort.signal.aborted) failed.push(i + 1);
        } finally {
          bitmap?.close();
          canvas.width = 0;
          canvas.height = 0;
        }
      }
      if (failed.length && current === generation.current)
        setError(
          `Could not read file(s) ${failed.join(", ")}. Try clearer images without authentication content. Completed drafts remain available.`,
        );
    } catch {
      if (current === generation.current)
        setError(
          "Local recognition failed. Retry a clearer document or paste Document text.",
        );
    } finally {
      await worker?.terminate().catch(() => {});
      if (current === generation.current) {
        workerRef.current = null;
        setBusy(false);
        setProgress("");
        if (input.current) input.current.value = "";
      }
    }
  }
  return (
    <div className="capture-layout">
      <section className="panel capture-main">
        <div className="segmented capture-tabs">
          <button
            className={tab === "screenshot" ? "selected" : ""}
            onClick={() => setTab("screenshot")}
          >
            <ImagePlus size={18} aria-hidden />
            Screenshot
          </button>
          <button
            className={tab === "document" ? "selected" : ""}
            onClick={() => setTab("document")}
          >
            <FileText size={18} aria-hidden />
            Document text
          </button>
          <button
            className={tab === "text" ? "selected" : ""}
            onClick={() => setTab("text")}
          >
            <TextCursorInput size={18} aria-hidden />
            Quick text
          </button>
          <button
            className={tab === "bank" ? "selected" : ""}
            onClick={() => setTab("bank")}
          >
            <FileText size={18} aria-hidden />
            Bank text
          </button>
        </div>
        {tab === "screenshot" ? (
          <>
            <div className="upload-zone">
              <span className="scan-illustration">
                <ScanLine size={48} strokeWidth={1.4} aria-hidden />
              </span>
              <h2>One document. One reviewed transaction.</h2>
              <p>
                Import a bank screenshot, receipt, bill or PDF.
                <br />
                We’ll read it right here on your device.
              </p>
              <button
                className="button primary"
                disabled={busy}
                onClick={() => input.current?.click()}
              >
                {busy ? (
                  <LoaderCircle className="spinner" size={18} aria-hidden />
                ) : (
                  <ImagePlus size={18} aria-hidden />
                )}
                {busy ? "Reading document…" : "Choose documents"}
              </button>
              <input
                ref={input}
                type="file"
                accept="image/png,image/jpeg,image/webp,application/pdf"
                multiple
                hidden
                onChange={(e) => void scan(e.target.files)}
              />
              {busy && (
                <button
                  type="button"
                  className="button secondary"
                  onClick={cancel}
                >
                  Cancel recognition
                </button>
              )}
              <small>PNG, JPG, WebP · up to 10 images · 15 MB each</small>
              {progress && <p role="status">{progress}</p>}
            </div>
            <div className="capture-banks">
              <strong>Banking and everyday documents</strong>
              <span>MB Bank</span>
              <span>Vietcombank</span>
              <span>Techcombank</span>
              <span>MoMo</span>
            </div>
            <p className="helper">
              Bank-specific labeled fields work best. Receipts and unfamiliar
              layouts may need manual corrections. OCR assets are bundled
              locally.
            </p>
          </>
        ) : (
          <form
            onSubmit={(e) => {
              e.preventDefault();
              setError("");
              try {
                const created =
                  tab === "document"
                    ? [parseDocument(text)]
                    : tab === "bank"
                      ? [{ ...parseBankText(text), source: "text" as const }]
                      : parseText(text);
                if (drafts.length + created.length > 100)
                  throw Error(
                    "Review or discard queued drafts before adding more (100 maximum).",
                  );
                setDrafts((previous) => [...previous, ...created]);
                setText("");
              } catch (e) {
                setError(
                  e instanceof Error ? e.message : "Could not parse text",
                );
              }
            }}
          >
            <label>
              {tab === "text"
                ? "What did you spend?"
                : tab === "document"
                  ? "Paste document text"
                  : "Paste a transaction message"}
              <textarea
                rows={6}
                required
                maxLength={128000}
                placeholder={
                  tab === "text"
                    ? "Ăn sáng 35k, cà phê 25k, đổ xăng 50k…"
                    : "MB Bank\nSố tiền: 125,000 VND\nThời gian: 30/11/2026 09:30\nGiao dịch thành công…"
                }
                value={text}
                onChange={(e) => setText(e.target.value)}
              />
            </label>
            <p className="helper">
              Processed locally. Never paste passwords, PINs or OTPs.
            </p>
            <button className="button primary">Create drafts</button>
          </form>
        )}
        {error && (
          <p role="alert" className="field-error">
            {error}
          </p>
        )}
      </section>
      <aside className="panel capture-aside">
        <span className="metric-icon income">
          <ShieldCheck size={23} aria-hidden />
        </span>
        <h2>
          Your documents
          <br />
          stay yours.
        </h2>
        <p>
          Recognition happens on this device. Images and raw text are never
          saved or uploaded.
        </p>
        <ol className="capture-steps">
          <li>Choose your document</li>
          <li>Review the extracted details</li>
          <li>Save a confirmed transaction</li>
        </ol>
        <div className="soft-note">
          <Check size={18} aria-hidden />
          You’re always in control. Nothing saves without your confirmation.
        </div>
      </aside>
      {drafts.length > 0 && (
        <section className="panel full">
          <div className="section-head">
            <h2>{drafts.length} drafts to review</h2>
            <button className="text-button" onClick={() => setDrafts([])}>
              Discard all
            </button>
          </div>
          {drafts.map((d, i) => (
            <div className="draft-row" key={i}>
              <div>
                <strong>{d.title}</strong>
                <p className="muted">
                  {d.amountMinor
                    ? moneyText(d.amountMinor)
                    : "Amount needs review"}{" "}
                  · {d.provider ?? "Text entry"}
                </p>
                {d.warnings.length > 0 && (
                  <small className="warning-text">
                    {d.warnings.length} fields need your attention
                  </small>
                )}
              </div>
              <button
                className="button secondary"
                onClick={() => {
                  onDraft(d, () =>
                    setDrafts((prev) => prev.filter((x) => x !== d)),
                  );
                }}
              >
                Review draft
              </button>
            </div>
          ))}
        </section>
      )}
    </div>
  );
}
