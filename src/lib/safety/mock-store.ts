import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { emptySafetyData, memorySafetyStore, type SafetyData } from "./memory-store";
import type { SafetyStore } from "./store";

const DIR = path.join(process.cwd(), ".data");
const FILE = path.join(DIR, "mock-safety.json");

async function load(): Promise<SafetyData> {
  try {
    return {
      ...emptySafetyData(),
      ...(JSON.parse(await readFile(FILE, "utf8")) as Partial<SafetyData>),
    };
  } catch {
    return emptySafetyData();
  }
}

/** Файлове сховище для розробки без Supabase. */
export function mockSafetyStore(): SafetyStore {
  const run = async <T>(fn: (s: SafetyStore) => Promise<T>) => {
    const data = await load();
    const store = memorySafetyStore(data, async () => {
      await mkdir(DIR, { recursive: true });
      await writeFile(FILE, JSON.stringify(data, null, 2));
    });
    return fn(store);
  };
  return {
    addBlock: (b) => run((s) => s.addBlock(b)),
    removeBlock: (a, b) => run((s) => s.removeBlock(a, b)),
    blocksOf: (u) => run((s) => s.blocksOf(u)),
    addReport: (r) => run((s) => s.addReport(r)),
    listReports: (st) => run((s) => s.listReports(st)),
    reportsBy: (u) => run((s) => s.reportsBy(u)),
    resolveReport: (id, st, a, n) => run((s) => s.resolveReport(id, st, a, n)),
    isSuspended: (u) => run((s) => s.isSuspended(u)),
    listSuspended: () => run((s) => s.listSuspended()),
    setSuspended: (u, v, n) => run((s) => s.setSuspended(u, v, n)),
    addAudit: (e) => run((s) => s.addAudit(e)),
    listAudit: (l) => run((s) => s.listAudit(l)),
  };
}
