import Dexie, { type Table } from "dexie";
import {
  deriveKey,
  EnvelopeSchema,
  LedgerSchema,
  type Ledger,
  type Envelope,
} from "@expense/core";
class VaultDB extends Dexie {
  vault!: Table<{ id: string; envelope: Envelope }, string>;
  constructor() {
    super("SmartExpense");
    this.version(1).stores({ vault: "id" });
  }
}
const db = new VaultDB();
const random = (n: number) => crypto.getRandomValues(new Uint8Array(n));
const aad = new TextEncoder().encode("smart-expense:v1");
async function webKey(bytes: Uint8Array) {
  return crypto.subtle.importKey(
    "raw",
    new Uint8Array(bytes),
    "AES-GCM",
    false,
    ["encrypt", "decrypt"],
  );
}
async function encrypt(
  ledger: Ledger,
  key: CryptoKey,
  salt: Uint8Array,
): Promise<Envelope> {
  const iv = random(12),
    data = new TextEncoder().encode(JSON.stringify(LedgerSchema.parse(ledger)));
  const ciphertext = await crypto.subtle.encrypt(
    { name: "AES-GCM", iv, additionalData: aad },
    key,
    data,
  );
  return {
    format: "smart-expense",
    version: 1,
    iterations: 600000,
    salt: Array.from(salt),
    iv: Array.from(iv),
    ciphertext: Array.from(new Uint8Array(ciphertext)),
  };
}
let key: CryptoKey | null = null,
  salt: Uint8Array | null = null;
let writes: Promise<void> = Promise.resolve();
let releaseOwnership: (() => void) | null = null;
async function ownVault() {
  if (releaseOwnership) return;
  if (!navigator.locks)
    throw Error(
      "This browser does not support safe vault locking. Use a current Chrome, Edge, Firefox or Safari.",
    );
  await new Promise<void>((resolve, reject) => {
    void navigator.locks
      .request("smart-expense-vault", { ifAvailable: true }, async (lock) => {
        if (!lock) {
          reject(
            Error(
              "This vault is already open in another tab. Lock that tab first.",
            ),
          );
          return;
        }
        await new Promise<void>((release) => {
          releaseOwnership = release;
          resolve();
        });
      })
      .catch(reject);
  });
}
export async function exists() {
  return Boolean(await db.vault.get("primary"));
}
export async function create(password: string, ledger: Ledger) {
  await ownVault();
  if (await exists()) {
    releaseOwnership?.();
    releaseOwnership = null;
    throw Error(
      "A vault already exists in this browser. Exit the demo and unlock it before changing records.",
    );
  }
  salt = random(16);
  const bytes = await deriveKey(password, salt);
  try {
    key = await webKey(bytes);
  } finally {
    bytes.fill(0);
  }
  await persist(ledger);
}
export async function unlock(password: string): Promise<Ledger> {
  await ownVault();
  const row = await db.vault.get("primary");
  if (!row) throw Error("No vault exists on this browser");
  const e = EnvelopeSchema.parse(row.envelope);
  const s = new Uint8Array(e.salt),
    bytes = await deriveKey(password, s);
  try {
    const k = await webKey(bytes);
    const plain = await crypto.subtle.decrypt(
      { name: "AES-GCM", iv: new Uint8Array(e.iv), additionalData: aad },
      k,
      new Uint8Array(e.ciphertext),
    );
    const ledger = LedgerSchema.parse(
      JSON.parse(new TextDecoder().decode(plain)),
    );
    key = k;
    salt = s;
    return ledger;
  } catch {
    releaseOwnership?.();
    releaseOwnership = null;
    throw Error("Unable to unlock. Check your passphrase.");
  } finally {
    bytes.fill(0);
  }
}
export function persist(ledger: Ledger) {
  const k = key,
    s = salt;
  if (!k || !s) return Promise.reject(Error("Vault is locked"));
  const snapshot = structuredClone(ledger);
  const task = writes
    .catch(() => {})
    .then(async () => {
      const envelope = await encrypt(snapshot, k, s);
      await db.vault.put({ id: "primary", envelope });
    });
  writes = task;
  return task;
}
export async function lock() {
  await writes.catch(() => {});
  key = null;
  salt = null;
  releaseOwnership?.();
  releaseOwnership = null;
}
export async function exportBackup(ledger: Ledger, password: string) {
  const s = random(16),
    bytes = await deriveKey(password, s);
  try {
    return await encrypt(ledger, await webKey(bytes), s);
  } finally {
    bytes.fill(0);
  }
}
