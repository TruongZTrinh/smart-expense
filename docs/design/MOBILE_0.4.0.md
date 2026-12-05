# Smart Expense mobile 0.4.0 design brief

Scope: Android/mobile UI only, explicitly confirmed by owner. Preserve shared money, encryption, storage identities, document review, duplicate confirmation, manual entry, transfers, budgets, recurring, filters, backup/restore, CSV, privacy and settings. The MB/OCR fix remains part of this work. Previously staged web stays unchanged.

Audience/tasks: personal VND ledger; add a transaction, scan image/PDF, correct amount/date/account and review history. Current phone evidence shows excessive instructions above drafts, weak amount hierarchy and repeated full-width actions. The Android transaction form also hides account/type controls in a platform branch; restore these visibly.

Direction: keep established forest/mint identity, use light surfaces and strong tabular money typography, calmer content spacing, compact labelled source actions, a visible review queue and one primary review action per draft. Considered a camera-first full-screen scanner and an import/review inbox; chose the inbox because it supports screenshot/PDF batches and manual correction. No decorative photography, paid assets, new fonts or libraries. Search suggestions for glass/handwritten marketing were rejected as unsuitable for a ledger.

Representative screen: Scan. Hierarchy: heading; screenshot action with camera/files alternatives; processing/cancel state; review queue with prominent amount and explicit missing-field state; quick text and format limits in disclosures. Warnings remain available, missing money stays explicit. Extend the same spacing/type/actions to Home, history, wallets/reports/settings and editor. Gate should explain device storage without implementation terminology.

Tokens: existing semantic light/dark palette retained. System sans, 30px screen heading, 28-34px prominent amount, 16px inputs/body, 13px metadata; 4/8/12/16/24 spacing; 16/22px panel radii; 48dp minimum actions. Small-screen wrapping and font scaling supported, no fixed-height text containers. No new animation; retain reduced-motion modal behavior.

Form: amount first, type/account always available, dropdown category, secondary bank/reference/document metadata progressively disclosed. Retain all correction fields, duplicate safeguard and error messages. Keep keyboard dismissal and close/cancel reachable. Do not persist source screenshots for UI previews.

QA plan: exact packaged APK on dedicated synthetic Android emulator; blue MB fixture through real file picker, review/save, screenshots for representative screens and both themes; history/filter/manual edit regression, large text and narrow phone. Self-review, not independent certification. Physical OPPO OCR and TalkBack remain owner acceptance unless directly evidenced.

Owner supplied D:/PersonalProjects/TPT-app-icons/smart-expense.png during implementation. Use exact PNG for Android/in-app icon and a 7% opacity decorative welcome backdrop. Maintain forest/mint functional surfaces for readability. No pixel edits or external upload; provenance in mobile-icon-provenance.json.
