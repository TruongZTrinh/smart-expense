# Smart Expense 0.3.0 - document review preview

This milestone adds a shared local document pipeline to the existing encrypted V1 ledger. Supported source paths: browser image/PDF import, Android camera/gallery/system file picker, and image/PDF sharing. Text PDFs use local text extraction; scanned pages use local OCR. No paid API, upload, backend or synchronization.

Choose Capture, then Choose documents on web or Import PDF or image files on Android. For extracted text, choose Document text (web) or Parse document text (Android). Review every draft against the original, correct the total/date/account/category, and expand document details for merchant, type, tax/discount and items. Save only after checking payment: invoices and orders can be unpaid. Duplicate warnings require checking the existing transaction before explicitly saving a separate one.

Line-item correction format: name | quantity | unit VND | total VND, one item per line. Leave unit VND empty if unknown. Items are part of one payable total, not extra transactions. Encrypted full backups retain them; flat CSV contains transaction fields only. Existing V1 backups/vaults do not need conversion. Keep your encrypted backup before upgrading. Do not clear existing app data or uninstall the previous app to test an upgrade.

Limits: 10 input files, 15 MB each, 12 PDF pages/file, 128,000 extracted characters/document, 100 line items. Web batch: 50 MB. A PDF creates one draft; separate multiple unrelated receipts or statement transactions manually. Arbitrary table layouts, real-bank/merchant accuracy, digital invoice signature verification and encrypted PDFs are not automatic features. Use manual correction for uncertain fields. PDF text extraction does not validate the authenticity of a payment.

Versioned preview paths (see matching artifact receipts for staged availability):
- Android: artifacts/android/smart-expense-0.3.0-preview-arm64.apk. Existing package com.smartexpense.app, version code 3, same development signer; standalone embedded bundle, no Metro. Owner production signing is not provided.
- Web: artifacts/web/smart-expense-web-0.3.0. Run start-preview.cmd with Node 22 installed, then open http://127.0.0.1:3100. Keep its out/ directory intact. A compatible local static host is also usable. No external publication.

The initial visit caches local OCR/PDF assets for offline use; wait for the service worker to activate before disconnecting. Web encrypted storage requires localhost/HTTPS and browser locks. Independent devices keep separate vaults.

Actual checks and remaining acceptance are in VALIDATION_0.3.0.md. Architecture/security boundaries: DOCUMENT_PIPELINE_0.3.0.md. Native render, biometrics, camera/URI permissions, lifecycle and OEM behavior must not be inferred from a successful bundle or compile.
