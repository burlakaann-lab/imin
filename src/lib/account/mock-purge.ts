import { readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";

const DIR = path.join(process.cwd(), ".data");
const ID_FIELDS = [
  "userId",
  "fromId",
  "toId",
  "senderId",
  "hostId",
  "createdBy",
  "blockerId",
  "blockedId",
  "reporterId",
  "actorId",
];

const mentions = (item: unknown, id: string) =>
  typeof item === "object" &&
  item !== null &&
  ID_FIELDS.some((f) => (item as Record<string, unknown>)[f] === id);

/** Для розробки без Supabase: прибирає людину з усіх файлових сховищ. У справжній базі це робить каскад. */
export async function purgeMockUser(userId: string) {
  // Фото профілю лежать окремими файлами.
  try {
    const db = JSON.parse(await readFile(path.join(DIR, "mock-db.json"), "utf8"));
    for (const photo of db.profiles?.[userId]?.photos ?? []) {
      await rm(path.join(DIR, "photos", photo.id), { force: true });
      delete db.photoTypes?.[photo.id];
    }
    await writeFile(path.join(DIR, "mock-db.json"), JSON.stringify(db, null, 2));
  } catch {}

  for (const file of [
    "mock-db",
    "mock-events",
    "mock-communities",
    "mock-notifications",
    "mock-plans",
    "mock-safety",
  ]) {
    const p = path.join(DIR, `${file}.json`);
    let data: Record<string, unknown>;
    try {
      data = JSON.parse(await readFile(p, "utf8"));
    } catch {
      continue;
    }
    for (const [key, value] of Object.entries(data)) {
      if (Array.isArray(value)) data[key] = value.filter((item) => !mentions(item, userId));
      else if (value && typeof value === "object")
        delete (value as Record<string, unknown>)[userId];
    }
    await writeFile(p, JSON.stringify(data, null, 2));
  }
}
