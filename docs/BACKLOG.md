# Mobile 0.4.0 preview delivered - 2026-12-07

Mobile UI refreshed with owner-supplied icon and welcome backdrop, capture/review queue, clearer amounts and Android account/type controls. MB success-card parsing and local contrast retry included; 57 synthetic shared tests passed. Final signed two-ABI APK built, verified and copied to Delivery/Android-Previews-2026-12-04/smart-expense-0.4.0-preview-arm64.apk. Same package/signer as installable 0.3.1; no notification listener or broad storage/overlay permissions.

Pre-final native synthetic MB OCR/correction/save/history and theme/manual/filter/large-text flows passed. Exact final APK install and Home/Scan renders passed; full final OCR/save rerun remains incomplete because the emulator system repeatedly ANRed under severe host memory pressure. Dedicated emulator stopped. Physical ARM64/OEM stability, original image recognition, native security/TalkBack and lifecycle remain open. Web preview unchanged. See RELEASE_0.4.0.md, VALIDATION_0.4.0.md and android-0.4.0-artifact.json. Historical checkpoints below are retained.

---

# Current 0.3.0 document preview - 2026-12-04

Local image/PDF ingestion, shared document classification/parsing, editable payable/item metadata and duplicate review are implemented. Standalone Android and static web previews staged. Evidence: 44 shared tests, 18 production browser cases, three packaged browser journeys; native x86_64 system-picker PDF/OCR and demo history flows passed. Physical ARM64 startup, Sharesheet/camera/gallery, native vault/biometrics, process-death recovery, real-document accuracy and secondary localization remain open. See [release](RELEASE_0.3.0.md) and [validation](VALIDATION_0.3.0.md). Historical checkpoints below remain unchanged.

---

# Smart Expense backlog

## Current 0.2.0 checkpoint — 2026-12-01

Implemented and tested: conservative bank-layout registry, next-line/label parsing, recipient suggestion, conflict/fee/balance exclusion, provider/reference correction, original V1 metadata preservation, explicit duplicate acknowledgement and bounded cancellable browser OCR. Current evidence: 24 shared tests, 12 distinct production browser cases covered across the full regression/final capture runs, typecheck, formatting and web/Android production builds. Standalone APK/inspection is recorded in the versioned receipt. Native OS backup was disabled for the new preview; the original artifact is retained.

Pending: physical biometric/SQLCipher/backup/intent lifecycle/accessibility acceptance; real-bank quality measurements; broader layouts/receipt extraction; secondary localization and approved Account Hub reconciliation. Current deterministic parsing still requires human direction/date/amount review and is not an accuracy guarantee. No cloud OCR or financial super-app scope added.

The earlier audit below is historical.

Audit checkpoint 2026-12-01; implementation unchanged in this Account Hub milestone.

## Bugs / verification

- Audit actual code and current tests before interpreting historical VALIDATION.md as current acceptance.
- Verify physical biometric/SQLCipher/backup recovery and native screenshot capture/service lifecycle with synthetic fixtures.
- Measure bank-specific parser extraction and ambiguous/duplicate review using synthetic Vietnamese transactions; do not claim real-bank accuracy from one OCR fixture.
- Reassess documented Expo CLI dependency findings in a scoped dependency review.

## Features / usability

- Next milestone: screenshot import → local OCR → extracted candidate → duplicate review → manual confirmation → category and summary → encrypted backup/export.
- Audit existing support before adding capabilities; preserve independent storage and app identity.
- No advanced investing/credit features, cloud OCR, retained raw screenshots/OCR text, credentials or cross-device sync claims.
