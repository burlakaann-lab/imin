import { randomUUID } from "node:crypto";
import { MAX_PHOTOS } from "@/config/taxonomy";
import type { SupabaseClient } from "@supabase/supabase-js";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { PhotoFile, ProfileStore } from "./store";
import { emptyProfile, type ProfileData } from "./types";

const BUCKET = "profile-photos";

/** camelCase поля профілю та їхні колонки в таблиці profiles. */
const COLUMNS: Record<string, string> = {
  locale: "locale",
  firstName: "first_name",
  birthDate: "birth_date",
  gender: "gender",
  district: "district",
  districts: "districts",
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
  referralSource: "referral_source",
  referralOther: "referral_other",
  utmSource: "utm_source",
  utmCampaign: "utm_campaign",
  utmAdset: "utm_adset",
  utmAd: "utm_ad",
};

type Row = Record<string, unknown>;

function fail(context: string, error: { message: string } | null) {
  if (error) throw new Error(`${context}: ${error.message}`);
}

/** Збирає профіль із таблиць. Клієнт визначає, чиї рядки доступні: власні (RLS) чи будь-які (service role). */
export async function loadProfile(supabase: SupabaseClient, userId: string): Promise<ProfileData> {
  const [profile, languages, activities, topics, availability, photos] = await Promise.all([
    supabase.from("profiles").select("*").eq("id", userId).maybeSingle(),
    supabase.from("profile_languages").select("code, level").eq("profile_id", userId),
    supabase.from("profile_activities").select("activity, level").eq("profile_id", userId),
    supabase.from("profile_topics").select("topic").eq("profile_id", userId),
    supabase.from("availability").select("day, slot").eq("profile_id", userId),
    supabase.from("photos").select("id, position").eq("profile_id", userId).order("position"),
  ]);
  fail("profiles", profile.error);
  const row = (profile.data ?? {}) as Row;
  const base = emptyProfile();
  const out = { ...base } as Record<string, unknown>;
  for (const [key, column] of Object.entries(COLUMNS)) {
    const value = row[column];
    if (value !== undefined && value !== null) out[key] = value;
  }
  out.isJury = row.is_jury === true;
  // Профілі, заповнені до появи кількох районів, мають лише основний.
  const districts = (out.districts as ProfileData["districts"]).length
    ? (out.districts as ProfileData["districts"])
    : out.district
      ? [out.district as ProfileData["districts"][number]]
      : [];
  return {
    ...(out as ProfileData),
    districts,
    languages: (languages.data ?? []) as ProfileData["languages"],
    activities: (activities.data ?? []).map((a) => ({
      key: a.activity,
      level: a.level,
    })) as ProfileData["activities"],
    topics: (topics.data ?? []).map((t) => t.topic) as ProfileData["topics"],
    availability: (availability.data ?? []) as ProfileData["availability"],
    photos: (photos.data ?? []) as ProfileData["photos"],
  };
}

export function supabaseStore(): ProfileStore {
  return {
    async get(userId) {
      return loadProfile(await createSupabaseServerClient(), userId);
    },

    async save(userId, patch) {
      const supabase = await createSupabaseServerClient();
      const scalars: Row = {};
      for (const [key, value] of Object.entries(patch)) {
        if (COLUMNS[key]) scalars[COLUMNS[key]] = value;
      }
      if (Object.keys(scalars).length) {
        const { error } = await supabase.from("profiles").update(scalars).eq("id", userId);
        fail("update profile", error);
      }

      const replace = async (table: string, rows: Row[]) => {
        const del = await supabase.from(table).delete().eq("profile_id", userId);
        fail(`clear ${table}`, del.error);
        if (rows.length) {
          const ins = await supabase
            .from(table)
            .insert(rows.map((r) => ({ profile_id: userId, ...r })));
          fail(`insert ${table}`, ins.error);
        }
      };
      if (patch.languages)
        await replace(
          "profile_languages",
          (patch.languages as ProfileData["languages"]).map((l) => ({
            code: l.code,
            level: l.level,
          })),
        );
      if (patch.activities)
        await replace(
          "profile_activities",
          (patch.activities as ProfileData["activities"]).map((a) => ({
            activity: a.key,
            level: a.level,
          })),
        );
      if (patch.topics)
        await replace(
          "profile_topics",
          (patch.topics as ProfileData["topics"]).map((topic) => ({ topic })),
        );
      if (patch.availability)
        await replace(
          "availability",
          (patch.availability as ProfileData["availability"]).map((a) => ({
            day: a.day,
            slot: a.slot,
          })),
        );
    },

    async addPhoto(userId, file) {
      const supabase = await createSupabaseServerClient();
      const { data: existing, error } = await supabase
        .from("photos")
        .select("position")
        .eq("profile_id", userId);
      fail("photos", error);
      if ((existing ?? []).length >= MAX_PHOTOS) return "limit";
      const used = new Set((existing ?? []).map((p) => p.position as number));
      const position = [0, 1, 2].find((n) => !used.has(n)) ?? 0;
      const id = randomUUID();
      const storagePath = `${userId}/${id}`;
      const up = await supabase.storage.from(BUCKET).upload(storagePath, file.bytes, {
        contentType: file.contentType,
      });
      fail("upload", up.error);
      const ins = await supabase.from("photos").insert({
        id,
        profile_id: userId,
        storage_path: storagePath,
        content_type: file.contentType,
        position,
      });
      if (ins.error) {
        await supabase.storage.from(BUCKET).remove([storagePath]);
        fail("insert photo", ins.error);
      }
      return { id };
    },

    async deletePhoto(userId, photoId) {
      const supabase = await createSupabaseServerClient();
      const { data } = await supabase
        .from("photos")
        .select("storage_path")
        .eq("id", photoId)
        .eq("profile_id", userId)
        .maybeSingle();
      if (!data) return;
      await supabase.storage.from(BUCKET).remove([data.storage_path]);
      const del = await supabase.from("photos").delete().eq("id", photoId).eq("profile_id", userId);
      fail("delete photo", del.error);
    },

    async readPhoto(userId, photoId): Promise<PhotoFile | null> {
      // Права перевіряє викликач (власник або людина, яка видима в підборі), тому читаємо через service role.
      const supabase = createSupabaseAdminClient();
      const { data } = await supabase
        .from("photos")
        .select("storage_path, content_type")
        .eq("id", photoId)
        .eq("profile_id", userId)
        .maybeSingle();
      if (!data) return null;
      const file = await supabase.storage.from(BUCKET).download(data.storage_path);
      if (file.error || !file.data) return null;
      return {
        bytes: new Uint8Array(await file.data.arrayBuffer()),
        contentType: data.content_type,
      };
    },
  };
}
