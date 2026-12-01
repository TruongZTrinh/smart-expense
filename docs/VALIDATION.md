# Validation evidence — 2026-11-30

This is a self-review, not an independent security or accessibility certification.

| Check                                                   | Result       | Evidence                                                                                                   |
| ------------------------------------------------------- | ------------ | ---------------------------------------------------------------------------------------------------------- |
| Shared/web/native strict TypeScript                     | Pass         | `pnpm typecheck`, all three packages                                                                       |
| Shared finance/parser/crypto/CSV tests                  | Pass         | 13 Vitest tests                                                                                            |
| Static Next.js production build                         | Pass         | `apps/web/out`, including OCR, cache manifest and CSP headers                                              |
| Browser acceptance                                      | Pass         | 8 Playwright tests against the production static app                                                       |
| Local screenshot OCR                                    | Pass         | Synthetic banking image extracted 125,000 VND; no remote runtime requests                                  |
| Offline reload                                          | Pass         | Production service worker served the app with network disabled                                             |
| Browser vault protections                               | Pass         | Encrypted IndexedDB/reload, wrong passphrase rejection, second-tab exclusion and demo overwrite prevention |
| Portable backup                                         | Pass         | Browser Web Crypto export decrypted by shared code, browser restore confirmed                              |
| Transfers                                               | Pass         | Both account balances change correctly; income and expenses stay unchanged                                 |
| Web layout                                              | Pass         | No horizontal overflow at 360, 768 and 1440px; screenshots captured                                        |
| Web themes/accessibility                                | Pass         | axe WCAG tags in both themes; Escape dismissal and focus restoration                                       |
| Expo dependency matrix                                  | Pass         | `expo install --check` after alignment                                                                     |
| Native Hermes bundle                                    | Pass         | Android export generated successfully                                                                      |
| Native APK                                              | Pass         | Full Gradle arm64 debug build; SQLCipher and Kotlin module compiled; APK signature verified                |
| Native rendered UI/biometrics/background capture/widget | Not tested   | Requires the device checklist in TESTING.md                                                                |
| iOS binary/native capture                               | Not tested   | Windows environment; platform implementation remains future work                                           |
| Production distribution/security audit                  | Not complete | Release signing, real-bank fixtures, physical-device validation and SDK CLI advisories remain              |

## Rendered review

The representative dashboard was reviewed from actual screenshots. A 360px overflow caused by minimum grid-track widths was fixed and retested. Small ledger text was enlarged. Mobile navigation has five primary destinations with Settings in the header. Dialog focus return was fixed after a keyboard test exposed the missing trigger reference. No production metrics or bank-accuracy claims are fabricated; visible dashboard samples are labeled as demo data.

- [Desktop light](screenshots/overview-light.png)
- [Desktop dark](screenshots/overview-dark.png)
- [Phone 360px](screenshots/overview-360.png)
- [Tablet 768px](screenshots/overview-768.png)

The dependency audit retains one high and two moderate findings in Expo's development CLI tree. Runtime Zod, Drizzle, i18next and the URI decoder were patched. See DEPENDENCIES.md for scope and the compatibility patch. No APK or screenshot uploads are configured in CI; all evidence stays local unless the repository owner configures publication.

## UI redesign validation - 2026-12-01

The design-first web/native styling upgrade is documented in [the UI review](design/UI_REVIEW.md). Final evidence: 13 shared tests; shared/web/native typechecks; production web and Android Hermes builds; 8 production browser journeys; 24 browser accessibility/layout states with no detected violations, overflow or page errors. Actual final screenshots cover 360, 768 and 1440 CSS px, both themes and representative forms/empty/localized states. No native device was connected, so native rendered and hardware acceptance remains outstanding. This section supersedes the older screenshot references for the current visual design.
