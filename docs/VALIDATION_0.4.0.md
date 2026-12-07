# Smart Expense mobile 0.4.0 validation

Preview packaged on 2026-12-05 and delivered on 2026-12-07. UI changes apply to mobile only. The staged web 0.3.0 preview and other products are unchanged. Owner confirmed 0.3.1 installs; exact original installer warning/cause remains unknown.

## Source and artifact checks

57 shared synthetic tests and strict TypeScript checks for all three projects passed during implementation; mobile typecheck also passed after UI/icon changes. These are earlier observed checks, not a new December 7 rerun. Final offline two-ABI Android release build passed in 264.16 seconds: builds/android-20261205-213016.json. No source changes since the final build apart from line-ending normalization.

On December 7 the guarded packager verified package com.smartexpense.app, version 0.4.0/code 7, ARM64 and x86_64 payloads, signature and unchanged development certificate, 16 KiB ZIP alignment, embedded SQLCipher and refreshed JavaScript bundle with MB parser/new UI markers. It confirmed notification-listener/overlay/broad-storage/SMS/accessibility-service permissions are absent, PDF shares retained and OS backup disabled. APK and delivery-copy SHA-256: acbbdf98c4f1ac72eb6717f37ca4c97df1671a6fb2435a313e0ebd4aac4925fd (115146005 bytes). See android-0.4.0-artifact.json. All previous versioned APKs retained; rejected stale-bundle 0.3.2 never delivered.

## Native evidence boundaries

Pre-final UI candidate: mobile-0.4.0-pre-final-validation.json records actual system picker -> local ML Kit OCR -> MB draft 246810 VND / December 5 16:25 -> account/reference correction -> save/history search. Missing-amount correction, income/expense filters, both themes, other tabs and 360dp/130% font were also exercised using synthetic demo data. These broader flows precede the last date/accessibility polish and owner-icon changes. The 0.3.3 native fixture proof independently covers the same OCR implementation. No real financial screenshot or raw OCR was persisted.

Exact final APK: installed successfully; Home and Scan light-theme screenshots with the supplied icon were captured December 5 and self-reviewed. December 7 installation also succeeded. Full final OCR/review/save rerun did not complete: dedicated emulator repeatedly displayed a system-process ANR with only 270420 KiB free host RAM. A diagnostic dump overlapped the first runner once (UiAutomationService collision); sequential retry remained blocked by system ANR. The ANR screenshot is named mobile-040-final-system-anr-20261207.png. It is not a welcome-screen proof. The dedicated emulator/runner were stopped; shared ADB/FIORA were preserved. See mobile-0.4.0-final-native-validation.json.

An earlier pre-final run also encountered an app SIGSEGV in ART JIT/libart.so; system_server crashed during boot. Restarted flows subsequently passed in one process. Cause is not proven. Physical ARM64/OEM stability, process-death recovery, native vault/biometrics, TalkBack, camera/gallery/Sharesheet, native scanned-PDF fallback and original owner-image accuracy remain unverified. The new image contrast-retry branch was not independently asserted. No production-readiness claim.

## Visual self-review

Forest/mint semantic surfaces retained. Scan prioritizes imports and a readable review queue; explicit missing amounts and manual correction remain. Editor exposes Android type/account controls and amount first. Selected semantic contrast pairs passed (design/mobile-0.4.0-contrast.json); this is not a complete native accessibility audit. Final Home/Scan screenshots show the exact owner icon. Other mobile-040 screenshots show the pre-final UI candidate and must not be treated as exact final-build evidence. Launcher resource was extracted and visually checked against the supplied purple-wallet PNG. Asset was copied unchanged, with a faint welcome backdrop; provenance: design/mobile-icon-provenance.json. No external upload or publication.

## Install and retry

Delivery/Android-Previews-2026-12-04/smart-expense-0.4.0-preview-arm64.apk in the suite folder. Install over the existing SmartExpense without clearing data. Discard old unsaved uncertain drafts and import the image again; existing drafts are not automatically re-parsed. Check amount/date/account/type before Save. Physical owner acceptance and the full final emulator smoke remain open.
