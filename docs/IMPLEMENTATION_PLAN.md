# Mobile 0.4.0 preview delivered - 2026-12-07

Mobile UI refreshed with owner-supplied icon and welcome backdrop, capture/review queue, clearer amounts and Android account/type controls. MB success-card parsing and local contrast retry included; 57 synthetic shared tests passed. Final signed two-ABI APK built, verified and copied to Delivery/Android-Previews-2026-12-04/smart-expense-0.4.0-preview-arm64.apk. Same package/signer as installable 0.3.1; no notification listener or broad storage/overlay permissions.

Pre-final native synthetic MB OCR/correction/save/history and theme/manual/filter/large-text flows passed. Exact final APK install and Home/Scan renders passed; full final OCR/save rerun remains incomplete because the emulator system repeatedly ANRed under severe host memory pressure. Dedicated emulator stopped. Physical ARM64/OEM stability, original image recognition, native security/TalkBack and lifecycle remain open. Web preview unchanged. See RELEASE_0.4.0.md, VALIDATION_0.4.0.md and android-0.4.0-artifact.json. Historical checkpoints below are retained.

---

# Current 0.3.0 document preview - 2026-12-04

Local image/PDF ingestion, shared document classification/parsing, editable payable/item metadata and duplicate review are implemented. Standalone Android and static web previews staged. Evidence: 44 shared tests, 18 production browser cases, three packaged browser journeys; native x86_64 system-picker PDF/OCR and demo history flows passed. Physical ARM64 startup, Sharesheet/camera/gallery, native vault/biometrics, process-death recovery, real-document accuracy and secondary localization remain open. See [release](RELEASE_0.3.0.md) and [validation](VALIDATION_0.3.0.md). Historical checkpoints below remain unchanged.

---

# Working implementation status

Current software milestone: [0.2.0 capture/review release](RELEASE_0.2.0.md), [verification](VALIDATION_0.2.0.md), and [progress](DEVELOPMENT_PROGRESS.md). This extends the existing implementation with synthetic-tested layout profiles and review/cancellation/privacy refinements. Physical acceptance remains deferred by owner; proceed with other ecosystem products after the independently usable preview.

Reference: [original plan](REFERENCE_PLAN.md). It was adapted to a local-first, VND-only application with no backend or paid API. A source implementation is distinct from native device acceptance.

| Phase           | Implementation                                                                                                         | Remaining acceptance                                                                   |
| --------------- | ---------------------------------------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------- |
| 1 Foundation    | pnpm/Turbo, strict TypeScript, shared schemas, Next.js, Expo development configuration, Kotlin module, CI and lockfile | Physical-device smoke tests                                                            |
| 2 Design        | Forest/mint tokens, responsive web workspace, native five-tab layout, both themes, accessible forms/dialogs            | Native rendered QA and translation of secondary copy                                   |
| 3 Tracking      | Income/expenses/transfers, accounts, categories, transaction CRUD/search/filter, balances, encrypted adapters          | Device SQLCipher/biometric checks and large-history profiling                          |
| 4 Capture       | Local browser OCR, preprocessing, ML Kit bridge, incoming share intent, batches, bank fields, duplicate review         | Real-bank accuracy benchmarks and Android intent lifecycle tests                       |
| 5 Automation    | Vietnamese text, merchant rules, notification allowlist/OTP rejection, Keystore queue                                  | Permission revocation, process death, reboot and battery restriction tests             |
| 6 Reports       | Monthly category reports, yearly data, budgets, anchored recurring drafts/subscriptions, native reminders              | Device reminder delivery and native interactions                                       |
| 7 Release       | Portable encrypted backups, CSV, PWA/cache/CSP, browser/core tests, audit and decoder compatibility patch              | Native signing, device acceptance, security review and upstream tooling advisories     |
| 8 Optional sync | Not introduced                                                                                                         | Authentication, encrypted protocol, conflict resolution, device management and backend |

Android includes an opt-in launcher summary widget; financial amounts are hidden initially. Launcher behavior remains a device test. iOS native capture/sharing/widgets are future work; no iOS binary was produced on Windows.

## Changes from the reference

- VND-only money avoids silently mixing currencies.
- One shared core package avoids empty architectural packages while keeping platform imports out of business logic.
- Atomic encrypted snapshots simplify portable backups and prevent partial transfer writes. Normalize only after profiling and designing migrations.
- Native standard controls and StyleSheet replace NativeWind/Victory/Gorhom for this first implementation; those libraries were not claimed as installed.
- Recurring schedules produce drafts and retain their original day through short months.
- Browser tabs acquire exclusive editing ownership; demo mode cannot replace an existing vault.
- Hoisted pnpm installation addresses Windows CMake path limits without global registry changes.
- Runtime dependency advisories were patched. Remaining SDK development-tooling constraints are recorded rather than hidden by incompatible major overrides.

Do not call all eight phases complete. Optional synchronization is absent, device acceptance is outstanding, receipt extraction is generic, and secondary copy is not fully localized. See [TESTING.md](TESTING.md) for release gates.

## UI refinement - 2026-12-01

Implemented the design-first interface upgrade across web and native styling. The forest rail, grouped financial summary, labelled tablet navigation, larger controls, month context, pending-review shortcut, chart table, and associated field errors preserve the existing domain and storage contracts. See [design brief](design/UI_REDESIGN.md) and [review evidence](design/UI_REVIEW.md). Native rendered acceptance still requires a physical device; the Android export is not a device check or a new standalone APK.
