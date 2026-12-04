# Smart Expense 0.3.0 validation

Updated 2026-12-04. Synthetic/local evidence only; no real financial files or owner vaults were used.

## Confirmed source and web checks

- 44 shared tests passed: original financial/bank tests plus document classification, labeled totals/items, ambiguous/foreign-currency/date/auth rejection, cross-document duplicate review and V1 encrypted backup compatibility. Log: documents-tests.log.
- All three strict TypeScript projects passed; production Next.js static build passed. Logs: documents-typecheck-final.log and documents-web-build-final.log.
- Full production browser suite: 18 passed, 0 failed/skipped/flaky. Structured result: documents-browser-final.json. Includes existing CRUD/transfers/budgets/vault/backup regressions and actual local text PDF, scanned PDF OCR, offline processing, error/cancel recovery, document/item editing and duplicate approval. Actual IndexedDB remained encrypted; reviewed items survived reload and encrypted portable backup. Fixtures were synthetic.
- Document review and bank review passed 360/768/1440 widths in both themes, zero recorded axe violations in 12 states. See design/documents-030-accessibility.json, design/capture-030-accessibility.json and versioned screenshots. Screenshots self-reviewed; no independent accessibility certification. The first document run found dark warning contrast and a test selector problem; both were fixed before the complete successful rerun.
- Full and production JS dependency audits recorded zero advisories (documents-dependency-audit.json, documents-production-audit.json). These audits do not cover Maven/Android libraries or the OS. Native PDFBox port/security acceptance remains separate.
- Idempotent manifest plugin check passed: repeated application keeps one service/share filter, supports PDF and multiple images/PDFs, and preserves deep links. Script: scripts/verify-document-plugin.cjs.

## Android / delivery checkpoint

The final ARM64 release build passed (399.95 seconds, offline, one worker, 1 GiB heap), including the OCR bitmap timeout and manifest fixes. Versioned APK artifacts/android/smart-expense-0.3.0-preview-arm64.apk is staged, 73,610,123 bytes, SHA-256 f1b70bb749362782c7ee8c1bbb1414954c61b2b869ad944ed2c58510b31335c9. Package com.smartexpense.app, versionCode 3, arm64-v8a, embedded JS and unchanged development signer verified. Previous 0.2.0 APK unchanged. See android-0.3.0-artifact.json and android-0.3.0-build-validation.json.

Dedicated Android15/API35 x86_64 16KiB emulator: ARM64 APK installation succeeded but startup through ARM translation failed because SoLoader searched x86_64 libraries. No physical ARM64 startup claim. A separate x86_64 QA APK built successfully; embedded JS and all four DEX files match the ARM64 candidate byte for byte. Actual native system file picker imported the synthetic PDF: 83,000 payable, 80,000 subtotal, 8,000 tax, 5,000 discount and two items. Reviewed receipt saved in demo memory and history search found it once. Actual ML Kit OCR imported a synthetic PNG: MB Bank, 125,000 VND. No real vault or financial data used. See android-0.3.0-native-validation.json.

The OS ended the background app during the first picker attempt; the onboarding screenshot is retained as android-documents-030-interrupted-onboarding.png, not as import evidence. Retry passed with the same process surviving PDF and OCR. Light PDF review/item screenshots were self-reviewed; native dark and TalkBack remain unverified. Sharesheet was not exercised. Emulator is stopped and restart deferred with approximately 420 MiB host RAM free; no FIORA process stopped.

The versioned static web preview has been staged at artifacts/web/smart-expense-web-0.3.0. All 275 packaged files matched the receipt hashes. Three browser journeys ran against that exact staged output: local text PDF/offline import, scanned PDF rendering/local OCR and encrypted document-item persistence/backup. All passed, recorded in documents-packaged-web-validation.json. The full 18-case source-production suite is separate evidence; the three packaged cases are reruns, not additional distinct feature cases. Node 22 is required by the included local preview server and is not bundled. No external publication.

## Acceptance boundaries

No physical phone was used. Device biometrics/SQLCipher behavior, camera/gallery/provider permissions, warm/cold shares, OEM background behavior, native TalkBack, malformed PDF resource stress and real-world merchant/bank accuracy require separate acceptance. Each PDF currently yields one draft: multiple receipts/statement tables are not split. Receipt item recognition is conservative, not arbitrary layout extraction. Invoice detection does not establish payment or digital-signature validity. Development signing only; no publication. See DOCUMENT_PIPELINE_0.3.0.md and RELEASE_0.3.0.md.
