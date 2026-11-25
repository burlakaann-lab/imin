import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { readDb } from "@/lib/profile/mock-store";
import { emptyPlansData, memoryPlansStore, type PlansData } from "./memory-store";
import type { PlansStore } from "./store";

const DIR = path.join(process.cwd(), ".data");
const FILE = path.join(DIR, "mock-plans.json");

async function load(): Promise<PlansData> {
  try {
    return {
      ...emptyPlansData(),
      ...(JSON.parse(await readFile(FILE, "utf8")) as Partial<PlansData>),
    };
  } catch {
    return emptyPlansData();
  }
}

/** Файлове сховище для розробки без Supabase. */
export function mockPlansStore(): PlansStore {
  const run = async <T>(fn: (s: PlansStore) => Promise<T>) => {
    const data = await load();
    const store = memoryPlansStore(
      data,
      async () => {
        await mkdir(DIR, { recursive: true });
        await writeFile(FILE, JSON.stringify(data, null, 2));
      },
      async () => Object.keys((await readDb()).profiles),
    );
    return fn(store);
  };
  return {
    getAccount: (id) => run((s) => s.getAccount(id)),
    setPremium: (id, u) => run((s) => s.setPremium(id, u)),
    claimFounder: (id, l, m, n) => run((s) => s.claimFounder(id, l, m, n)),
    founderCount: () => run((s) => s.founderCount()),
    registeredCount: () => run((s) => s.registeredCount()),
    registrationRank: (id) => run((s) => s.registrationRank(id)),
    getSubscription: (id) => run((s) => s.getSubscription(id)),
    saveSubscription: (sub) => run((s) => s.saveSubscription(sub)),
    listSubscriptions: () => run((s) => s.listSubscriptions()),
  };
}
