# Storage schema v1

The logical schema is `LedgerSchema` in `packages/core/src/index.ts`.

| Collection   | Required data                                                                                                                                                           |
| ------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| accounts     | ID, name, bank/cash/wallet kind, integer opening balance, display color                                                                                                 |
| categories   | ID, unique name, display color, icon key                                                                                                                                |
| transactions | ID, type, integer VND amount, account/destination/category, title, note, occurredAt, source, status, provider/reference, created/updated/deleted stamps, record version |
| budgets      | ID, category ID, YYYY-MM month, positive limit                                                                                                                          |
| recurring    | ID, type, amount, account/category, frequency, next date, optional original day anchor, active flag                                                                     |
| rules        | ID, merchant keyword, category ID                                                                                                                                       |
| settings     | locale, theme, overall budget, optional widget opt-in                                                                                                                   |

Web physical schema: Dexie database `SmartExpense`, version 1, object store `vault` with primary key `id`. The single `primary` record contains the authenticated encrypted envelope.

Native physical schema: SQLCipher `smart-expense.db`, `PRAGMA user_version=1`, table `ledger_snapshot(id INTEGER PRIMARY KEY, payload TEXT NOT NULL, revision INTEGER NOT NULL)`. The table payload is the logical schema JSON inside the encrypted database. Migrations must run after setting the database key.

Android capture queue: encrypted, bounded JSON candidates in private SharedPreferences; AES key stays in Android Keystore. Widget summary is a separate encrypted namespace. No screenshot table or raw notification/OCR archive exists.

Deleted transactions retain tombstones and do not affect balances. Accounts/categories referenced by existing records or schedules cannot be removed. Transfers are a single record with two account references, so a partial transfer is impossible in the storage adapter.
