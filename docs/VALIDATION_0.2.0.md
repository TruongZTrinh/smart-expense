# Smart Expense 0.2.0 current execution evidence

Executed 2026-12-01. Existing VALIDATION.md is historical and preserved. Self-review, not independent security/accessibility certification.

| Check | Result / evidence |
| --- | --- |
| Shared finance/parser/privacy/backup tests | 24 pass across 2 files; docs/shared-0.2.0-final.log. 11 new layout test cases include accented/unaccented labels, next-line values, conflicting amounts, fee/balance exclusion, invalid dates, OTP and direction. |
| Strict core/web/native TypeScript | Pass; docs/typecheck-0.2.0.log. |
| Formatting of touched implementation/tests | Pass; docs/format-0.2.0.log. No separate ESLint gate existed; do not claim ESLint ran. |
| Production web export | Pass; docs/web-0.2.0-final-build.log. |
| Android Hermes export | Pass; docs/build-0.2.0.log. This is not an installable APK/device check. |
| Production browser regression | 12 distinct cases covered: full 11-case regression passed (docs/browser-0.2.0-final.log); final 4 capture cases then passed after the metadata compatibility fix (docs/capture-0.2.0-final.log), adding real encrypted V1 restore/edit preservation of long provider/reference values. Existing 8 journeys plus 4 capture cases are retained. |
| OCR/privacy/offline | Synthetic browser banking screenshot produced 125,000 VND; no external runtime requests, encrypted vault reload/recovery and offline shell checks passed in the regression suite. No real-bank accuracy or device result inferred. |
| Web responsive/accessibility | Actual screenshots at 360/768/1440 px in both themes; no horizontal overflow and no detected WCAG-tagged axe violations in six capture-review states. docs/design/capture-020-accessibility.json. |
| Standalone Android compilation/artifact | Gradle release compile and final source build passed; docs/android-0.2.0-build.log and android-0.2.0-final-input-build.log. Inspection/actual artifact hash belongs in android-0.2.0-artifact.json. Native compilation does not verify device behavior. |
| Native/device/security acceptance | Pending; no personal-device install, biometric interaction or vault inspection performed. |

## Actual rendered review

Reviewed local captures, not mockups. The first phone view buried the amount/date below two metadata inputs; provider/reference correction was moved into a labelled expandable section and recognition copy shortened. Final screenshots were recaptured in the passing suite:

- [Phone light](screenshots/capture-020-light-360.png)
- [Tablet dark](screenshots/capture-020-dark-768.png)
- [Desktop dark](screenshots/capture-020-dark-1440.png)

The first cancellation test failed because an alert selector also matched Next's route announcer; scoped it to the capture field-error region and reran the whole suite. A synthetic MoMo fixture exposed uppercase Đ normalization; fixed the shared normalizer and reran all shared tests. Historical validations were not rewritten to hide failed attempts.

## Physical/manual checklist

- [ ] Install the receipt-matching standalone APK without Metro; retain/verify encrypted synthetic backup first.
- [ ] Gallery, camera and incoming share when locked/foreground/background, permissions/revocation, temporary image cleanup.
- [ ] Biometric cancel/key invalidation, SQLCipher storage inspection and actual backup recovery.
- [ ] Device native screenshots, TalkBack, large text, keyboard overlap, both themes and secondary localization.
- [ ] Bank/layout quality measurements against consented data with redacted/private evidence; never publish real bank images/text.
- [ ] Opt-in notification service, process death/reboot, battery restrictions, widget and reminder behavior.

ML Kit/Tesseract remain the existing pinned local engines. Dependency build diagnostics and previously documented SDK CLI findings are not an independent security audit. Schema V1/encryption identities and the old APK remain unchanged. No remote financial data processing or public publication was introduced.
