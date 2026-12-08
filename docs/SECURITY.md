# Security model

Current Android preview (0.3.1 and later, including 0.4.0): bank notification capture is disabled. The notification-listener service is not registered; its historical implementation remains in source. Queue/service descriptions below document the retained design, not an available feature in the current preview.

Protect persisted financial records against casual storage inspection and device file extraction while locked. This is not protection against compromised JavaScript, an unlocked session, root access, screen observation or a malicious browser extension.

## Web vault

- AES-256-GCM via Web Crypto; fresh random 96-bit IV per write.
- PBKDF2-HMAC-SHA256, 600,000 iterations, 128-bit random salt, 256-bit derived key. Minimum passphrase length 10; no recovery service.
- Authenticated domain/version string `smart-expense:v1`; the envelope schema pins format and KDF parameters and bounds arrays.
- CryptoKey is non-extractable and stays in memory. No key or plaintext ledger is stored in localStorage, IndexedDB or the service worker cache.
- Dexie stores only the versioned encrypted envelope. Writes serialize and replace atomically.
- Web Locks prevent concurrent editing by separate tabs. Automatic lock after five minutes idle, or one minute in the background.
- Static production headers restrict resource and connection origins. Inline Next.js boot scripts are allowed by build-generated hashes. WASM execution and local workers are allowed for OCR. Inline styles are required by the chart/layout libraries.

## Mobile vault

- Expo SQLite must expose SQLCipher; the adapter fails closed if cipher support is absent.
- A random 256-bit key is held in authenticated SecureStore, bound to this device. Biometric enrollment is required. Key retrieval requires OS authentication; changing enrollment may invalidate it.
- SQLCipher protects the database and WAL. Drizzle writes use bound values and a static schema.
- The SQLite connection closes and screen state clears after one minute in the background or explicit locking. This grace period permits gallery/file picker flows. A pending operation cannot save through a closed adapter.
- The candidate queue uses a separate, non-biometric Android Keystore AES-GCM key so the notification service works while the main vault is locked. Stored data is limited to title/provider, signed-amount direction, amount and event time. No raw notification text, OTPs or full account numbers are queued.

## Capture and interchange

No screenshots or raw OCR text are sent to any service. Web Canvas and worker buffers are discarded; native resized copies and backup-share cache files are removed after use. Original user photos are never deleted. Bank-derived long account-like numbers in titles are masked. Parser uncertainty is visible; all drafts need confirmation. Failed/unknown layouts are not evidence of a completed payment.

Backups use the same AES-GCM envelope across platforms, with a separate backup passphrase and salt. Native uses audited-library primitives (`@noble/ciphers`/`@noble/hashes`) because browser Web Crypto is not a shared native API. Browser exports are verified against the shared decryptor. Wrong passphrases and tampered ciphertext must fail before any ledger replacement. Restore validates the entire ledger and confirms replacement.

CSV is deliberately unencrypted and requires an explicit export. Formula-like cells are escaped. Imports validate every row before committing, resolve existing account/category names, and skip duplicates. File sizes and row counts are bounded.

## Operational limits

Back up before clearing browser/app data. There is no cloud recovery. No independent security audit has been performed. Browser accessibility and synthetic OCR tests do not establish biometric security or real-bank OCR accuracy. Native permissions, queue persistence under process death, biometric invalidation, widget visibility and SQLCipher file inspection require physical-device tests.

Runtime dependency advisories were patched during implementation (Zod, Drizzle, i18next and URI decoder). The CommonJS consumer of the ESM decoder has a retained pnpm patch in `patches/`. Re-run `pnpm audit --prod` before release. Expo development tooling may carry advisories that require an upstream-compatible SDK update; do not force incompatible transitive major versions merely to suppress audit output.
