# Verification and release gates

Run from the project root. Use `pnpm.cmd` on Windows when execution policy blocks `pnpm.ps1`.

## Automated

`pnpm typecheck` verifies shared, web and native TypeScript. `pnpm test` exercises transfer accounting, pending/deleted exclusion, invalid IDs/money, duplicates, month boundaries, anchored recurrence, Vietnamese text, bank parsing, OTP rejection and backup tampering.

Build web before `pnpm test:e2e`. Playwright starts the static preview with production security headers. Scenarios cover real IndexedDB encryption/reload, invalid passphrases, Web Crypto export/shared decryptor interoperability, restore, text capture, synthetic image OCR without remote requests, offline reload, theme/locale changes, keyboard dialogs/focus return, axe in light/dark, and 360/768/1440 layouts. Screenshots/traces: `apps/web/test-results`.

`pnpm --filter @expense/mobile build` produces a Hermes Android JavaScript export. This does not compile Kotlin/SQLCipher or prove native behavior. `expo install --check` verifies Expo's version matrix. Gradle assembly is separate. The initial isolated pnpm layout hit Windows CMake path limits; `.npmrc` now uses hoisting.

## Android device checklist

1. Install the development build. Navigate all screens and themes, test large text/screen reader, transaction CRUD and account editing.
2. Enroll biometrics, create/lock/unlock a real vault, cancel authentication, restart the process, then change enrollment and verify key invalidation fails closed.
3. Inspect test database/WAL files: no plaintext titles or readable SQLite content while locked, no unencrypted fallback.
4. Select/share a synthetic screenshot from another app when cold/foreground/background. Review, cancel, review again, save, then reimport to see duplicate detection. Test denied permission and long picker timeouts.
5. Explicitly grant notification access. Test approved bank packages, unrelated messages and OTPs. Verify encrypted queue bounds, revocation, process death, reboot and battery restrictions. Review queued drafts and screenshot/notification duplicates.
6. Exchange encrypted backups between web/native. Reject wrong passwords, corrupted files, invalid references and modified ciphertext without replacing records. Test picker/share cancellation and cache cleanup.
7. Import CSV with valid rows, duplicates, malformed rows, unknown account/category names and formula-like titles. Any failing row must leave the ledger unchanged.
8. Test month-end/leap-year recurring drafts, pending confirmation, reminders with permission denied/granted and native date/time dialogs.
9. Add the launcher widget. Verify hidden amounts initially, explicit opt-in, refresh after transactions, visibility disable and restart behavior.

A development APK is not a signed production release. Configure release signing outside this repository, build a release APK/AAB, verify startup without Metro and repeat the checklist. Do not commit signing keys, banking samples or real backups. iOS testing needs macOS/Xcode and its own native capture adapter.
