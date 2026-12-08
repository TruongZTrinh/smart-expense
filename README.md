<p align="center">
  <img src="apps/mobile/assets/icon.png" width="88" alt="Smart Expense purple wallet icon" />
</p>

# Smart Expense

**A clearer view of your money.**

A local-first personal expense tracker for Vietnam. Track integer-VND income, expenses, and transfers; turn screenshots and documents into drafts you can check before saving. Next.js web and Expo / React Native Android clients share finance rules, validation, parsing, and portable encrypted backups.

[![Verify](https://github.com/TruongZTrinh/smart-expense/actions/workflows/ci.yml/badge.svg)](https://github.com/TruongZTrinh/smart-expense/actions/workflows/ci.yml)

Part of [Productivity Suite](https://github.com/TruongZTrinh/productivity-suite), developed by [TruongZTrinh](https://github.com/TruongZTrinh).

## Preview

**Android 0.4.0 / web 0.3.0.** These are development previews. The latest mobile update refreshes capture, transaction review, history, and the dashboard, applies the supplied wallet icon, and improves MB transfer-success-card parsing. Web and Android maintain independent vaults; there is no backend or cloud synchronization.

<p>
  <img src="docs/screenshots/mobile-040-final-home-light.png" width="250" alt="Android dashboard with a labeled synthetic demo workspace and balance summary" />
  <img src="docs/screenshots/mobile-040-final-scan-light.png" width="250" alt="Android capture screen with screenshot, camera and PDF import actions" />
</p>

Screenshots contain synthetic demo data. This initial GitHub publication contains source and documentation; APKs and other generated previews are not committed. See [0.4.0 release notes](docs/RELEASE_0.4.0.md) and [validation boundaries](docs/VALIDATION_0.4.0.md). Historical artifact links in milestone documents refer to local build outputs, not published downloads.

## Features

- **Everyday tracking:** income, expenses, transfers, account balances, editable history, search, and filters.
- **Capture and review:** local image OCR, PDF text extraction, bank/receipt/bill classification, Vietnamese quick text, editable totals and document items, uncertainty warnings, and duplicate review.
- **Planning:** category reports, budgets, recurring drafts, subscriptions, and reminders.
- **Private storage:** encrypted browser persistence, native SQLCipher storage with authenticated SecureStore keys, portable encrypted backups, and explicit CSV import/export.
- **Mobile UI:** dedicated capture workspace, prominent draft amounts, explicit missing-amount states, Android date/time controls, and light/dark themes.
- **Demo mode:** synthetic records held in memory so the app can be explored without creating a real vault.

All imported financial drafts require review. Bank notification capture is **disabled** in the current Android preview; the retained service code is not registered. iOS native capture and cross-device sync are future work. English/Vietnamese core navigation is available; advanced guidance remains English.

## Engineering decisions

| Decision                         | Reason                                                                                                             |
| -------------------------------- | ------------------------------------------------------------------------------------------------------------------ |
| Safe integer VND amounts         | Keep money calculations exact; no floating-point currency arithmetic or exchange-rate assumptions.                 |
| Shared TypeScript domain package | Apply the same ledger validation, duplicate checks, document classification, and parsing rules across clients.     |
| Conservative document parsing    | Require explicit monetary evidence; surface ambiguity instead of guessing from account numbers, fees, or balances. |
| Kotlin capture boundary          | Run bundled ML Kit OCR, PDF extraction, and Android integrations locally.                                          |
| Encrypted platform adapters      | Use Web Crypto / IndexedDB on web and SQLCipher / authenticated SecureStore on Android.                            |
| Explicit review before saving    | Keep OCR and document classification as user-correctable suggestions.                                              |

The MB success-card parser recognizes a standalone MB logo, an adjacent VND amount/unit, and the full transaction date/time. A bounded contrast retry supports images where the first native OCR pass finds no VND amount. Conflict and date checks remain active. See [document pipeline](docs/DOCUMENT_PIPELINE_0.3.0.md), [OCR engine](docs/OCR_ENGINE.md), and [architecture](docs/ARCHITECTURE.md).

## Quick start: web

Requirements: **Node.js 22 LTS** and **pnpm 10.23.0**.

```sh
git clone https://github.com/TruongZTrinh/smart-expense.git
cd smart-expense
pnpm install --frozen-lockfile
pnpm dev
```

Open **http://127.0.0.1:3100** and choose **Explore demo workspace**, or create a private vault. On Windows PowerShell, use `pnpm.cmd` if script execution policy blocks `pnpm.ps1`.

For the production web/PWA build:

```sh
pnpm --filter @expense/web build
pnpm --filter @expense/web preview
```

The static output is `apps/web/out`. Use localhost or HTTPS for browser encryption, locks, and service workers. The first successful visit caches the application and local OCR assets. The included preview server applies the generated security headers.

## Android development

Use an **Expo development build**, not Expo Go. You need Android SDK 36, JDK 21, and an emulator or USB-debugging device. Set `JAVA_HOME` and `ANDROID_HOME` or `ANDROID_SDK_ROOT` for your machine.

After installing workspace dependencies, generate the native project and run it:

```sh
pnpm --dir apps/mobile exec expo prebuild --platform android --no-install
pnpm --filter @expense/mobile android
```

When starting Metro separately, run `pnpm mobile`. Enable device biometrics before using a real native vault; demo mode does not require biometric enrollment. Avoid regenerating an existing native project with `--clean` when it contains signing configuration you need to preserve.

The bounded **Windows** release-build helper requires Python 3 and the generated native project:

```sh
python scripts/build-android-preview.py --low-memory --arch arm64-v8a
```

Generated output: `apps/mobile/android/app/build/outputs/apk/release/app-release.apk`. The helper does not stage or overwrite versioned preview artifacts. Development signing is not an owner production-signing setup. See [native build portability](docs/NATIVE_BUILD_PORTABILITY.md) and [testing](docs/TESTING.md).

## Repository structure

```text
apps/
  web/                 Next.js client, local OCR/PDF processing, browser tests
  mobile/              Expo / React Native client and native config plugins
    modules/
      native-smart-capture/  Kotlin OCR, PDF and Android integration module
packages/
  core/                Shared finance, schemas, crypto, parsers and unit tests
scripts/               Build, packaging and synthetic QA helpers
docs/                  Architecture, security, releases and validation evidence
```

The generated Android/iOS projects, dependency directories, local environment files, signing keys, APKs, and build caches are excluded from Git. Some QA and packaging helpers reference the original local test environment; use the setup instructions above for development from a fresh clone.

## Checks and evidence

```sh
pnpm typecheck
pnpm test
pnpm --filter @expense/web build
pnpm --filter @expense/mobile build
pnpm exec playwright install chromium
pnpm test:e2e
```

`mobile build` exports JavaScript/assets; it does not build or validate an APK. GitHub Actions runs strict types, unit tests, web/mobile exports, and browser journeys. Its badge reports the actual workflow result.

The shared synthetic suite passed **57 tests** during 0.4.0 implementation. Pre-final native UI testing exercised synthetic MB OCR, account/reference correction, save/history, missing-amount correction, themes, filters, and narrow/large-text layouts. The final 0.4.0 APK installed and rendered Home/Scan; the full final OCR/save rerun did not finish after emulator system ANRs under low host memory. Those earlier results are not a claim that the first GitHub CI run has passed.

Physical ARM64/OEM stability, real-document OCR accuracy, native vault/biometric security, TalkBack, and broader lifecycle acceptance remain open. See [current validation](docs/VALIDATION_0.4.0.md) and [implementation progress](docs/DEVELOPMENT_PROGRESS.md).

## Data and security

All capture processing stays local. Raw screenshots, raw OCR text, OTPs, and banking credentials are not saved to the ledger. Each device stores an independent vault. Keep encrypted backups: there is no cloud recovery service. CSV exports are deliberately unencrypted and require explicit user action.

Encryption implementation is distinct from physical-device verification or an independent security audit. Read the [security model](docs/SECURITY.md) before storing sensitive records.

## Next work

- Complete physical-device and exact-final native capture acceptance.
- Broaden synthetic document regressions and improve ambiguous-field review.
- Validate accessibility, biometric behavior, recovery, and OS lifecycle handling.
- Continue standalone improvements before designing cross-device synchronization.
