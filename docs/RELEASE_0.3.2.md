# Rejected internal candidate; do not install

0.3.2 was not delivered: final bundle inspection found stale 0.3.1 JavaScript. Superseded by 0.3.3. Original candidate retained for audit only.

# Android 0.3.2 - MB success-card recognition

Owner confirmed 0.3.1 installs, then reported missing amount/date on an MB success card. The local parser now recognizes a standalone MB logo, success heading, an adjacent explicit VND amount (including OCR-separated unit) and full time-before-date card timestamp. A transfer to a supermarket remains a bank transaction. Conflicting labelled/card totals still require manual review; fees, balances, account numbers, invalid dates and foreign currency are not guessed as the expense.

Native image OCR adds an inverted-luminance retry when its initial reading contains no VND amount. Original and alternate text remain temporary in memory; conflicting readings stay subject to parser guards. No cloud OCR or real financial fixtures added. The retry remains within existing byte/pixel/text/time limits. No guarantee for every bank layout or photo quality.

Install smart-expense-0.3.2-preview-arm64.apk over the existing app; same package and development signer, versionCode 5. The APK also contains x86_64 libraries to allow testing the exact deliverable on the isolated emulator. Automatic bank-notification access remains absent as in 0.3.1. Prior APKs preserved; do not uninstall or clear app data. New imports use the improved parser; discard/re-import old unsaved drafts to rescan. Always review the result before saving.

Shared/source parser changed; previously staged web 0.3.0 remains unchanged. Current APK checks and native fixture evidence are recorded in VALIDATION_0.3.2.md and android-0.3.2-artifact.json. A successful synthetic test does not establish accuracy on the owner's original image.
