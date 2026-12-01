# SmartExpense

Current local preview: **0.2.0**. Conservative bank-layout parsing, corrected field review and cancellable local browser OCR. [Release notes](docs/RELEASE_0.2.0.md), [current verification](docs/VALIDATION_0.2.0.md), [progress](docs/DEVELOPMENT_PROGRESS.md) and [standalone Android receipt](docs/android-0.2.0-artifact.json). The versioned APK is `artifacts/android/smart-expense-0.2.0-preview-arm64.apk`; normal preview use needs no Metro. Physical security/native acceptance and owner production signing remain pending. Keep the existing development APK and encrypted backups.

A private expense tracker for everyday spending in Vietnam. Separate Next.js web and Expo mobile applications share integer VND finance, transaction validation, categorization, capture parsing and encrypted backups.

## Run the web app

Requirements: Node 22 LTS and pnpm 10.23.0. On Windows PowerShell use `pnpm.cmd` when script execution is restricted.

```powershell
cd D:\Workspace\SmartExpense
pnpm.cmd install --frozen-lockfile
pnpm.cmd dev
```

Open **http://127.0.0.1:3100**. Create a private vault, or select **Explore demo workspace**. The demo uses synthetic records and keeps changes in memory. An existing vault cannot be overwritten by creating one from the demo.

For the production PWA and offline behavior:

```powershell
pnpm.cmd --filter @expense/web build
pnpm.cmd --filter @expense/web preview
```

The static output is `apps/web/out`. HTTPS or localhost is required for encryption, browser locks, and service workers. The first successful visit caches the application and local OCR assets. Serve `_headers` on a compatible static host; the included preview server applies them. This project has not been published to an external host.

## Run Android

The verified local development APK is [SmartExpense-arm64-development.apk](artifacts/SmartExpense-arm64-development.apk), with its SHA-256 checksum beside it. It targets 64-bit ARM Android devices (Android 7/API 24 or newer). Its debug signature is verified. This is a development build that uses Metro, not a production release or a device-tested security claim.

Use a development build, not Expo Go. Install Android SDK 36, an appropriate JDK (21 used here), and connect an Android device with USB debugging.

```powershell
pnpm.cmd --filter @expense/mobile exec expo prebuild --platform android
pnpm.cmd --filter @expense/mobile android
```

In another terminal, `pnpm.cmd mobile` starts Metro. Enable device biometrics before creating a real vault. The demo works without biometric enrollment. Native OCR uses a bundled ML Kit model. Android image sharing and bank notifications require this project's native build. Notification capture is opt-in in Settings. The Android launcher widget hides amounts until explicitly enabled.

The workspace uses hoisted node_modules to avoid Windows native path-length failures. No global package-manager or registry settings are changed. See [native testing](docs/TESTING.md) and [implementation status](docs/IMPLEMENTATION_PLAN.md) before treating the native app as release ready.

## Included

- Responsive overview, transaction history, search and filters; manual income, expenses and transfers; edit/delete with balance recalculation.
- Multiple bank/cash/wallet accounts; custom categories and merchant categorization rules.
- Local screenshot OCR, batch import up to 10 images, Vietnamese quick text, labeled bank message extraction, uncertainty warnings and duplicate review.
- Monthly and yearly reporting, overall and category budgets, recurring income/bills/subscription drafts.
- Browser AES-GCM vault, encrypted IndexedDB persistence, cross-tab editing lock, idle lock, password-protected portable backups and atomic CSV import/export.
- Native SQLCipher persistence with authenticated SecureStore keys; Android capture module, protected notification candidate queue, local reminders and opt-in summary widget.
- Light/dark themes and English/Vietnamese core navigation and transaction labels. Advanced guidance remains English.

Each device stores an independent vault. There is **no cloud synchronization** or backend. Optional synchronization, iOS native capture and store distribution are future work. Receipt images can be scanned but require manual field review; there is no dedicated line-item receipt parser.

## Verify

```powershell
pnpm.cmd typecheck
pnpm.cmd test
pnpm.cmd --filter @expense/web build
pnpm.cmd exec playwright install chromium
pnpm.cmd test:e2e
pnpm.cmd --filter @expense/mobile build
pnpm.cmd audit --prod
```

Browser tests use the built static site on port 3100. Stop any dev server first. Tests cover encryption persistence, backup interoperability/restore, local OCR, offline reload, responsive widths, dialogs and automated accessibility in both themes. Physical-device security and background behavior require the manual test checklist.

## Project guide

| Location                                   | Purpose                                                                 |
| ------------------------------------------ | ----------------------------------------------------------------------- |
| `apps/web`                                 | Next.js App Router, local OCR assets, Dexie adapter and PWA             |
| `apps/mobile`                              | Expo Router, platform UI, SQLite/Drizzle adapter                        |
| `apps/mobile/modules/native-smart-capture` | Kotlin ML Kit, sharing, notifications, dates and widget                 |
| `packages/core`                            | Shared models, finance, parsing, backup crypto, localization and tokens |
| `docs`                                     | Architecture, design, security, scope and validation evidence           |

The reference plan is preserved in [REFERENCE_PLAN.md](docs/REFERENCE_PLAN.md). The working design brief is [DESIGN_SYSTEM.md](docs/DESIGN_SYSTEM.md). Actual completion and remaining release gates are recorded in [IMPLEMENTATION_PLAN.md](docs/IMPLEMENTATION_PLAN.md).

## UI design and review

The current interface follows the [redesign brief](docs/design/UI_REDESIGN.md). See [actual screenshots and validation](docs/design/UI_REVIEW.md) for the final responsive, theme and accessibility review. Native styling is implemented and bundled; physical-device visual acceptance is still required.
