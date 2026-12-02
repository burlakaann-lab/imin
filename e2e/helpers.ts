import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { createClient } from "@supabase/supabase-js";

const created: string[] = [];

/** У живому режимі (E2E_LIVE=1) створює підтвердженого користувача. У мок-режимі нічого не робить. */
export async function ensureUser(email: string, password = "password123") {
  if (!process.env.E2E_LIVE) return;
  const admin = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    {
      auth: { persistSession: false },
    },
  );
  const { data, error } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
  });
  if (error) throw error;
  created.push(data.user.id);
}

export async function removeCreatedUsers() {
  if (!process.env.E2E_LIVE || created.length === 0) return;
  const admin = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    {
      auth: { persistSession: false },
    },
  );
  for (const id of created.splice(0)) {
    const { data } = await admin.storage.from("profile-photos").list(id);
    if (data?.length)
      await admin.storage.from("profile-photos").remove(data.map((f) => `${id}/${f.name}`));
    await admin.auth.admin.deleteUser(id);
  }
}

/** Мок-режим: додає людині заповнену анкету, щоб після входу її не вело в онбординг. */
export async function seedProfile(email: string, firstName = "Tester", withPhoto = true) {
  if (process.env.E2E_LIVE) return;
  const dir = path.join(process.cwd(), ".data");
  const file = path.join(dir, "mock-db.json");
  await mkdir(dir, { recursive: true });
  let db: { profiles: Record<string, unknown>; photoTypes: Record<string, unknown> } = {
    profiles: {},
    photoTypes: {},
  };
  try {
    db = JSON.parse(await readFile(file, "utf8"));
  } catch {
    // файлу ще немає
  }
  db.profiles[`mock-${email.replace(/[^a-z0-9]/gi, "_")}`] = {
    locale: "en",
    firstName,
    birthDate: "1994-03-03",
    gender: "woman",
    district: "mokotow",
    languages: [{ code: "en", level: "fluent" }],
    timeInCity: "y1to3",
    reason: "work",
    lookingFor: ["regular_friends"],
    activities: [{ key: "padel", level: "beginner" }],
    topics: [],
    availability: [{ day: "weekday", slot: "evening" }],
    frequency: "weekly",
    groupSizes: [],
    format: null,
    styleCalm: null,
    styleSocial: null,
    stylePlan: null,
    alcohol: null,
    alcoholComfortable: null,
    matters: [],
    womenOnlyGroups: false,
    comfortConfirmed: false,
    about: null,
    idealEvening: null,
    photos: withPhoto ? [{ id: `photo-${firstName}`, position: 0 }] : [],
  };
  await writeFile(file, JSON.stringify(db));
}
