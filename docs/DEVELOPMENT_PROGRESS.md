# Mobile 0.4.0 preview delivered - 2026-12-07

Mobile UI refreshed with owner-supplied icon and welcome backdrop, capture/review queue, clearer amounts and Android account/type controls. MB success-card parsing and local contrast retry included; 57 synthetic shared tests passed. Final signed two-ABI APK built, verified and copied to Delivery/Android-Previews-2026-12-04/smart-expense-0.4.0-preview-arm64.apk. Same package/signer as installable 0.3.1; no notification listener or broad storage/overlay permissions.

Pre-final native synthetic MB OCR/correction/save/history and theme/manual/filter/large-text flows passed. Exact final APK install and Home/Scan renders passed; full final OCR/save rerun remains incomplete because the emulator system repeatedly ANRed under severe host memory pressure. Dedicated emulator stopped. Physical ARM64/OEM stability, original image recognition, native security/TalkBack and lifecycle remain open. Web preview unchanged. See RELEASE_0.4.0.md, VALIDATION_0.4.0.md and android-0.4.0-artifact.json. Historical checkpoints below are retained.

---

# Android install compatibility patch - 2026-12-05

SmartExpense Android 0.3.1 (code 4) staged after owner-reported OPPO/Android13 installation failure and recalled sensitive-permission warning. Exact installer cause unconfirmed. Removed registered bank notification listener and unused overlay/broad-storage permissions; settings explain automatic bank notification capture is unavailable. Manual/image/PDF/OCR paths retained. Final build, signature/signer, compiled permission manifest, ZIP alignment and delivery copy hash passed. Owner installation/Play Protect acceptance still pending. Previous APKs and owner README preserved; no FIORA edits. Web/shared stay 0.3.0; other app code unchanged. See RELEASE_0.3.1.md and VALIDATION_0.3.1.md. New APK in Delivery/Android-Previews-2026-12-04/smart-expense-0.3.1-preview-arm64.apk.

---

# Smart Expense 0.3.0 preview delivery - 2026-12-04

Independent previews are staged: artifacts/android/smart-expense-0.3.0-preview-arm64.apk and artifacts/web/smart-expense-web-0.3.0. Usage: RELEASE_0.3.0.md. APK identity/version/ARM64 payload, embedded bundle and unchanged development signer verified; old APK retained. Web: 275 file hashes verified, three actual packaged PDF/OCR/encrypted-persistence journeys passed. No external publication or FIORA changes.

Evidence: 44 shared tests, three strict TypeScript projects, production web build, 18 complete production browser cases and 12 responsive/theme axe states passed. Final ARM64 release build passed. Separate x86_64 emulator build has identical JS and DEX payloads; actual system-picker PDF extraction, ML Kit image OCR, receipt review/save and history search passed using synthetic data in demo mode. Native light screenshots self-reviewed. This does not verify physical ARM64 startup, encrypted native vaults or biometrics.

Remaining acceptance: Android Sharesheet, camera/gallery, native dark/TalkBack, provider/OEM lifecycle and process-death recovery, physical ARM64 startup/security and real-document accuracy. The emulator could not launch the ARM64 APK through translation; x86_64 QA is separate. One background-process death interrupted the first picker attempt; a retry passed. Dedicated emulator is stopped; restart deferred because host RAM was approximately 420 MiB free. No owner data accessed. All-four-app objective remains incomplete. Other app source/artifacts unchanged.

Current records supersede historical checkpoints below. See VALIDATION_0.3.0.md and engineering/phase1/SmartExpense-documents-0.3.0-checkpoint.json.

---

# Active resumed checkpoint - 2026-12-04

Owner resumed Smart Expense after the explicit pause below. Continue only the four-priority-app scope. Smart Expense 0.3.0 source commit 5d1189c has 44 passing shared tests, all types/builds, 18 complete production browser cases and 12 responsive/theme axe states. The versioned web preview is staged; 275 file hashes and three actual packaged document/persistence browser journeys passed. Original owner README.md edit and old APKs are preserved.

The final Android build is resumed offline with the bounded wrapper --low-memory (one worker, 1 GiB heap) because FIORA is active. Do not stop FIORA/shared ADB or interpret an older generated APK as the final build. No 0.3.0 versioned APK staged yet; native runtime/emulator acceptance remains pending. After the build, preserve the ARM64 candidate before optional x86_64 QA, then finish artifact receipts, validation/progress, root feature matrix and source-head records. Do not restart already-passed web/shared checks without a new change or unresolved concern. No public release, user-vault access or physical phone actions.

---

# Paused at owner request - 2026-12-04

Owner requested closing all personal-app build/test processes and resuming another day. No further implementation or packaging should run until the owner resumes. Verified no personal-suite processes, File Hub/Content Hub/Account Hub/Smart Expense windows, dedicated emulators or listeners on 3100/5580/5582/58986/58987 remained. FIORA processes and shared ADB/Gradle used by FIORA were preserved.

Smart Expense functional source committed: 5d1189c13f32b13fb3d57c6869c3e63c288cde60 (0.3.0 multi-document pipeline). 44 shared tests, strict types, production web build and all 18 browser cases passed. Twelve responsive/theme axe states passed. Web preview staged at SmartExpense/artifacts/web/smart-expense-web-0.3.0; 275 file hashes checked and three actual packaged PDF/persistence browser journeys passed. Receipts: SmartExpense/docs/web-0.3.0-artifact.json and documents-packaged-web-validation.json. These receipts, the new guarded emulator helper and a product-local APK packaging option remain uncommitted. Existing owner README.md edit is unchanged.

Android: the first 0.3.0 ARM64 release build passed before the final OCR bitmap timeout fix. The final offline rebuild after that committed fix was interrupted before completion; docs/builds/android-20261204-092145.log ends around mergeDexRelease, and docs/documents-android-final.log has no success receipt. Do not infer that the final generated APK is current/complete. No versioned 0.3.0 APK has been staged. The old 0.2.0 APK remains protected. SmartExpenseDocsQA AVD was created under SmartExpense/.test-runtime/avd but never launched; no native/emulator runtime tests have been performed for this milestone.

On owner resume: inspect processes/build outputs before restarting; finish the final ARM64 build, preserve its candidate before optional x86_64 emulator build, perform native fixture/render QA, then stage the new signed-by-existing-development-key APK with the guarded packager. Finish validation/progress docs and update the root 56-row current-feature matrix/source-heads/final-verification; those root records still describe the previous File Hub milestone. Do not report the four-app objective complete. No physical phone/user vault, FIORA files, remote push, publication or unrelated app work is authorized by this pause.

---

# Active document milestone - 2026-12-03

Smart Expense 0.3.0 source implementation is active. Shared document classifier/parser registry, optional encrypted V1 document/item metadata, cross-document duplicate review, browser local text/scanned PDF import and Android PDFBox/PdfRenderer/ML Kit bridge are implemented. Camera/gallery/file/share entry paths and document correction forms are connected. Current shared suite: 44 passing synthetic tests; all three TypeScript projects passed. First production browser run proved local text/scanned PDF and offline processing; dark warning contrast and a test locator were fixed, full rerun pending. Native module compiled; standalone release is still building. No 0.3.0 artifact staged yet. Preserve pre-existing README.md edit and old APKs. Exact behavior/limits: DOCUMENT_PIPELINE_0.3.0.md; planned delivery instructions: RELEASE_0.3.0.md.

Next: final production web rebuild + complete browser regression; final idempotent manifest prebuild/native release; source commit excluding owner README; separate 0.3.0 artifacts with hash/signer checks; isolated native/emulator QA where possible; final receipts/checkpoints/matrix. No physical phone, owner vault, cloud API, publication or unrelated app work.

---

# Smart Expense development progress

Current milestone: 0.2.0 capture/review preview, 2026-12-01. Existing schema V1 and local encrypted storage/backup remain authoritative. Full execution request and current ecosystem checkpoint are at workspace root.

Implemented: typed conservative bank-layout profiles; labelled amount/date/recipient/reference extraction; field ambiguity/privacy bounds; provider/reference correction on both clients; explicit recipient-to-title action; reviewed duplicate override; bounded cancellable browser OCR with isolated failures and cleanup. Refined the web review layout from real screenshots. Android OS backup disabled for the new preview; original development artifact preserved.

Evidence: 24 shared tests; strict core/web/native TypeScript; formatting of touched files; production web and Android JS exports; 11 production browser tests including local synthetic OCR/offline/encryption and six capture-review responsive/a11y states. Current build/artifact details are recorded separately in VALIDATION_0.2.0.md and the native receipt, not inferred from this paragraph.

Next: complete native artifact inspection and owner device acceptance; future work includes real-bank quality evaluation, secondary localization, broader layout/receipt parsing and approved Account Hub subscription reconciliation. Manual/device acceptance does not block File Hub/Dev Hub/Prompt Hub implementation.

Historical phase implementation/evidence remains in IMPLEMENTATION_PLAN.md and VALIDATION.md. No owner production signing, hosted release, CI service run or public publication is claimed.
