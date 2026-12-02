import { randomUUID } from "node:crypto";
import { mkdir, readFile, writeFile, rm } from "node:fs/promises";
import path from "node:path";
import { MAX_PHOTOS } from "@/config/taxonomy";
import type { ChatMessage, ChatRequest } from "@/lib/social/types";
import type { PhotoFile, ProfileStore } from "./store";
import { emptyProfile, type ProfileData } from "./types";

export type Db = {
  profiles: Record<string, ProfileData>;
  photoTypes: Record<string, string>;
  requests?: ChatRequest[];
  messages?: ChatMessage[];
};

const DIR = path.join(process.cwd(), ".data");
const DB_FILE = path.join(DIR, "mock-db.json");

export async function readDb(): Promise<Db> {
  try {
    return JSON.parse(await readFile(DB_FILE, "utf8")) as Db;
  } catch {
    return { profiles: {}, photoTypes: {} };
  }
}

export async function writeDb(db: Db) {
  await mkdir(DIR, { recursive: true });
  await writeFile(DB_FILE, JSON.stringify(db, null, 2));
}

export function mockStore(): ProfileStore {
  return {
    async get(userId) {
      const db = await readDb();
      const profile = { ...emptyProfile(), ...db.profiles[userId] };
      // Профіль, заповнений до появи кількох районів, має лише основний.
      if (!profile.districts?.length && profile.district) profile.districts = [profile.district];
      return profile;
    },
    async save(userId, patch) {
      const db = await readDb();
      db.profiles[userId] = { ...emptyProfile(), ...db.profiles[userId], ...patch } as ProfileData;
      await writeDb(db);
    },
    async addPhoto(userId, file) {
      const db = await readDb();
      const profile = { ...emptyProfile(), ...db.profiles[userId] };
      if (profile.photos.length >= MAX_PHOTOS) return "limit";
      const used = new Set(profile.photos.map((p) => p.position));
      const position = [0, 1, 2].find((n) => !used.has(n)) ?? 0;
      const id = randomUUID();
      await mkdir(path.join(DIR, "photos"), { recursive: true });
      await writeFile(path.join(DIR, "photos", id), file.bytes);
      db.photoTypes[id] = file.contentType;
      profile.photos = [...profile.photos, { id, position }].sort(
        (a, b) => a.position - b.position,
      );
      db.profiles[userId] = profile;
      await writeDb(db);
      return { id };
    },
    async deletePhoto(userId, photoId) {
      const db = await readDb();
      const profile = db.profiles[userId];
      if (!profile?.photos.some((p) => p.id === photoId)) return;
      profile.photos = profile.photos.filter((p) => p.id !== photoId);
      delete db.photoTypes[photoId];
      await rm(path.join(DIR, "photos", photoId), { force: true });
      await writeDb(db);
    },
    async readPhoto(userId, photoId): Promise<PhotoFile | null> {
      const db = await readDb();
      if (!db.profiles[userId]?.photos.some((p) => p.id === photoId)) return null;
      try {
        const bytes = await readFile(path.join(DIR, "photos", photoId));
        return { bytes, contentType: db.photoTypes[photoId] ?? "image/jpeg" };
      } catch {
        return null;
      }
    },
  };
}
