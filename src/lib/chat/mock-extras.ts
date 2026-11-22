import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import type { ChatExtrasStore } from "./extras-store";

const DIR = path.join(process.cwd(), ".data");
const FILE = path.join(DIR, "mock-chat-extras.json");

type Data = {
  reads: Record<string, Record<string, string>>;
  votes: Record<string, Record<string, number>>;
  reactions: Record<string, Record<string, string[]>>;
};

async function load(): Promise<Data> {
  try {
    return {
      reads: {},
      votes: {},
      reactions: {},
      ...(JSON.parse(await readFile(FILE, "utf8")) as Partial<Data>),
    };
  } catch {
    return { reads: {}, votes: {}, reactions: {} };
  }
}

async function save(data: Data) {
  await mkdir(DIR, { recursive: true });
  await writeFile(FILE, JSON.stringify(data, null, 2));
}

/** Файлове сховище для розробки без Supabase. */
export function mockChatExtras(): ChatExtrasStore {
  return {
    async reads(scope, scopeId) {
      return (await load()).reads[`${scope}:${scopeId}`] ?? {};
    },
    async readsOfUser(scope, userId) {
      const { reads } = await load();
      const out: Record<string, string> = {};
      for (const [key, byUser] of Object.entries(reads))
        if (key.startsWith(`${scope}:`) && byUser[userId])
          out[key.slice(scope.length + 1)] = byUser[userId];
      return out;
    },
    async markRead(scope, scopeId, userId, at) {
      const data = await load();
      (data.reads[`${scope}:${scopeId}`] ??= {})[userId] = at;
      await save(data);
    },
    async votes(messageIds) {
      const { votes } = await load();
      return Object.fromEntries(messageIds.filter((id) => votes[id]).map((id) => [id, votes[id]]));
    },
    async setVote(messageId, userId, option) {
      const data = await load();
      (data.votes[messageId] ??= {})[userId] = option;
      await save(data);
    },
    async reactions(messageIds) {
      const { reactions } = await load();
      return Object.fromEntries(
        messageIds.filter((id) => reactions[id]).map((id) => [id, reactions[id]]),
      );
    },
    async toggleReaction(messageId, userId, emoji) {
      const data = await load();
      const byEmoji = (data.reactions[messageId] ??= {});
      const users = byEmoji[emoji] ?? [];
      byEmoji[emoji] = users.includes(userId)
        ? users.filter((u) => u !== userId)
        : [...users, userId];
      if (byEmoji[emoji].length === 0) delete byEmoji[emoji];
      await save(data);
    },
    async saveImage(messageId, image) {
      await mkdir(path.join(DIR, "chat-images"), { recursive: true });
      await writeFile(path.join(DIR, "chat-images", messageId), image.bytes);
    },
    async readImage(messageId, contentType) {
      try {
        const bytes = new Uint8Array(await readFile(path.join(DIR, "chat-images", messageId)));
        return { bytes, contentType };
      } catch {
        return null;
      }
    },
  };
}
