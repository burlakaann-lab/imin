import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { readDb } from "@/lib/profile/mock-store";
import {
  memoryCommunitiesStore,
  seededCommunitiesData,
  type CommunitiesData,
} from "./memory-store";
import type { CommunitiesStore } from "./store";

const DIR = path.join(process.cwd(), ".data");
const FILE = path.join(DIR, "mock-communities.json");

async function load(): Promise<CommunitiesData> {
  try {
    return {
      ...seededCommunitiesData(),
      ...(JSON.parse(await readFile(FILE, "utf8")) as Partial<CommunitiesData>),
    };
  } catch {
    return seededCommunitiesData();
  }
}

/** Файлове сховище для розробки без Supabase. */
export function mockCommunitiesStore(): CommunitiesStore {
  const run = async <T>(fn: (s: CommunitiesStore) => Promise<T>) => {
    const data = await load();
    const store = memoryCommunitiesStore(data, async () => {
      await mkdir(DIR, { recursive: true });
      await writeFile(FILE, JSON.stringify(data, null, 2));
    });
    return fn(store);
  };
  return {
    list: () => run((s) => s.list()),
    get: (id) => run((s) => s.get(id)),
    create: (c, a) => run((s) => s.create(c, a)),
    remove: (id) => run((s) => s.remove(id)),
    members: (id) => run((s) => s.members(id)),
    userMemberships: (id) => run((s) => s.userMemberships(id)),
    memberCounts: () => run((s) => s.memberCounts()),
    addMember: (m) => run((s) => s.addMember(m)),
    removeMember: (c, u) => run((s) => s.removeMember(c, u)),
    messages: (id) => run((s) => s.messages(id)),
    addMessage: (m) => run((s) => s.addMessage(m)),
    recentMessages: (ids, l) => run((s) => s.recentMessages(ids, l)),
    getMessage: (id) => run((s) => s.getMessage(id)),
    async firstPhotos(ids) {
      const db = await readDb();
      const out: Record<string, string> = {};
      for (const id of ids) {
        const photo = db.profiles[id]?.photos?.[0];
        if (photo) out[id] = photo.id;
      }
      return out;
    },
    async firstNames(ids) {
      const db = await readDb();
      return Object.fromEntries(ids.map((id) => [id, db.profiles[id]?.firstName ?? "?"]));
    },
  };
}
