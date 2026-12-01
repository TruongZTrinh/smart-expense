# Smart Expense 0.2.0 preview

2026-12-01. Developed by TPT. Independent by design. Powerful together.

Builds on the existing local-first ledger instead of recreating it. Screenshot/gallery/native incoming image sharing and local OCR remain platform adapters. One shared parser now uses a typed, extensible bank label registry with synthetic fixtures for MB Bank, Vietcombank, Techcombank, BIDV, ACB and MoMo. It accepts conservative labelled amounts, explicit +07:00 timestamps, recipient suggestions, references and descriptions, and reports missing/conflicting fields. It does not infer transaction amount/direction from an available balance, infer time from the status bar, or substitute uncertain OCR digits.

Review lets you correct provider/reference and explicitly use the recipient as the title. Amount, time, account, category, title and notes remain editable. Duplicate checks still run before confirmed storage; a matching reference requires a separate-transaction acknowledgement. No bank credential, OTP, payment execution or paid AI service is involved. Synthetic profiles are not an accuracy guarantee for current real bank apps.

Browser OCR now validates the whole batch before starting (up to 10 PNG/JPG/WebP files, 15 MB each, 40 MP decoded bound), preprocesses sequentially with bounded dimensions, supports cancellation and worker cleanup, and retains completed drafts when an individual image fails. Raw text/images are not persisted. Bank text imports are labelled as text rather than screenshot sources.

Data stays schema V1 with the existing encryption envelope and storage identity. Provider/reference fields already existed; edits must retain previous values rather than silently truncate them. Recipient/parser identifiers are transient draft metadata. Android OS backup was discovered enabled in the old native manifest; this preview disables it in app configuration and the native manifest, retaining encrypted portable backup as the intended recovery route.

## Run / installation

- Web: `pnpm.cmd dev`, http://127.0.0.1:3100. Production `apps/web/out` is served by `pnpm.cmd --filter @expense/web preview` with the existing static security headers/PWA assets.
- Android: the versioned standalone preview is `artifacts/android/smart-expense-0.2.0-preview-arm64.apk` once its receipt exists. Same `com.smartexpense.app` identity, versionCode 2, repository development signing key. No Metro requirement for normal preview use. Preserve the older development APK in `artifacts/`.
- Back up existing data with its encrypted portable backup before upgrading. If signatures differ, stop; do not uninstall/clear data to force an upgrade. Web and Android vaults remain separate and do not synchronize.

## Remaining acceptance

See VALIDATION_0.2.0.md for actual software evidence. Physical screenshots, biometric cancellation/key invalidation, SQLCipher database inspection, Android incoming-share/service/permission/process-death lifecycle, notifications, TalkBack, large text and native backup recovery remain pending owner testing. Windows cannot produce the iOS binary. No public publication or owner production signing is claimed.

Receipt line-item extraction, real-bank OCR benchmarks, arbitrary bank layouts, comprehensive secondary-copy localization and subscription reconciliation are future work. Always inspect amount, direction/date and duplicate warning before confirming a candidate, especially failed/ambiguous transaction screens.
