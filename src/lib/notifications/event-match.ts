import { supabaseConfigured } from "@/lib/auth/mode";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import type { EventItem } from "@/lib/events/types";
import en from "../../../messages/en.json";
import { notify } from "./index";

const MAX_RECIPIENTS = 100;

/** Кому повідомити про нову подію: хто має таке заняття в профілі або живе в тому ж районі. Без організатора й демо-людей. */
export function matchesEvent(
  event: Pick<EventItem, "hostId" | "activity" | "district">,
  person: { id: string; district: string | null; districts: string[] },
  activityOwners: Set<string>,
): boolean {
  if (person.id === event.hostId) return false;
  const districts = person.districts.length
    ? person.districts
    : person.district
      ? [person.district]
      : [];
  return activityOwners.has(person.id) || districts.includes(event.district);
}

/** Створює сповіщення «нова подія» (і лист) підходящим людям. Події в закритих спільнотах не розсилаємо. */
export async function notifyNewEvent(event: EventItem, site: string): Promise<number> {
  if (!supabaseConfigured || event.communityId) return 0;
  const admin = createSupabaseAdminClient();
  const [people, owners] = await Promise.all([
    admin
      .from("profiles")
      .select("*")
      .eq("is_demo", false)
      .not("first_name", "is", null)
      .not("district", "is", null)
      .limit(500),
    admin.from("profile_activities").select("profile_id").eq("activity", event.activity),
  ]);
  if (people.error) throw new Error(`event match: ${people.error.message}`);
  const activityOwners = new Set((owners.data ?? []).map((r) => r.profile_id as string));
  const district =
    (en.onboarding.options.district as Record<string, string>)[event.district] ?? event.district;
  let sent = 0;
  for (const row of people.data ?? []) {
    const person = {
      id: row.id as string,
      district: (row.district as string | null) ?? null,
      districts: (row.districts as string[] | undefined) ?? [],
    };
    if (!matchesEvent(event, person, activityOwners)) continue;
    if (sent >= MAX_RECIPIENTS) break;
    await notify(
      {
        userId: person.id,
        type: "event_match",
        params: { title: event.title, district },
        url: `/events/${event.id}`,
        dedupeKey: `event_match:${event.id}`,
      },
      { site },
    );
    sent += 1;
  }
  return sent;
}
