# Smart Expense local document pipeline - 0.3.0

The existing encrypted ledger remains schema V1. Transactions may now contain optional reviewed document metadata: kind, parser identifier, normalized-text SHA-256, merchant, invoice identifier, subtotal/tax/discount and up to 100 line items. Existing V1 ledgers remain valid. Items describe one transaction; reports and budgets count its payable amount once. Full encrypted backups preserve document details; the existing flat transaction CSV does not export line items.

## Sources and processing

Web accepts up to 10 PNG/JPEG/WebP/PDF files, 15 MB per file and 50 MB per batch; up to 100 queued drafts. PDF.js 6.5.438 runs in a local module worker with bundled worker/fonts/CMaps/WASM. Embedded text is preferred. Pages without useful text are rendered with a bounded viewport and passed to bundled Tesseract English/Vietnamese OCR. No PDF scripts, actions, annotations or embedded attachments are opened. No remote OCR, paid API or upload. Processing is cancellable and completed drafts remain available on individual-file failure.

Android accepts camera/gallery, the system file picker and image/PDF SEND/SEND_MULTIPLE intents. Content-provider documents are read with the granted URI; file URIs are limited to the app cache. PDFBox-Android 2.0.27.0 extracts text in memory; platform PdfRenderer plus bundled ML Kit handles scanned pages if the original provider descriptor is seekable. An unseekable scanned PDF can fail safely; use an image instead. Up to 10 files, 15 MB/file, 12 pages/PDF and 128,000 text characters/document. A serialized worker performs native recognition; cancellation prevents subsequent pages and stale UI drafts, but cannot instantly interrupt all provider/library calls. Camera/gallery picker-created cache copies are deleted after recognition. Original provider files are not changed. Raw OCR text/documents are not added to the vault, backups, analytics or logs. Importing does not create persistent document attachments.

Both platforms produce one draft per input file/PDF. Check that every PDF page belongs to the same transaction. Multiple bills in one PDF, bank statement tables, arbitrary receipt tables and embedded XML e-invoice attachments are not automatically split or interpreted. Import separate documents or enter transactions manually. Password-protected PDFs are rejected. Byte/page/text/viewport caps reduce resource use but are not an adversarial parser sandbox or a hard memory guarantee.

## Shared interpretation and review

Extensible classifier/parser registry covers bank screenshots, receipts/restaurants, supermarkets, utility/service bills, e-commerce and electronic/general invoices. Bank profiles remain in use. Other documents use conservative Vietnamese/English labeled totals and optional labeled merchant/date/reference. Unsupported layouts still produce an uncertain manual-review draft; there is no trained general document model or real-world accuracy percentage.

Payable labels are distinguished from subtotal, tax, discount, balance, tendered cash and change. Conflicting totals, invalid dates, non-VND currency and ambiguous values require user correction. Authentication/OTP content is rejected. Invoice/order/bill recognition warns that a document does not prove payment. Items are recognized only from explicit four-column name/quantity/unit/line-total rows or name quantity x unit = total. Totals and item arithmetic discrepancies are shown as warnings. Nothing is auto-confirmed.

The review form permits transaction fields, document type/merchant, subtotal/tax/discount and line-item correction. Item editor uses one row per line: name | quantity | unit VND | total VND; validation rejects negative/unsafe totals and zero quantities. The actual expense is always the separately reviewed payable amount. Classifying an invoice is not digital-signature/tax-validity verification.

Duplicate review checks repeated normalized-text fingerprints, provider/reference and same account/type/merchant/day/amount across document kinds, in addition to existing nearby-time matching. Matches warn before saving; users may explicitly identify a separate transaction. No document is silently merged or deleted. Hashes are metadata inside the encrypted vault, not a global lookup service.

## Dependencies and boundaries

Official APIs: [PDF.js](https://mozilla.github.io/pdf.js/api/draft/module-pdfjsLib.html), [PDFBox Android](https://github.com/TomRoush/PdfBox-Android). These are implementation references, not an independent security endorsement. JS dependency audits do not audit Maven/Android parsers. Native PDFBox is an older upstream port; independent parser/security review and broader malformed-file testing remain acceptance work. Physical security/biometrics/notification delivery, real document accuracy and OEM lifecycle behavior remain separate from synthetic tests and compilation.
