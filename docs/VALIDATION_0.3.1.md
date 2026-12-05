# Android 0.3.1 installation compatibility validation - 2026-12-05

Mobile TypeScript passed. Touched JS/TS/JSON formatting passed. Manifest plugin repeated application, PDF/multiple-share/deep-link preservation, explicit listener opt-in and reverting to listener-free default passed in scripts/verify-document-plugin.cjs.

First release build failed at a nullable Kotlin return in the new disabled-permission branch. Corrected before successful final build: docs/builds/android-20261205-193613.log, 357.48 seconds, 836 tasks (92 executed / 744 up-to-date), offline / one worker / 1 GiB heap. Final ARM64 APK staged separately; no old APK overwritten.

Final APK package/version verified: com.smartexpense.app, versionCode 4 / versionName 0.3.1. APK signature verified and matches 0.3.0 development signer. ZIP 16KiB alignment verified; embedded JS and SQLCipher library markers present. Compiled manifest contains no BankNotificationService, BIND_NOTIFICATION_LISTENER_SERVICE, overlay, legacy broad-storage, all-files, SMS or accessibility-service permission. SEND_MULTIPLE and PDF filter retained; OS backup stays disabled. Source and receipt: android-0.3.1-artifact.json.

Delivery copy hash verified: ../Delivery/Android-Previews-2026-12-04/smart-expense-0.3.1-preview-arm64.apk. SHA-256 d916188360674a04e50a36298560c679361b9a6923e2ec252c195dad27cf770f.

Owner reports OPPO / Android13, generic app-not-installed dialog and recalls a sensitive-permission warning; other apps install. This is consistent with notification-access sideload protection, but the exact cause is not confirmed without the warning/failure code. Physical installation, Play Protect acceptance, upgrade preservation and native UI/runtime after this patch are not yet verified. Prior 0.3.0 browser and x86_64 native fixture passes are historical, not rerun for this Android-only patch. No physical device accessed, no security protections disabled, no user data read. Manual/image/PDF paths retained in source; bank notification capture deliberately unavailable in this APK.
