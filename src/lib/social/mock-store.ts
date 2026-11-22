import { randomUUID } from "node:crypto";
import { readDb, writeDb } from "@/lib/profile/mock-store";
import { isVisibleInMatching } from "@/lib/profile/steps";
import { emptyProfile } from "@/lib/profile/types";
import type { SocialStore } from "./store";
import type { ChatRequest } from "./types";

const involves = (r: ChatRequest, userId: string) => r.fromId === userId || r.toId === userId;

export function mockSocialStore(): SocialStore {
  return {
    async candidates(viewerId) {
      const db = await readDb();
      return Object.entries(db.profiles)
        .filter(([id, p]) => id !== viewerId && isVisibleInMatching({ ...emptyProfile(), ...p }))
        .map(([id, p]) => ({ id, profile: { ...emptyProfile(), ...p } }));
    },
    async profileOf(id) {
      const db = await readDb();
      return db.profiles[id] ? { ...emptyProfile(), ...db.profiles[id] } : null;
    },
    async requestsOf(userId) {
      return ((await readDb()).requests ?? []).filter((r) => involves(r, userId));
    },
    async getRequest(userId, requestId) {
      const found = ((await readDb()).requests ?? []).find((r) => r.id === requestId);
      return found && involves(found, userId) ? found : null;
    },
    async createRequest(fromId, toId, message) {
      const db = await readDb();
      const request: ChatRequest = {
        id: randomUUID(),
        fromId,
        toId,
        message,
        status: "pending",
        createdAt: new Date().toISOString(),
      };
      db.requests = [...(db.requests ?? []), request];
      await writeDb(db);
      return request;
    },
    async setRequestStatus(userId, requestId, status) {
      const db = await readDb();
      const request = (db.requests ?? []).find((r) => r.id === requestId);
      if (!request || !involves(request, userId) || request.status !== "pending") {
        throw new Error("Запит недоступний");
      }
      if (status === "cancelled" ? request.fromId !== userId : request.toId !== userId) {
        throw new Error("Немає прав");
      }
      request.status = status;
      await writeDb(db);
    },
    async messages(userId, requestId) {
      const db = await readDb();
      const request = (db.requests ?? []).find((r) => r.id === requestId);
      if (!request || !involves(request, userId) || request.status !== "accepted") return [];
      return (db.messages ?? []).filter((m) => m.requestId === requestId);
    },
    async recentMessages(_userId, requestIds, limit) {
      const ids = new Set(requestIds);
      return ((await readDb()).messages ?? [])
        .filter((m) => ids.has(m.requestId))
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
        .slice(0, limit);
    },
    async messageById(id) {
      return ((await readDb()).messages ?? []).find((m) => m.id === id) ?? null;
    },
    async addMessage(userId, requestId, body, extras) {
      const db = await readDb();
      const request = (db.requests ?? []).find((r) => r.id === requestId);
      if (!request || !involves(request, userId) || request.status !== "accepted") {
        throw new Error("Чат недоступний");
      }
      const message = {
        id: extras?.id ?? randomUUID(),
        requestId,
        senderId: userId,
        body,
        createdAt: new Date().toISOString(),
        imageType: extras?.imageType ?? null,
        replyTo: extras?.replyTo ?? null,
        poll: extras?.poll ?? null,
      };
      db.messages = [...(db.messages ?? []), message];
      await writeDb(db);
      return message;
    },
    async photoOwner(photoId) {
      const db = await readDb();
      const entry = Object.entries(db.profiles).find(([, p]) =>
        p.photos?.some((x) => x.id === photoId),
      );
      return entry?.[0] ?? null;
    },
  };
}
