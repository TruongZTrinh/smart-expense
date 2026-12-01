"use client";
import { create } from "zustand";
import {
  emptyLedger,
  demoLedger,
  LedgerSchema,
  processRecurring,
  type Ledger,
} from "@expense/core";
import * as vault from "./vault";
type State = {
  ledger: Ledger | null;
  mode: "loading" | "locked" | "demo" | "vault" | "new";
  notice: string;
  setNotice: (s: string) => void;
  init: () => Promise<void>;
  demo: () => void;
  open: (p: string) => Promise<void>;
  create: (p: string, samples: boolean) => Promise<void>;
  commit: (l: Ledger) => Promise<void>;
  lock: () => Promise<void>;
};
const due = (l: Ledger) =>
  processRecurring(
    l,
    new Intl.DateTimeFormat("en-CA", {
      timeZone: "Asia/Ho_Chi_Minh",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    }).format(new Date()),
    () => crypto.randomUUID(),
  );
export const useLedger = create<State>((set, get) => ({
  ledger: null,
  mode: "loading",
  notice: "",
  setNotice: (notice) => set({ notice }),
  init: async () => {
    try {
      const present = await vault.exists();
      if (!get().ledger) set({ mode: present ? "locked" : "new" });
    } catch {
      set({
        mode: "new",
        notice:
          "Browser storage is unavailable. Demo works in memory; use another browser to create a vault.",
      });
    }
  },
  demo: () => set({ ledger: demoLedger(), mode: "demo" }),
  open: async (p) => {
    const l = due(await vault.unlock(p));
    await vault.persist(l);
    set({ ledger: l, mode: "vault" });
  },
  create: async (p, samples) => {
    const l = samples ? (get().ledger ?? demoLedger()) : emptyLedger();
    await vault.create(p, l);
    set({ ledger: l, mode: "vault" });
  },
  commit: async (l) => {
    const parsed = LedgerSchema.parse(l);
    if (get().mode === "vault") await vault.persist(parsed);
    set({ ledger: parsed });
  },
  lock: async () => {
    await vault.lock();
    set({ ledger: null, mode: "locked" });
  },
}));
