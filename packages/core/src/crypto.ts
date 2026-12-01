import { gcm } from "@noble/ciphers/aes";
import { pbkdf2Async } from "@noble/hashes/pbkdf2";
import { sha256 } from "@noble/hashes/sha256";
import { z } from "zod";
export const EnvelopeSchema = z.object({
  format: z.literal("smart-expense"),
  version: z.literal(1),
  iterations: z.literal(600000),
  salt: z.array(z.number().int().min(0).max(255)).length(16),
  iv: z.array(z.number().int().min(0).max(255)).length(12),
  ciphertext: z.array(z.number().int().min(0).max(255)).min(16).max(50000000),
});
export type Envelope = z.infer<typeof EnvelopeSchema>;
const aad = new TextEncoder().encode("smart-expense:v1");
export async function deriveKey(password: string, salt: Uint8Array) {
  if (password.length < 10)
    throw Error("Use a passphrase with at least 10 characters");
  return pbkdf2Async(sha256, password, salt, {
    c: 600000,
    dkLen: 32,
    asyncTick: 10,
  });
}
export async function seal(
  value: unknown,
  password: string,
  random: (length: number) => Uint8Array,
): Promise<Envelope> {
  const salt = random(16),
    key = await deriveKey(password, salt);
  try {
    return sealWithKey(value, key, salt, random);
  } finally {
    key.fill(0);
  }
}
export function sealWithKey(
  value: unknown,
  key: Uint8Array,
  salt: Uint8Array,
  random: (n: number) => Uint8Array,
): Envelope {
  const iv = random(12);
  return {
    format: "smart-expense",
    version: 1,
    iterations: 600000,
    salt: Array.from(salt),
    iv: Array.from(iv),
    ciphertext: Array.from(
      gcm(key, iv, aad).encrypt(
        new TextEncoder().encode(JSON.stringify(value)),
      ),
    ),
  };
}
export function openWithKey(value: unknown, key: Uint8Array): unknown {
  const e = EnvelopeSchema.parse(value);
  return JSON.parse(
    new TextDecoder().decode(
      gcm(key, new Uint8Array(e.iv), aad).decrypt(new Uint8Array(e.ciphertext)),
    ),
  );
}
export async function unseal(value: unknown, password: string) {
  const e = EnvelopeSchema.parse(value),
    key = await deriveKey(password, new Uint8Array(e.salt));
  try {
    return openWithKey(e, key);
  } finally {
    key.fill(0);
  }
}
