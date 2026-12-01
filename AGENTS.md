# SmartExpense

Local-first personal expense tracking for Vietnam. No investments, lending, crypto, financial advice or third-party analytics. The reference is guidance; docs/IMPLEMENTATION_PLAN.md records actual status.

Use strict TypeScript, pnpm workspaces, shared integer VND calculations in packages/core, Next.js and Expo development builds. No backend until synchronization is explicitly implemented. Never imply that independent device vaults synchronize.

All capture processing stays on device. Never store raw screenshots, raw OCR text, OTPs or banking credentials. Confirm all parsed candidates. Encrypt persisted financial data. Keep keys in memory on web; SQLCipher and authenticated SecureStore on native. Never log financial content.

Use shared semantic tokens, accessible labels and focus, native touch targets, light/dark themes and reduced motion. Review rendered screens before claiming visual QA. Test financial and parsing changes, run typechecks and builds, and report device tests separately from bundling.

Do not mark native permissions, Android service lifecycle, biometric security or OCR accuracy verified without device evidence. Use only synthetic fixtures. No cloud infrastructure, paid AI, Docker, Rust, Kubernetes or Redis is needed.
