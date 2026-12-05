# Android 0.3.1 reduced-permission preview

Owner reported that SmartExpense 0.3.0 could not install on OPPO / Android13 with a recalled sensitive-permission warning, while Content, Account and File Hub install. Exact installer warning/failure code unavailable; the root cause is not confirmed. The 0.3.0 APK signature and 16KiB ZIP alignment passed verification.

The 0.3.1 Android preview removes the registered bank notification listener and unused overlay/legacy broad-storage permissions. Automatic reading of bank notifications is unavailable; the settings screen explains this and does not offer enabling it. Existing encrypted queued candidates may still be reviewed/cleared. Local manual entry, camera/system image picker, PDF/image file import, OCR, document review, reminders and encrypted ledger code are retained. Shared/web stay 0.3.0; this is an Android-only patch.

APK: artifacts/android/smart-expense-0.3.1-preview-arm64.apk (versionCode 4). Same app identity and development signer. Preserve backups; install over an existing version without uninstalling or clearing app data. Owner device installation and Play Protect acceptance still need confirmation. No instruction to disable device protection. Previous APKs remain available.

Google documents that Internet-sideloaded applications declaring notification-listener access may be blocked: https://developers.google.com/android/play-protect/warning-dev-guidance . This is consistent with the report, not proof of the phone's exact failure reason.

Validation receipts will be recorded in android-0.3.1-artifact.json and VALIDATION_0.3.1.md. Prior 0.3.0 browser/native tests remain historical evidence; no new native runtime pass inferred from compilation.
