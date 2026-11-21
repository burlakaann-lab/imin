// Демо-дані: 30 людей, 15 подій, учасники чотирьох стартових спільнот. Усе з позначкою демо.
//   npm run seed              локальна мок-база (.data), без Supabase
//   npm run seed:live         справжній Supabase з .env.local
//   npm run seed:purge        прибрати демо з мок-бази
//   npm run seed:purge:live   прибрати демо зі справжнього Supabase
import { randomBytes, randomUUID } from "node:crypto";
import { mkdir, readFile, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { SEED_COMMUNITIES } from "../src/lib/communities/seeds.ts";
import {
  COMMUNITY_CHAT,
  DEMO_DOMAIN,
  buildEvents,
  buildMemberships,
  buildPeople,
  solidPng,
} from "../src/lib/seed/data.ts";

const args = new Set(process.argv.slice(2));
const live = args.has("--live");
const purgeOnly = args.has("--purge");
const DAY = 86_400_000;
const DIR = path.join(process.cwd(), ".data");

if (live) {
  try {
    process.loadEnvFile(".env.local");
  } catch {}
}

const mockIdOf = (email) => `mock-${email.replace(/[^a-z0-9]/gi, "_")}`;
const startsAt = (event, now) => {
  const d = new Date(now.getTime() + event.daysAhead * DAY);
  d.setUTCHours(17, 0, 0, 0);
  return d.toISOString();
};

async function readJson(file, fallback) {
  try {
    return JSON.parse(await readFile(path.join(DIR, file), "utf8"));
  } catch {
    return fallback;
  }
}
const writeJson = async (file, data) => {
  await mkdir(DIR, { recursive: true });
  await writeFile(path.join(DIR, file), JSON.stringify(data, null, 2));
};

// ───────── Мок-режим ─────────
const isDemoId = (id) => typeof id === "string" && id.startsWith("mock-demo");

async function purgeMock() {
  const db = await readJson("mock-db.json", { profiles: {}, photoTypes: {} });
  for (const [id, p] of Object.entries(db.profiles)) {
    if (!isDemoId(id)) continue;
    for (const photo of p.photos ?? []) {
      await rm(path.join(DIR, "photos", photo.id), { force: true });
      delete db.photoTypes?.[photo.id];
    }
    delete db.profiles[id];
  }
  db.requests = (db.requests ?? []).filter((r) => !isDemoId(r.fromId) && !isDemoId(r.toId));
  await writeJson("mock-db.json", db);

  const ev = await readJson("mock-events.json", null);
  if (ev) {
    const demoEvents = new Set(ev.events.filter((e) => isDemoId(e.hostId)).map((e) => e.id));
    ev.events = ev.events.filter((e) => !demoEvents.has(e.id));
    ev.attendees = ev.attendees.filter((a) => !demoEvents.has(a.eventId) && !isDemoId(a.userId));
    ev.ledger = ev.ledger.filter((l) => !demoEvents.has(l.eventId));
    for (const id of Object.keys(ev.cards ?? {})) if (isDemoId(id)) delete ev.cards[id];
    await writeJson("mock-events.json", ev);
  }
  const co = await readJson("mock-communities.json", null);
  if (co) {
    co.members = co.members.filter((m) => !isDemoId(m.userId));
    co.messages = co.messages.filter((m) => !isDemoId(m.senderId));
    for (const id of Object.keys(co.names ?? {})) if (isDemoId(id)) delete co.names[id];
    await writeJson("mock-communities.json", co);
  }
}

async function seedMock(now) {
  await purgeMock();
  const people = buildPeople(now);
  const ids = people.map((p) => mockIdOf(p.email));
  const db = await readJson("mock-db.json", { profiles: {}, photoTypes: {} });
  await mkdir(path.join(DIR, "photos"), { recursive: true });
  for (const [i, person] of people.entries()) {
    const photoId = `photo-${ids[i]}`;
    await writeFile(path.join(DIR, "photos", photoId), await solidPng(person.color));
    db.photoTypes[photoId] = "image/png";
    db.profiles[ids[i]] = { ...person.profile, photos: [{ id: photoId, position: 0 }] };
  }
  await writeJson("mock-db.json", db);

  const ev = await readJson("mock-events.json", {
    events: [],
    attendees: [],
    ledger: [],
    cards: {},
  });
  const created = new Date(now.getTime() - 2 * DAY).toISOString();
  for (const e of buildEvents()) {
    const id = randomUUID();
    ev.events.push({
      id,
      hostId: ids[e.hostIndex],
      title: e.title,
      activity: e.activity,
      description: "Demo event. Everyone is welcome.",
      district: e.district,
      venueName: e.venueName,
      venueAddress: e.venueAddress,
      startsAt: startsAt(e, now),
      durationMin: 90,
      capacity: e.capacity,
      language: e.language,
      priceGrosze: e.priceGrosze,
      status: "published",
      communityId: null,
      checkinCode: e.checkinCode,
      createdAt: created,
    });
    for (const g of e.guestIndexes) {
      const paid = e.priceGrosze > 0;
      const attendeeId = randomUUID();
      ev.attendees.push({
        id: attendeeId,
        eventId: id,
        userId: ids[g],
        status: "joined",
        depositState: paid ? "none" : "held",
        depositRef: paid ? null : "seed-hold",
        ticketRef: paid ? "seed-ticket" : null,
        joinedAt: created,
        decidedAt: null,
      });
      if (paid) {
        const commission = Math.round(e.priceGrosze * 0.15);
        ev.ledger.push({
          id: randomUUID(),
          eventId: id,
          attendeeId,
          kind: "ticket_sale",
          grossGrosze: e.priceGrosze,
          commissionGrosze: commission,
          hostNetGrosze: e.priceGrosze - commission,
          createdAt: created,
        });
      } else ev.cards[ids[g]] = { brand: "visa", last4: "4242" };
    }
  }
  await writeJson("mock-events.json", ev);

  const co = (await readJson("mock-communities.json", null)) ?? {
    communities: SEED_COMMUNITIES.map((c) => ({ ...c })),
    members: [],
    messages: [],
    names: {},
  };
  for (const m of buildMemberships()) {
    co.members.push({
      communityId: SEED_COMMUNITIES[m.communityIndex].id,
      userId: ids[m.personIndex],
      role: "member",
      joinedAt: created,
    });
    co.names[ids[m.personIndex]] = people[m.personIndex].profile.firstName;
  }
  for (const [c, community] of SEED_COMMUNITIES.entries())
    COMMUNITY_CHAT.forEach((body, n) => {
      const member = buildMemberships().filter((m) => m.communityIndex === c)[n];
      if (member)
        co.messages.push({
          id: randomUUID(),
          communityId: community.id,
          senderId: ids[member.personIndex],
          body,
          createdAt: new Date(now.getTime() - (3 - n) * 3_600_000).toISOString(),
        });
    });
  await writeJson("mock-communities.json", co);
}

// ───────── Справжній Supabase ─────────
async function liveClient() {
  const { createClient } = await import("@supabase/supabase-js");
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!url || !key)
    throw new Error("Немає NEXT_PUBLIC_SUPABASE_URL чи SUPABASE_SERVICE_ROLE_KEY у .env.local");
  console.log(`Supabase: ${url}`);
  return createClient(url, key, { auth: { persistSession: false } });
}
const ok = (what, error) => {
  if (error) throw new Error(`${what}: ${error.message}`);
};

async function purgeLive(admin) {
  let removed = 0;
  for (let page = 1; ; page++) {
    const { data, error } = await admin.auth.admin.listUsers({ page, perPage: 200 });
    ok("list users", error);
    for (const u of data.users) {
      if (!u.email?.endsWith(`@${DEMO_DOMAIN}`)) continue;
      const files = await admin.storage.from("profile-photos").list(u.id);
      if (files.data?.length)
        await admin.storage
          .from("profile-photos")
          .remove(files.data.map((f) => `${u.id}/${f.name}`));
      const del = await admin.auth.admin.deleteUser(u.id);
      ok("delete user", del.error);
      removed += 1;
    }
    if (data.users.length < 200) break;
  }
  console.log(`Прибрано демо-людей: ${removed}`);
}

const COLUMNS = {
  locale: "locale",
  firstName: "first_name",
  birthDate: "birth_date",
  gender: "gender",
  district: "district",
  timeInCity: "time_in_city",
  reason: "reason",
  lookingFor: "looking_for",
  frequency: "frequency",
  groupSizes: "group_sizes",
  format: "format",
  styleCalm: "style_calm",
  styleSocial: "style_social",
  stylePlan: "style_plan",
  alcohol: "alcohol",
  alcoholComfortable: "alcohol_comfortable",
  matters: "matters",
  womenOnlyGroups: "women_only_groups",
  comfortConfirmed: "comfort_confirmed",
  about: "about",
  idealEvening: "ideal_evening",
};

async function seedLive(admin, now) {
  await purgeLive(admin);
  const people = buildPeople(now);
  const ids = [];
  for (const person of people) {
    const created = await admin.auth.admin.createUser({
      email: person.email,
      password: randomBytes(24).toString("hex"),
      email_confirm: true,
    });
    ok(`create ${person.email}`, created.error);
    const id = created.data.user.id;
    ids.push(id);
    const p = person.profile;
    const row = { is_demo: true };
    for (const [key, column] of Object.entries(COLUMNS))
      if (p[key] !== undefined && p[key] !== null) row[column] = p[key];
    ok("profile", (await admin.from("profiles").update(row).eq("id", id)).error);
    ok(
      "languages",
      (
        await admin
          .from("profile_languages")
          .insert(p.languages.map((l) => ({ profile_id: id, code: l.code, level: l.level })))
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
    ok(
      "availability",
      (
        await admin
          .from("availability")
          .insert(p.availability.map((a) => ({ profile_id: id, day: a.day, slot: a.slot })))
      ).error,
    );
    const photoId = randomUUID();
    const storagePath = `${id}/${photoId}`;
    ok(
      "upload",
      (
        await admin.storage
          .from("profile-photos")
          .upload(storagePath, await solidPng(person.color), { contentType: "image/png" })
      ).error,
    );
    ok(
      "photo row",
      (
        await admin.from("photos").insert({
          id: photoId,
          profile_id: id,
          storage_path: storagePath,
          content_type: "image/png",
          position: 0,
        })
      ).error,
    );
  }

  for (const e of buildEvents()) {
    const eventId = randomUUID();
    ok(
      "event",
      (
        await admin.from("events").insert({
          id: eventId,
          host_id: ids[e.hostIndex],
          title: e.title,
          activity: e.activity,
          description: "Demo event. Everyone is welcome.",
          district: e.district,
          starts_at: startsAt(e, now),
          duration_min: 90,
          capacity: e.capacity,
          language: e.language,
          price_grosze: e.priceGrosze,
        })
      ).error,
    );
    ok(
      "venue",
      (
        await admin
          .from("event_venues")
          .insert({ event_id: eventId, name: e.venueName, address: e.venueAddress })
      ).error,
    );
    ok(
      "secret",
      (await admin.from("event_secrets").insert({ event_id: eventId, checkin_code: e.checkinCode }))
        .error,
    );
    for (const g of e.guestIndexes) {
      const paid = e.priceGrosze > 0;
      const { data, error } = await admin
        .from("event_attendees")
        .insert({
          event_id: eventId,
          user_id: ids[g],
          status: "joined",
          deposit_state: paid ? "none" : "held",
          deposit_ref: paid ? null : "seed-hold",
          ticket_ref: paid ? "seed-ticket" : null,
        })
        .select("id")
        .single();
      ok("attendee", error);
      if (paid) {
        const commission = Math.round(e.priceGrosze * 0.15);
        ok(
          "ledger",
          (
            await admin.from("ledger").insert({
              event_id: eventId,
              host_id: ids[e.hostIndex],
              event_title: e.title,
              attendee_id: data.id,
              kind: "ticket_sale",
              gross_grosze: e.priceGrosze,
              commission_grosze: commission,
              host_net_grosze: e.priceGrosze - commission,
            })
          ).error,
        );
      } else {
        ok(
          "card",
          (
            await admin
              .from("payment_methods")
              .upsert({ user_id: ids[g], provider: "seed", brand: "visa", last4: "4242" })
          ).error,
        );
      }
    }
  }

  const members = buildMemberships();
  ok(
    "members",
    (
      await admin.from("community_members").insert(
        members.map((m) => ({
          community_id: SEED_COMMUNITIES[m.communityIndex].id,
          user_id: ids[m.personIndex],
          role: "member",
        })),
      )
    ).error,
  );
  for (const [c, community] of SEED_COMMUNITIES.entries()) {
    const inCommunity = members.filter((m) => m.communityIndex === c);
    const rows = COMMUNITY_CHAT.flatMap((body, n) =>
      inCommunity[n]
        ? [
            {
              community_id: community.id,
              sender_id: ids[inCommunity[n].personIndex],
              body,
              created_at: new Date(now.getTime() - (3 - n) * 3_600_000).toISOString(),
            },
          ]
        : [],
    );
    if (rows.length) ok("chat", (await admin.from("community_messages").insert(rows)).error);
  }
}

// ───────── Запуск ─────────
const now = new Date();
if (live) {
  const admin = await liveClient();
  if (purgeOnly) await purgeLive(admin);
  else await seedLive(admin, now);
} else if (purgeOnly) await purgeMock();
else await seedMock(now);

console.log(
  purgeOnly ? "Готово: демо-дані прибрано." : "Готово: 30 людей, 15 подій і учасники спільнот.",
);
if (!purgeOnly && !live)
  console.log(
    "Увійди будь-яким демо-акаунтом, наприклад demo1@imin.demo (пароль у мок-режимі довільний).",
  );
if (!purgeOnly && live)
  console.log(
    "У справжньому Supabase демо-акаунти мають випадкові паролі, тож увійти ними не можна: вони лише наповнюють підбір, події й спільноти.",
  );
