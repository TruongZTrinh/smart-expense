# Architecture

Current Android preview (0.3.1 and later, including 0.4.0): bank notification capture is disabled. The notification-listener service is not registered; its historical implementation remains in source. Queue/service descriptions below document the retained design, not an available feature in the current preview.

Local-only monorepo. No API, analytics, cloud OCR or sign-in service. Shared TypeScript deliberately contains no browser, React Native or database imports.

`UI → shared validation/finance/parser → platform storage adapter`

Web uses Next.js App Router static export, React, Zustand, React Hook Form + Zod, Radix/shadcn-style accessible dialogs, Tailwind with semantic CSS, Motion reduced-motion configuration, Lucide, Recharts, Dexie and Web Crypto. Fonts and OCR binaries are local files. PWA installation and asset caching are explicit, not inferred from static export.

Native uses Expo 55 development builds with React Native 0.83.10 / React 19.2.0 from Expo's compatibility matrix. Expo Router hosts the app; native UI uses semantic StyleSheet tokens and system typography. FlatList virtualizes transaction history. Native forms use platform dialogs and Zod business validation. SQLite is accessed through Drizzle; SQLCipher is mandatory. ML Kit uses the bundled Latin text model (Vietnamese diacritics require field review).

The library list in the reference is guidance. NativeWind, Victory/Skia and Gorhom were not added solely to duplicate styling or simple reports. Native chart bars/progress, standard forms and native dialogs keep the first build smaller and simpler. This is a deliberate implementation change, not a claim those libraries were installed.

## Data boundaries

All amounts are whole VND safe integers. There are no exchange rates. Accounts can have negative balances. Transfers affect both account balances and are excluded from income/expense totals. Pending and deleted entries do not affect balances. Month grouping uses fixed Vietnam time (+07:00), independent of the machine's timezone.

Web persists one authenticated encrypted, versioned ledger snapshot in an IndexedDB transaction. Native persists the same logical snapshot in SQLCipher using an atomic Drizzle upsert. This simplifies cross-platform backup interchange and avoids partial transfer writes. `LedgerSchema` checks IDs, references, names, valid dates and safe aggregate money bounds. A future normalized database must migrate schemaVersion rather than reinterpret existing records. Snapshot rewriting is a known scaling limit; profile before claiming very large-history performance.

Web owns a Web Lock while a vault is open. A second tab cannot unlock for concurrent editing. Changes serialize through a write queue. Keys are released after pending writes finish. Never overwrite an existing vault from demo mode.

Recurring schedules generate pending drafts on unlock, with a stable recurring reference per due date. Monthly schedules retain the original day across short months. Generation is capped at 366 missed occurrences per unlock to bound work. No charge or transfer happens automatically.

## Native boundary

Kotlin is limited to bundled OCR, incoming image intent handling, native date/time pickers, notification filtering/queueing, and a launcher widget. No sensitive processing depends on a foreground JavaScript screen. Notification callbacks allow only known banking packages, reject OTP/PIN/authentication content, extract a signed monetary candidate, and persist only sanitized fields. Android Keystore AES-GCM protects the bounded candidate queue independently of the biometrically locked main database. Queue candidates must be reviewed and explicitly cleared.

The widget is opt-in and stores only an encrypted aggregate summary. Its amount is intentionally visible on the home screen after the user enables it. It refreshes on app use, not continuously in the background.

## Optional future work

Cross-device synchronization requires a separately designed authenticated encrypted protocol, conflict handling, tombstone retention, device management and recovery. No empty API project or dummy sync toggle is present. iOS native OCR/sharing/widget integration needs Swift/platform work and macOS testing.
