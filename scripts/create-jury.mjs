// Профілі журі: справжні акаунти з підтвердженою поштою, готовою анкетою й Premium.
//   node scripts/create-jury.mjs [Імʼя ...] [--reset]
//   Без імен обробляє всіх. Паролі наявних не чіпає, поки не вказано --reset.
// Паролі показуємо лише в терміналі, у репозиторій вони не потрапляють.
import { randomBytes, randomUUID } from "node:crypto";
import { readFile } from "node:fs/promises";
import { createClient } from "@supabase/supabase-js";

try {
  process.loadEnvFile(".env.local");
} catch {}
const admin = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL,
  process.env.SUPABASE_SERVICE_ROLE_KEY,
  {
    auth: { persistSession: false },
  },
);
const ok = (what, error) => {
  if (error) throw new Error(`${what}: ${error.message}`);
};

const JURY = [
  {
    email: "mykola@jury.imin.test",
    firstName: "Mykola",
    gender: "man",
    districts: ["srodmiescie", "mokotow"],
    languages: [
      { code: "uk", level: "native" },
      { code: "en", level: "fluent" },
    ],
    activities: [
      { key: "hiking", level: null },
      { key: "chess", level: "intermediate" },
      { key: "boxing", level: "intermediate" },
      { key: "tennis", level: "intermediate" },
      { key: "padel", level: "intermediate" },
    ],
    topics: ["startups", "finance", "careers"],
    about:
      "Працюю в маркетингу. Люблю хайкінг, шахбокс, теніс і падел. Цікавлять бізнес, інвестиції та стартапи.",
    photo: "/Users/ania/Downloads/IMG_3195.JPG",
  },
  {
    email: "onufrii@jury.imin.test",
    firstName: "Onufrii",
    gender: "man",
    districts: ["srodmiescie", "mokotow"],
    languages: [
      { code: "uk", level: "native" },
      { code: "en", level: "fluent" },
    ],
    activities: [
      { key: "walks", level: null },
      { key: "coffee", level: null },
      { key: "dinners", level: null },
      { key: "networking", level: null },
    ],
    topics: ["startups", "finance", "travel", "careers"],
    about:
      "Працював ментором, консультантом і бізнес-аналітиком. Цікавлять бізнес, інвестиції та стартапи. Люблю подорожі.",
    photo: "/Users/ania/Downloads/IMG_3197.JPG",
  },
  {
    email: "vitalii@jury.imin.test",
    firstName: "Vitalii",
    gender: "man",
    districts: ["srodmiescie", "mokotow"],
    languages: [
      { code: "uk", level: "native" },
      { code: "en", level: "fluent" },
    ],
    activities: [
      { key: "coffee", level: null },
      { key: "walks", level: null },
      { key: "networking", level: null },
      { key: "dinners", level: null },
    ],
    topics: ["ai", "startups", "finance", "tech", "careers"],
    about: "Product & Growth Leader. Цікавлять AI, стартапи, бізнес, інвестиції та інновації.",
    photo: "/Users/ania/Downloads/IMG_3198.JPG",
  },
  {
    email: "yehor@jury.imin.test",
    firstName: "Yehor",
    gender: "man",
    districts: ["srodmiescie", "mokotow"],
    languages: [
      { code: "uk", level: "native" },
      { code: "en", level: "fluent" },
    ],
    activities: [
      { key: "videogames", level: null },
      { key: "coffee", level: null },
      { key: "walks", level: null },
    ],
    topics: ["ai", "pets", "gaming", "tech"],
    about: "Обожнюю ШІ, розвиваю освітні проєкти. Люблю тварин і відеоігри.",
    photo: "/Users/ania/Downloads/IMG_3200.JPG",
  },
];

const args = process.argv.slice(2);
const reset = args.includes("--reset");
const only = args.filter((a) => !a.startsWith("--"));

const password = () => randomBytes(9).toString("base64url");
const premiumUntil = new Date(Date.now() + 365 * 86_400_000).toISOString();

async function findUser(email) {
  for (let page = 1; ; page++) {
    const { data, error } = await admin.auth.admin.listUsers({ page, perPage: 200 });
    ok("list users", error);
    const u = data.users.find((x) => x.email === email);
    if (u) return u;
    if (data.users.length < 200) return null;
  }
}

for (const p of JURY.filter((x) => !only.length || only.includes(x.firstName))) {
  const existing = await findUser(p.email);
  const pass = password();
  let id;
  if (existing) {
    id = existing.id;
    if (reset)
      ok("password", (await admin.auth.admin.updateUserById(id, { password: pass })).error);
  } else {
    const created = await admin.auth.admin.createUser({
      email: p.email,
      password: pass,
      email_confirm: true,
    });
    ok(`create ${p.email}`, created.error);
    id = created.data.user.id;
  }

  ok(
    "profile",
    (
      await admin
        .from("profiles")
        .update({
          locale: "uk",
          first_name: p.firstName,
          birth_date: p.birthDate ?? null,
          is_jury: true,
          gender: p.gender,
          district: p.districts[0],
          districts: p.districts,
          time_in_city: "y1to3",
          reason: "work",
          looking_for: ["regular_friends", "shared_interests"],
          frequency: "weekly",
          group_sizes: ["g3_5", "g6_10"],
          format: "offline",
          style_calm: 40,
          style_social: 65,
          style_plan: 50,
          alcohol: "sometimes",
          alcohol_comfortable: true,
          matters: ["humor", "ambition", "new_places"],
          comfort_confirmed: true,
          about: p.about,
          plan: "premium",
          premium_until: premiumUntil,
        })
        .eq("id", id)
    ).error,
  );

  for (const table of ["profile_languages", "profile_activities", "profile_topics", "availability"])
    ok(`clear ${table}`, (await admin.from(table).delete().eq("profile_id", id)).error);
  ok(
    "languages",
    (
      await admin
        .from("profile_languages")
        .insert(p.languages.map((l) => ({ profile_id: id, ...l })))
    ).error,
  );
  ok(
    "activities",
    (
      await admin
        .from("profile_activities")
        .insert(p.activities.map((a) => ({ profile_id: id, activity: a.key, level: a.level })))
    ).error,
  );
  ok(
    "topics",
    (
      await admin
        .from("profile_topics")
        .insert(p.topics.map((topic) => ({ profile_id: id, topic })))
    ).error,
  );
  const slots = ["weekday", "weekend"].flatMap((day) =>
    ["evening"].map((slot) => ({ profile_id: id, day, slot })),
  );
  ok("availability", (await admin.from("availability").insert(slots)).error);

  if (p.photo) {
    const old = await admin.storage.from("profile-photos").list(id);
    if (old.data?.length)
      await admin.storage.from("profile-photos").remove(old.data.map((f) => `${id}/${f.name}`));
    await admin.from("photos").delete().eq("profile_id", id);
    const photoId = randomUUID();
    const storagePath = `${id}/${photoId}`;
    ok(
      "upload",
      (
        await admin.storage
          .from("profile-photos")
          .upload(storagePath, await readFile(p.photo), { contentType: "image/jpeg" })
      ).error,
    );
    ok(
      "photo row",
      (
        await admin.from("photos").insert({
          id: photoId,
          profile_id: id,
          storage_path: storagePath,
          content_type: "image/jpeg",
          position: 0,
        })
      ).error,
    );
  }
  console.log(`${p.firstName}\t${p.email}\t${existing && !reset ? "(пароль без змін)" : pass}`);
}
