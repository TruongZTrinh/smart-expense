# **Smart Expense Tracker — Implementation Plan v2.0**

## **1. Product vision**

Build a modern, intelligent personal expense tracking application for **Web, Android and eventually iOS**, focused on simplifying daily financial management through automatic transaction recognition.

The application should combine:

- The simplicity of Money Tracker.
- The automation capabilities of K2 Wallet.
- Premium, modern and intuitive UI/UX.
- Local-first processing and privacy-first architecture.

**Core philosophy: Simple, Smart, Fast, Private.**

The application must not become an all-in-one financial super app. Do not implement investment tracking, stock trading, cryptocurrency tracking, debt management, asset management, group expenses or other advanced financial modules.

## **2. Technology stack**

### **Shared foundation**

| Technology      | Purpose                                   |
| --------------- | ----------------------------------------- |
| TypeScript      | Primary programming language, strict mode |
| Node.js LTS     | Development runtime                       |
| pnpm            | Package management                        |
| Turborepo       | Monorepo orchestration and build caching  |
| Zod             | Shared schema and data validation         |
| Zustand         | UI state management                       |
| React Hook Form | Form management                           |
| date-fns        | Date and time processing                  |
| i18next         | Vietnamese and English localization       |
| ESLint          | Code quality                              |
| Prettier        | Code formatting                           |
| Vitest          | Shared business logic testing             |
| GitHub Actions  | Continuous integration                    |

### **Web application**

| Technology         | Purpose                            |
| ------------------ | ---------------------------------- |
| Next.js App Router | Web application framework          |
| React              | UI framework                       |
| Tailwind CSS       | Styling                            |
| shadcn/ui          | Accessible UI component foundation |
| Motion             | Animations and transitions         |
| Lucide React       | Icons                              |
| Recharts           | Financial charts and visualization |
| Dexie.js           | IndexedDB database management      |
| Web Crypto API     | Local data encryption              |
| Tesseract.js       | Offline browser OCR                |
| Web Workers        | Background OCR processing          |
| Canvas API         | Image preprocessing                |
| Service Worker     | Offline functionality              |
| PWA                | Installable web application        |
| Playwright         | End-to-end testing                 |

Next.js supports static exports, allowing us to deploy the initial web application without maintaining a backend server. Offline functionality requires explicit service worker and asset caching configuration.&#x20;

[image](https://www.google.com/s2/favicons?domain=https://nextjs.org&sz=32)

Next.js+1

### **Mobile application**

| Technology                   | Purpose                                     |
| ---------------------------- | ------------------------------------------- |
| React Native                 | Cross-platform mobile framework             |
| Expo                         | Development and native build tooling        |
| Expo Router                  | File-based navigation                       |
| NativeWind                   | Mobile styling                              |
| React Native Reanimated      | High-performance animations                 |
| React Native Gesture Handler | Gestures                                    |
| Gorhom Bottom Sheet          | Quick-entry and confirmation sheets         |
| Lucide React Native          | Icons                                       |
| Victory Native               | Financial charts                            |
| React Native Skia            | Chart rendering and selected visualizations |
| Expo SQLite                  | Local database                              |
| SQLCipher                    | Database encryption                         |
| Drizzle ORM                  | Database queries and migrations             |
| Google ML Kit                | On-device OCR                               |
| Expo Image Picker            | Image selection                             |
| Expo Image Manipulator       | Image preprocessing                         |
| Expo Sharing                 | Screenshot sharing integration              |
| Expo SecureStore             | Encryption key storage                      |
| Expo LocalAuthentication     | Biometric authentication                    |
| Expo FileSystem              | Local file management                       |
| Expo Notifications           | Local reminders                             |
| Expo Haptics                 | Interaction feedback                        |
| Kotlin                       | Android-specific native modules             |
| Maestro                      | Mobile end-to-end testing                   |

Use **Expo Development Builds**, not Expo Go as the primary development environment. SQLCipher and custom native integrations require native build configuration. Incoming screenshot sharing should be tested early.&#x20;

[image](https://www.google.com/s2/favicons?domain=https://docs.expo.dev&sz=32)

Expo documentation+1

### **Future backend — optional**

| Technology  | Purpose                                            |
| ----------- | -------------------------------------------------- |
| NestJS      | Backend API                                        |
| PostgreSQL  | Cloud database                                     |
| Drizzle ORM | Database access and migrations                     |
| REST API    | Communication between applications                 |
| OpenAPI     | API documentation                                  |
| Argon2id    | Password hashing, if using password authentication |
| WebSocket   | Optional real-time synchronization                 |

The backend will only be introduced when cross-device synchronization is required.

### **Technologies explicitly excluded**

| Technology              | Reason                                       |
| ----------------------- | -------------------------------------------- |
| Rust                    | No demonstrated performance bottleneck       |
| Flutter                 | React Native enables shared TypeScript logic |
| Paid AI APIs            | Local OCR is sufficient initially            |
| Redis                   | No caching infrastructure required           |
| Kubernetes              | Unnecessary infrastructure                   |
| Docker                  | Not required for initial development         |
| Microservices           | Excessive architectural complexity           |
| Redux                   | Zustand is sufficient                        |
| External analytics SDKs | Financial data privacy                       |

## **3. System architecture**

## **Smart Expense Tracker**

TypeScript · pnpm · Turborepo

**Web**

Next.js

Tailwind + shadcn/ui

Motion + Recharts

**Mobile**

React Native + Expo

NativeWind

Reanimated + Skia

### **Shared TypeScript Core**

Finance calculations

Transaction parsing

Categorization

Duplicate detection

Validation

Storage contracts

Localization

Design tokens

**Tesseract.js**

Browser OCR

**IndexedDB**

Dexie + Web Crypto

**Google ML Kit**

Native OCR

**SQLite**

Drizzle + SQLCipher

Optional future layer

**NestJS + PostgreSQL**

Encrypted synchronization

### **Architectural principles**

Use a single repository for both applications. Share business logic, types, validation, transaction parsers, financial calculations and design tokens.

Keep UI components and platform integrations separate. Web and mobile should have the same visual identity but should not be forced to use identical layouts.

Expo supports pnpm-based monorepos through its Metro configuration.&#x20;

[image](https://www.google.com/s2/favicons?domain=https://docs.expo.dev&sz=32)

Expo documentation

## **4. Project structure**

```
SmartExpense/
├── apps/
│   ├── web/
│   │   ├── src/
│   │   │   ├── app/
│   │   │   ├── components/
│   │   │   ├── features/
│   │   │   ├── adapters/
│   │   │   ├── stores/
│   │   │   └── hooks/
│   │   └── public/
│   │       └── ocr/
│   │
│   └── mobile/
│       ├── app/
│       ├── src/
│       │   ├── components/
│       │   ├── features/
│       │   ├── adapters/
│       │   ├── stores/
│       │   └── hooks/
│       ├── modules/
│       │   ├── native-ocr/
│       │   ├── share-intent/
│       │   └── bank-notifications/
│       └── assets/
│
├── packages/
│   ├── core/
│   │   ├── transactions/
│   │   ├── accounts/
│   │   ├── categories/
│   │   ├── budgets/
│   │   ├── reports/
│   │   └── recurring/
│   │
│   ├── transaction-parser/
│   │   ├── banks/
│   │   ├── wallets/
│   │   ├── notifications/
│   │   ├── receipts/
│   │   └── generic/
│   │
│   ├── contracts/
│   ├── validation/
│   ├── design-tokens/
│   ├── localization/
│   └── test-fixtures/
│
├── docs/
│   ├── PRODUCT_REQUIREMENTS.md
│   ├── IMPLEMENTATION_PLAN.md
│   ├── TECH_STACK.md
│   ├── ARCHITECTURE.md
│   ├── DATABASE_SCHEMA.md
│   ├── DESIGN_SYSTEM.md
│   ├── SECURITY.md
│   ├── OCR_ENGINE.md
│   └── TESTING.md
│
├── .github/workflows/
├── AGENTS.md
├── README.md
├── package.json
├── pnpm-workspace.yaml
├── pnpm-lock.yaml
└── turbo.json
```

Add `apps/api/` only when implementing synchronization. Do not create unnecessary empty packages or infrastructure.

## **5. Product feature scope**

The application will focus on five main modules.

**Overview**

Total tracked balance, income, expenses, monthly budget and recent transactions.

**Transactions**

Transaction history, manual entry, categories, filters, search, editing and deletion.

**Smart Capture**

Screenshot OCR, bank notifications, receipt scanning, natural language input and automatic categorization.

**Reports & Budget**

Spending charts, monthly comparisons, category analysis and budget limits.

**Accounts**

Bank accounts, cash, e-wallets, internal transfers and recurring expenses.

Security, backups, appearance, language and synchronization settings will be placed inside Settings rather than adding more navigation tabs.

### **Feature priorities**

| Feature                       | Priority | Platform |
| ----------------------------- | -------- | -------- |
| Dashboard                     | P0       | Both     |
| Income and expense tracking   | P0       | Both     |
| Manual transaction entry      | P0       | Both     |
| Multiple accounts             | P0       | Both     |
| Custom categories             | P0       | Both     |
| Search and filters            | P0       | Both     |
| Internal account transfers    | P0       | Both     |
| Screenshot OCR                | P0       | Both     |
| MB Bank recognition           | P0       | Both     |
| Duplicate detection           | P0       | Both     |
| Screenshot share intent       | P0       | Mobile   |
| Encrypted local storage       | P0       | Both     |
| Basic financial reports       | P0       | Both     |
| Encrypted backup and restore  | P0       | Both     |
| Bank notification recognition | P1       | Android  |
| Multiple bank support         | P1       | Both     |
| Automatic categorization      | P1       | Both     |
| Monthly budgets               | P1       | Both     |
| Batch OCR                     | P1       | Both     |
| Natural language input        | P1       | Both     |
| Recurring expenses            | P1       | Both     |
| Subscription tracking         | P1       | Both     |
| Physical receipt recognition  | P2       | Both     |
| CSV import and export         | P2       | Both     |
| Cross-device synchronization  | P2       | Both     |
| Home screen widgets           | P2       | Mobile   |

P0 represents the first usable release. P1 improves daily automation. P2 represents useful extensions rather than additional advanced finance modules.

## **6. Implementation roadmap**

We will develop both platforms within the same repository, with web UI implementation slightly ahead of mobile. Each major feature should eventually be completed and tested on both platforms before moving on.

### **Phase 1 — Project foundation**

**Goal:** Establish a stable development environment and shared architecture.

| Task                               | Technology                 |
| ---------------------------------- | -------------------------- |
| Initialize monorepo                | pnpm + Turborepo           |
| Initialize web application         | Next.js                    |
| Initialize mobile application      | React Native + Expo        |
| Configure shared packages          | TypeScript                 |
| Define shared schemas              | Zod                        |
| Configure code quality             | ESLint + Prettier          |
| Configure automated testing        | Vitest + GitHub Actions    |
| Configure mobile development build | Expo + Android Studio      |
| Establish design tokens            | TypeScript + CSS variables |
| Create project documentation       | Markdown + AGENTS.md       |

Deliverables:

- Both applications build and run successfully.
- Shared TypeScript packages work on both platforms.
- Native OCR and SQLCipher compatibility are verified through a proof of concept.
- Development conventions and security requirements are documented.

### **Phase 2 — Design system and application shell**

**Goal:** Establish a premium and consistent visual identity before implementing feature screens.

| Web                  | Mobile                     |
| -------------------- | -------------------------- |
| Tailwind CSS         | NativeWind                 |
| shadcn/ui            | Reusable native components |
| Motion               | Reanimated                 |
| Lucide React         | Lucide React Native        |
| CSS Grid and Flexbox | Native Flexbox             |
| Responsive sidebar   | Bottom tab navigation      |
| Dialogs and popovers | Gorhom Bottom Sheet        |

Implement shared typography, semantic colors, spacing, icons, animation guidelines, light/dark themes, accessibility, skeleton loading states and empty states.

Navigation structure:

**Web**

Overview

Transactions

Smart Capture

Reports

Accounts

Settings

**Mobile**

Screen content

Home

History

Scan

Reports

Wallets

**Completion criteria:** Responsive web shell and native mobile shell, consistent design language, functional navigation and themes.

### **Phase 3 — Core expense tracker**

**Goal:** Build a fully functional replacement for traditional manual expense trackers.

| Feature                | Technology              |
| ---------------------- | ----------------------- |
| Financial calculations | Shared TypeScript core  |
| Transaction validation | Zod                     |
| Transaction forms      | React Hook Form         |
| Application state      | Zustand                 |
| Web persistence        | Dexie + IndexedDB       |
| Mobile persistence     | SQLite + Drizzle        |
| Web encryption         | Web Crypto API          |
| Mobile encryption      | SQLCipher + SecureStore |
| Date processing        | date-fns                |
| Web charts             | Recharts                |
| Mobile charts          | Victory Native          |

Implement income, expenses, internal transfers, accounts, custom categories, transaction history, search, editing, deletion and monthly summaries.

Financial calculations must come from the same shared core package on both platforms.

**Completion criteria:** Users can track income and expenses offline, with correct account balances and persistent encrypted storage.

### **Phase 4 — Smart Capture and OCR**

**Goal:** Eliminate manual entry for banking transactions.

| Component                  | Technology                         |
| -------------------------- | ---------------------------------- |
| Web OCR                    | Tesseract.js                       |
| Mobile OCR                 | Google ML Kit Text Recognition v2  |
| Web image preprocessing    | Canvas API                         |
| Mobile image preprocessing | Expo Image Manipulator             |
| Background web processing  | Web Workers                        |
| Image selection            | Expo Image Picker                  |
| Screenshot sharing         | Expo Sharing / native share intent |
| Transaction parsing        | Shared TypeScript                  |
| Field validation           | Zod                                |
| Duplicate detection        | Shared matching engine             |
| Provider-specific rules    | Modular bank parsers               |

For web, self-host Tesseract worker, WASM and Vietnamese/English language files. For Android, use the bundled ML Kit model to avoid requiring an initial model download.&#x20;

[image](https://www.google.com/s2/favicons?domain=https://github.com&sz=32)

GitHub+1

**Import banking screenshot**

**Preprocess image**

**Recognize text locally**

**Identify bank and layout**

**Extract transaction fields**

**Validate and detect duplicates**

**Quick confirmation**

**Save encrypted transaction**

Start with MB Bank, then gradually introduce Vietcombank, Techcombank, BIDV, ACB, MoMo and other popular Vietnamese providers.

The parser must distinguish transaction time from the phone's status bar time, identify successful transactions, recognize multiple currency amounts correctly and flag uncertain information rather than guessing.

**Completion criteria:** A user can import a banking screenshot and save a transaction without manually entering its amount or date.

### **Phase 5 — Smart automation**

**Goal:** Make everyday expense tracking nearly automatic.

| Feature                   | Technology                                   |
| ------------------------- | -------------------------------------------- |
| Read bank notifications   | Kotlin + NotificationListenerService         |
| React Native integration  | Expo Modules API                             |
| Notification parsing      | Shared TypeScript parser                     |
| Background event handling | Native Android service                       |
| Automatic categorization  | Local rule-based engine                      |
| Learned preferences       | Local database                               |
| Natural language entry    | TypeScript + Regex                           |
| Batch screenshot import   | OCR processing queue                         |
| Duplicate detection       | Reference matching + transaction fingerprint |

Android's notification listener API allows an authorized application to receive notification events from the system.&#x20;

[image](https://www.google.com/s2/favicons?domain=https://developer.android.com&sz=32)

Android Developers

The native service must work independently of the foreground React Native screen. It should filter approved banking packages immediately and persist only sanitized transaction candidates to an appropriately protected queue.

Never capture or retain OTPs or unrelated notifications.

Example natural language input:

> Ăn sáng 35k, cà phê 25k, đổ xăng 50k.

The application should create three transaction drafts without requiring an external AI model.

**Completion criteria:** Supported banking notifications generate transaction drafts automatically, and importing a screenshot of the same transaction does not create a duplicate.

### **Phase 6 — Reports, budgets and recurring expenses**

**Goal:** Help users understand and control everyday spending without turning the product into an advanced financial platform.

| Feature                  | Technology             |
| ------------------------ | ---------------------- |
| Spending calculations    | Shared TypeScript core |
| Web visualization        | Recharts + Motion      |
| Mobile visualization     | Victory Native + Skia  |
| Budget rules             | TypeScript + Zod       |
| Recurring expense engine | TypeScript + date-fns  |
| Local mobile reminders   | Expo Notifications     |
| Data querying            | Dexie / Drizzle        |

Implement monthly and yearly reports, category breakdowns, spending comparisons, simple category budgets, recurring income and expenses, and subscription reminders.

Monthly expenses

# **2,550,000 ₫**

Monthly budget

## **5,000,000 ₫**

51% used

2,450,000 ₫ remaining

**Spending by category**

Food & drinks

40%

Shopping

25%

Transportation

15%

Subscriptions

10%

Other

10%

Illustrative report design using sample data.

**Completion criteria:** Users can easily understand where their money goes and monitor monthly spending limits.

### **Phase 7 — Security, optimization and release**

**Goal:** Prepare both applications for reliable daily usage.

| Task                     | Technology                                         |
| ------------------------ | -------------------------------------------------- |
| Encrypted backups        | Authenticated encryption + versioned backup format |
| Web vault                | Web Crypto API                                     |
| Mobile app lock          | Expo LocalAuthentication                           |
| Secure encryption keys   | Expo SecureStore                                   |
| Offline web installation | PWA + Service Worker                               |
| CSV import/export        | Papa Parse                                         |
| Web testing              | Playwright                                         |
| Mobile testing           | Maestro                                            |
| Core testing             | Vitest                                             |
| Dependency checks        | pnpm audit + Dependabot                            |
| Web deployment           | Cloudflare Pages or compatible static hosting      |
| Android deployment       | Locally built signed APK                           |

Test application startup, large transaction histories, OCR processing, encryption, database migrations, interrupted imports, backup recovery, airplane mode and Android background restrictions.

**Completion criteria:** Both applications are stable, secure enough for the intended threat model, responsive and usable offline.

### **Phase 8 — Optional cross-device synchronization**

**Goal:** Allow transactions recorded on mobile to appear on the web application automatically.

| Component         | Technology                                |
| ----------------- | ----------------------------------------- |
| Backend           | NestJS                                    |
| Database          | PostgreSQL                                |
| ORM               | Drizzle                                   |
| API               | REST + OpenAPI                            |
| Authentication    | Established authentication implementation |
| Synchronization   | Versioned records + sync queues           |
| Data protection   | Client-side authenticated encryption      |
| Real-time updates | WebSocket, only if necessary              |

Implement device management, authentication, encrypted synchronization, conflict resolution and offline retry mechanisms.

This phase is important if you want to use both web and mobile interchangeably. Until then, each device has independent local storage, with encrypted backup/import as the transfer mechanism.

## **7. Database design**

Keep the database focused on expense tracking.

| Table                    | Purpose                                     |
| ------------------------ | ------------------------------------------- |
| `accounts`               | Cash, bank accounts and wallets             |
| `transactions`           | Income, expenses and transfers              |
| `categories`             | Expense and income categories               |
| `import_records`         | Screenshot and notification import metadata |
| `categorization_rules`   | Learned classification preferences          |
| `budgets`                | Monthly spending limits                     |
| `recurring_transactions` | Recurring income and expenses               |
| `settings`               | User preferences                            |
| `tags`                   | Optional transaction labels                 |
| `sync_metadata`          | Future synchronization                      |

Subscriptions can initially be represented as recurring expenses instead of creating a separate complex module.

### **Shared transaction model**

```
export interface Transaction {
  id: string;

  type: "income" | "expense" | "transfer";

  amountMinor: number;
  currency: string;

  accountId: string;
  destinationAccountId?: string;
  categoryId?: string;

  title: string;
  note?: string;

  occurredAt: string;

  source:
    | "manual"
    | "screenshot"
    | "notification"
    | "receipt"
    | "text"
    | "csv"
    | "recurring";

  status: "pending" | "confirmed";

  provider?: string;
  fingerprint?: string;

  createdAt: string;
  updatedAt: string;
  deletedAt?: string;

  version: number;
}
```

Store monetary values as integers, not floating-point numbers. Internal transfers must not count toward income or expenses.

## **8. Security requirements**

| Requirement               | Implementation                        |
| ------------------------- | ------------------------------------- |
| Local OCR                 | Tesseract.js / ML Kit                 |
| Encrypted mobile database | SQLCipher                             |
| Mobile encryption keys    | SecureStore                           |
| Web encryption            | AES-GCM via Web Crypto                |
| Web key derivation        | PBKDF2 with appropriate parameters    |
| Biometric lock            | LocalAuthentication                   |
| Duplicate fingerprints    | Keyed hashing where appropriate       |
| Temporary image cleanup   | Platform file adapters                |
| Network security          | Restrictive CSP + HTTPS               |
| Backups                   | Password-protected encrypted files    |
| Dependency security       | Audits and pinned dependency versions |

Banking screenshots must never be uploaded to an external OCR or generative AI service.

Do not store full account numbers, raw OCR text or original screenshots unless a specific feature genuinely requires them. Never store banking passwords, PINs or OTPs.

Browser encryption does not protect an unlocked application from compromised JavaScript. Mobile biometric authentication must also protect access to encryption keys rather than merely hiding the UI.

## **9. Development progress tracker**

Development progress

# **0 / 8**

Reset

**Phase 1: Project foundation**

pnpm · Turborepo · TypeScript · Expo · Next.js

**Phase 2: Design system**

Tailwind · shadcn/ui · NativeWind · Reanimated

**Phase 3: Core expense tracker**

Zod · Zustand · Dexie · SQLite · Drizzle

**Phase 4: Smart Capture**

Tesseract.js · ML Kit · TypeScript parsers

**Phase 5: Smart automation**

Kotlin · NotificationListenerService · Local rules

**Phase 6: Reports and budgets**

Recharts · Victory Native · date-fns

**Phase 7: Security and release**

SQLCipher · Web Crypto · Playwright · Maestro

**Phase 8: Optional synchronization**

NestJS · PostgreSQL · REST API

## **10. Development environment**

Since you use VS Code with Codex and Antigravity with Gemini, both coding agents should work from the same repository and follow the same project documentation.

Required local tools:

| Tool                    | Required    |
| ----------------------- | ----------- |
| Git                     | Yes         |
| Node.js LTS             | Yes         |
| pnpm                    | Yes         |
| Android Studio          | Yes         |
| Android SDK             | Yes         |
| Compatible JDK          | Yes         |
| VS Code / Antigravity   | Yes         |
| Physical Android device | Recommended |
| WSL2                    | No          |
| Docker                  | No          |
| Rust toolchain          | No          |
| PostgreSQL              | Later       |
| Paid AI API             | No          |

Use your physical Android phone for native OCR, screenshot sharing and notification testing rather than relying entirely on an emulator.

## **11. Final instructions for the coding agents**

Add these rules to `AGENTS.md`:

# Project Development Rules

## Product scope

Build a premium Smart Expense Tracker for web and mobile. The product must focus on everyday income and expense tracking, automatic transaction capture, categorization, spending reports, simple budgeting and recurring expenses.

Do not turn the application into a financial super app. Do not implement investment tracking, cryptocurrency, debt management, group expenses, asset management or AI financial advisory features.

## Mandatory technology stack

Shared:

- TypeScript strict mode
- pnpm workspaces
- Turborepo
- Zustand
- Zod
- React Hook Form
- date-fns
- i18next
- Vitest

Web:

- Next.js App Router
- Tailwind CSS
- shadcn/ui
- Motion
- Lucide React
- Recharts
- Dexie and IndexedDB
- Web Crypto API
- Tesseract.js
- Web Workers
- PWA and Service Worker
- Playwright

Mobile:

- React Native
- Expo Development Builds
- Expo Router
- NativeWind
- React Native Reanimated
- React Native Gesture Handler
- Gorhom Bottom Sheet
- Lucide React Native
- Victory Native and Skia
- Expo SQLite with SQLCipher
- Drizzle ORM
- Google ML Kit
- Expo Image Picker
- Expo Image Manipulator
- Expo Sharing
- Expo SecureStore
- Expo LocalAuthentication
- Expo FileSystem
- Expo Notifications
- Kotlin native modules
- Maestro

Future backend:

- NestJS
- PostgreSQL
- Drizzle ORM
- REST API and OpenAPI

Do not introduce the future backend until the synchronization phase.

Verify package compatibility, choose mutually compatible stable versions and commit the lockfile. Do not blindly install the latest version of every dependency.

## Architecture

Use one modular TypeScript monorepo containing separate web and mobile applications.

Share financial calculations, transaction parsing, validation, categorization, data models, storage contracts, localization and design tokens.

Keep platform-specific integrations inside adapters.

Implement web and mobile feature-by-feature. Develop the web interface slightly ahead of mobile while validating native mobile dependencies early.

## Security

All OCR and transaction recognition must execute locally.

Do not send banking screenshots, notification content or financial records to third-party AI services.

Encrypt sensitive local data.

Never collect banking credentials or OTPs.

Use synthetic screenshots and transaction samples in Git repositories, coding prompts and automated tests.

Do not log sensitive data.

Require user confirmation for uncertain OCR results. Auto-save must be opt-in and must only be enabled after sufficient parser testing.

## UI/UX

Maintain a premium, minimal, visual-first design.

Avoid text-heavy interfaces, generic dashboard templates, excessive navigation items, inconsistent spacing and unnecessary complexity.

Use meaningful animations, responsive layouts, native gestures, accessible components, light and dark themes, and polished loading and empty states.

Maintain a shared design system.

Prioritize speed and simplicity over adding more features.

## Engineering workflow

Follow the approved IMPLEMENTATION_PLAN.md.

Implement one phase at a time.

Before introducing a new dependency, verify its necessity, maintenance status, license, security considerations and compatibility.

Do not introduce Rust, Docker, Redis, Kubernetes, microservices or paid AI APIs without explicit approval.

Test both platforms after changing shared business logic.

Maintain database migrations, atomic transaction operations and integer-based monetary calculations.

Report completed work, test results, compatibility issues, security limitations and remaining tasks accurately.

Do not mark a feature as completed until its acceptance criteria pass.

Every new feature must directly improve the user's ability to record, understand or control everyday spending.

## **12. Final architecture decisions**

| Decision             | Final selection            |
| -------------------- | -------------------------- |
| Product              | Smart Expense Tracker      |
| Web                  | Next.js                    |
| Mobile               | React Native + Expo        |
| Backend              | NestJS — later             |
| Primary language     | TypeScript                 |
| Native language      | Kotlin, where required     |
| Repository           | Single monorepo            |
| OCR                  | Tesseract.js + ML Kit      |
| Storage              | IndexedDB + SQLite         |
| Encryption           | Web Crypto + SQLCipher     |
| Development approach | Web and mobile in parallel |
| Design               | Premium minimalist         |
| Processing           | Local-first                |
| Initial API cost     | 0₫                         |
| Advanced finance     | Excluded                   |
| Rust                 | Not required               |

The named libraries are our selected technical direction, but their exact versions and native compatibility must be verified during Phase 1. OCR accuracy, security and performance have not yet been tested.

**This is the revised implementation plan I would use for the project.** It retains a strong technical foundation while keeping the product focused on its original purpose: recording and managing daily expenses with as little manual effort as possible.
