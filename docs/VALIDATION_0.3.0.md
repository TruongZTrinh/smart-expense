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

The first actual ARM64 0.3.0 release build passed, including DocumentReader and its ML Kit/PDFBox dependencies. Final release rebuild after the OCR timeout bitmap-ownership correction and manifest deduplication is pending at this checkpoint. Do not treat a JavaScript export or successful compile as native runtime verification. Versioned artifact receipts and emulator proof will record actual final delivery availability.

## Acceptance boundaries

No physical phone was used. Device biometrics/SQLCipher behavior, camera/gallery/provider permissions, warm/cold shares, OEM background behavior, native TalkBack, malformed PDF resource stress and real-world merchant/bank accuracy require separate acceptance. Each PDF currently yields one draft: multiple receipts/statement tables are not split. Receipt item recognition is conservative, not arbitrary layout extraction. Invoice detection does not establish payment or digital-signature validity. Development signing only; no publication. See DOCUMENT_PIPELINE_0.3.0.md and RELEASE_0.3.0.md.
