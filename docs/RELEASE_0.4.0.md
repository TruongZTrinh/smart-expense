# Smart Expense mobile 0.4.0 preview

Android/mobile UI refresh only. Forest/mint identity retained with a scrollable welcome screen, compact dashboard actions, a dedicated image/camera/PDF capture workspace, prominent draft amounts, explicit missing-amount states, and expandable review warnings/text input/file limits. History filters can be expanded; transaction amount leads the editor, type/account controls are now available on Android, and bank/reference/document correction fields remain in disclosures. All ledger, duplicate review, backup/CSV and privacy functions retained. No staged web replacement.

Includes the MB success-card/OCR fix from 0.3.3: standalone MB logo, adjacent VND amount/unit, full card date/time, bank-transfer precedence over recipient supermarket names, and bounded local contrast retry for images with no detected VND amount. Shared-source synthetic suite: 57 passed. Android release bundling now tracks shared parser source; internal stale-bundle candidate 0.3.2 was rejected and never delivered.

APK: artifacts/android/smart-expense-0.4.0-preview-arm64.apk, versionCode 7. Same package/signer, standalone embedded JS, ARM64 and x86_64 payloads so exact delivery can be checked on emulator. Keep backups and install over an existing app; do not uninstall/clear data. Bank notification reading remains unavailable as in installable 0.3.1. Existing web 0.3.0 and older APKs retained.

Scan: choose screenshots, camera or Files / PDF. New drafts appear in Review queue; tap Review draft, check the amount/date/type/account/category and save. Existing unsaved drafts are not re-parsed automatically: discard and import the image again. No real-world OCR accuracy guarantee. Synthetic native fixture evidence and UI screenshots are recorded separately from physical OPPO acceptance.

Owner-supplied smart-expense.png is used unchanged for the Android icon, in-app branding and a faint welcome backdrop. No real financial images committed, no external asset upload/publication. Design decisions: design/MOBILE_0.4.0.md. Final validation: VALIDATION_0.4.0.md.

Delivered December 7. Exact final APK installed and Home/Scan rendered; the full final OCR/save smoke remains incomplete after emulator system ANRs under low host memory. Broader native OCR/save/theme/filter checks passed on the pre-final UI candidate. See VALIDATION_0.4.0.md for evidence boundaries.
