# Capture review 0.2.0

2026-12-01. Preserve existing forest/mint product identity, icons, encrypted schema V1 and independent app/storage identity. Existing screenshot OCR, review, duplicate handling, finance/reporting and backup are implemented; extend rather than rebuild.

Primary flow: screenshot/text → local OCR → conservative layout registry → field review/correction → duplicate check → explicit confirmation. No real-bank accuracy claim follows from synthetic fixtures.

Choose a focused review inspector within the existing transaction dialog rather than adding a banking dashboard. Show parser/provider, recipient suggestion and warnings before the editable fields. Make provider/reference editable; offer an explicit action to use the recognized recipient as the title. Store only confirmed structured fields; do not retain screenshot/raw OCR. Cancellation discards the unfinished OCR batch; previous drafts stay intact. Failures retain completed drafts for review and identify only the batch item, not sensitive contents.

Reuse local Manrope/system fonts and semantic light/dark tokens, labelled inputs, 44px web/48dp native controls, focus-managed dialogs and existing responsive layouts. No decorative images or fake bank logos/accuracy statistics. Compare with a permanent raw-OCR side panel: reject it because it exposes extra sensitive text and competes with confirmation.

Architecture: one shared deterministic parser with typed bank-layout definitions and generic fallback; all platforms consume it. Source hints never imply payment completion. Amounts stay whole VND. Bank timestamps are explicit labelled +07:00 times; status-bar time remains ignored. No unsafe OCR digit substitutions. Bounds/ambiguous fields fail conservatively. Recipient is a transient suggestion and is saved as the title only on explicit user action; existing provider/reference persistence remains authoritative.

Acceptance: synthetic accented/unaccented layouts, balances/fees, conflicting amounts, impossible dates, failed transactions, OTP rejection, bank-specific recipient/description/reference labels and duplicate confirmation. Production browser OCR/offline/regression, responsive screenshots/a11y, strict TypeScript, production exports/native compile and a versioned standalone APK. Physical/native security, permission lifecycle and real bank quality measurements remain pending manual checks.

References: [Tesseract worker lifecycle](https://github.com/naptha/tesseract.js/blob/master/docs/api.md), [bundled ML Kit Latin recognition](https://developers.google.com/ml-kit/vision/text-recognition/v2/android). Retain the installed pinned versions; no paid/remote OCR or new dependency is needed.
