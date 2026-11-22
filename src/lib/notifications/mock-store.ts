import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { getStore as getProfileStore } from "@/lib/profile/store";
import {
  emptyNotificationsData,
  memoryNotificationsStore,
  type NotificationsData,
} from "./memory-store";
import type { NotificationsStore } from "./store";

const DIR = path.join(process.cwd(), ".data");
const FILE = path.join(DIR, "mock-notifications.json");

async function load(): Promise<NotificationsData> {
  try {
    return {
      ...emptyNotificationsData(),
      ...(JSON.parse(await readFile(FILE, "utf8")) as Partial<NotificationsData>),
    };
  } catch {
    return emptyNotificationsData();
  }
}

/** Файлове сховище для розробки без Supabase. */
export function mockNotificationsStore(): NotificationsStore {
  const run = async <T>(fn: (s: NotificationsStore) => Promise<T>) => {
    const data = await load();
    const store = memoryNotificationsStore(data, async () => {
      await mkdir(DIR, { recursive: true });
      await writeFile(FILE, JSON.stringify(data, null, 2));
    });
    return fn(store);
  };
  return {
    insert: (n) => run((s) => s.insert(n)),
    listRecent: (l) => run((s) => s.listRecent(l)),
    listForUser: (u, l) => run((s) => s.listForUser(u, l)),
    unreadCount: (u) => run((s) => s.unreadCount(u)),
    markRead: (u, id, now) => run((s) => s.markRead(u, id, now)),
    markAllRead: (u, now) => run((s) => s.markAllRead(u, now)),
    reopen: (id, patch) => run((s) => s.reopen(id, patch)),
    findByDedupe: (u, k) => run((s) => s.findByDedupe(u, k)),
    deleteByDedupe: (u, k) => run((s) => s.deleteByDedupe(u, k)),
    markReadByUrl: (u, url, now) => run((s) => s.markReadByUrl(u, url, now)),
    listDue: (now, l) => run((s) => s.listDue(now, l)),
    markPushSent: (id, now) => run((s) => s.markPushSent(id, now)),
    getPrefs: (u) => run((s) => s.getPrefs(u)),
    savePrefs: (u, p) => run((s) => s.savePrefs(u, p)),
    saveSubscription: (sub) => run((s) => s.saveSubscription(sub)),
    listSubscriptions: (u) => run((s) => s.listSubscriptions(u)),
    deleteSubscription: (e) => run((s) => s.deleteSubscription(e)),
    async localeOf(userId) {
      try {
        return (await (await getProfileStore()).get(userId)).locale ?? "en";
      } catch {
        return "en";
      }
    },
  };
}
