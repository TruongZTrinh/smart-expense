import * as SQLite from "expo-sqlite";
import * as SecureStore from "expo-secure-store";
import * as LocalAuthentication from "expo-local-authentication";
import * as Crypto from "expo-crypto";
import { drizzle } from "drizzle-orm/expo-sqlite";
import { sqliteTable, integer, text } from "drizzle-orm/sqlite-core";
import { eq } from "drizzle-orm";
import { LedgerSchema, emptyLedger, type Ledger } from "@expense/core";
const snapshot = sqliteTable("ledger_snapshot", {
  id: integer("id").primaryKey(),
  payload: text("payload").notNull(),
  revision: integer("revision").notNull(),
});
const secureOptions = {
  requireAuthentication: true,
  keychainAccessible: SecureStore.WHEN_UNLOCKED_THIS_DEVICE_ONLY,
  authenticationPrompt: "Unlock your SmartExpense vault",
};
let database: SQLite.SQLiteDatabase | null = null;
let writes: Promise<void> = Promise.resolve();
export async function nativeVaultExists() {
  return SecureStore.getItemAsync("vault-created");
}
export async function openNativeVault(): Promise<Ledger> {
  if (
    !(await LocalAuthentication.hasHardwareAsync()) ||
    !(await LocalAuthentication.isEnrolledAsync())
  )
    throw Error(
      "Set up device biometrics before creating a vault. You can explore the demo meanwhile.",
    );
  let key = await SecureStore.getItemAsync("vault-key", secureOptions);
  const created = await nativeVaultExists();
  if (!key && created)
    throw Error(
      "Vault key is unavailable or biometrics changed. Restore a backup after resetting app data.",
    );
  if (!key) {
    key = Array.from(Crypto.getRandomBytes(32), (b) =>
      b.toString(16).padStart(2, "0"),
    ).join("");
    await SecureStore.setItemAsync("vault-key", key, secureOptions);
  }
  if (!/^[0-9a-f]{64}$/.test(key)) throw Error("Invalid vault key");
  const db = await SQLite.openDatabaseAsync("smart-expense.db");
  try {
    const cipher = await db.getFirstAsync<Record<string, string>>(
      "PRAGMA cipher_version",
    );
    if (!cipher || !Object.values(cipher).some(Boolean))
      throw Error(
        "SQLCipher is unavailable. Use a native development build, not Expo Go.",
      );
    await db.execAsync(`PRAGMA key = "x'${key}'";`);
    await db.execAsync(
      "PRAGMA journal_mode=WAL; CREATE TABLE IF NOT EXISTS ledger_snapshot (id INTEGER PRIMARY KEY, payload TEXT NOT NULL, revision INTEGER NOT NULL); PRAGMA user_version=1;",
    );
    const orm = drizzle(db);
    const rows = await orm.select().from(snapshot).where(eq(snapshot.id, 1));
    database = db;
    await SecureStore.setItemAsync("vault-created", "yes");
    return rows.length
      ? LedgerSchema.parse(JSON.parse(rows[0].payload))
      : emptyLedger();
  } catch (e) {
    await db.closeAsync();
    throw e;
  }
}
export function persistNative(l: Ledger) {
  const db = database;
  if (!db) throw Error("Unlock your vault first");
  const payload = JSON.stringify(LedgerSchema.parse(l));
  const task = writes
    .catch(() => {})
    .then(async () => {
      const orm = drizzle(db);
      await orm
        .insert(snapshot)
        .values({ id: 1, payload, revision: Date.now() })
        .onConflictDoUpdate({
          target: snapshot.id,
          set: { payload, revision: Date.now() },
        });
    });
  writes = task;
  return task;
}
export async function closeNativeVault() {
  await writes.catch(() => {});
  const db = database;
  database = null;
  if (db) await db.closeAsync();
}
