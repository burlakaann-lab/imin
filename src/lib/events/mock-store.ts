import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { readDb } from "@/lib/profile/mock-store";
import { emptyEventsData, memoryEventsStore, type EventsData } from "./memory-store";
import type { EventsStore } from "./store";

const DIR = path.join(process.cwd(), ".data");
const FILE = path.join(DIR, "mock-events.json");

async function load(): Promise<EventsData> {
  try {
    return {
      ...emptyEventsData(),
      ...(JSON.parse(await readFile(FILE, "utf8")) as Partial<EventsData>),
    };
  } catch {
    return emptyEventsData();
  }
}

/** Файлове сховище для розробки без Supabase. Кожен виклик читає файл заново й зберігає після змін. */
export function mockEventsStore(): EventsStore {
  const run = async <T>(fn: (s: EventsStore) => Promise<T>) => {
    const data = await load();
    const store = memoryEventsStore(data, async () => {
      await mkdir(DIR, { recursive: true });
      await writeFile(FILE, JSON.stringify(data, null, 2));
    });
    return fn(store);
  };
  return {
    listEvents: () => run((s) => s.listEvents()),
    getEvent: (id) => run((s) => s.getEvent(id)),
    insertEvent: (e) => run((s) => s.insertEvent(e)),
    updateEvent: (id, p) => run((s) => s.updateEvent(id, p)),
    listAttendees: (id) => run((s) => s.listAttendees(id)),
    listUserAttendees: (id) => run((s) => s.listUserAttendees(id)),
    listPendingAttendees: () => run((s) => s.listPendingAttendees()),
    getAttendee: (id) => run((s) => s.getAttendee(id)),
    insertAttendee: (a) => run((s) => s.insertAttendee(a)),
    updateAttendee: (id, p) => run((s) => s.updateAttendee(id, p)),
    addLedger: (l) => run((s) => s.addLedger(l)),
    ledgerAll: () => run((s) => s.ledgerAll()),
    ledgerForHost: (id) => run((s) => s.ledgerForHost(id)),
    getCard: (id) => run((s) => s.getCard(id)),
    saveCard: (id, c) => run((s) => s.saveCard(id, c)),
    async firstNames(ids) {
      const db = await readDb();
      return Object.fromEntries(ids.map((id) => [id, db.profiles[id]?.firstName ?? "?"]));
    },
  };
}
