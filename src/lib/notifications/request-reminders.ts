import { supabaseConfigured } from "@/lib/auth/mode";
import { REQUEST_EXPIRY_HOURS } from "@/config/plans";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { notify } from "./index";

const HOUR = 3600_000;
/** Не нагадуємо про запит, який щойно прийшов: людина ще бачить лист про нього. */
const MIN_AGE_HOURS = 6;

type PendingRequest = { id: string; to_id: string; created_at: string };

/** Запити без відповіді, яким ще лишився час, але вони вже чекають не менше 6 годин. */
export function remindableRequests<T extends PendingRequest>(rows: T[], now: Date): T[] {
  return rows.filter((r) => {
    const age = now.getTime() - new Date(r.created_at).getTime();
    return age >= MIN_AGE_HOURS * HOUR && age < REQUEST_EXPIRY_HOURS * HOUR;
  });
}

/**
 * Нагадує адресатам про запити, що скоро згаснуть. Одне нагадування на запит (ключ дедуплікації).
 * Планувальник на Vercel Hobby працює раз на добу, тому нагадуємо всім, хто чекає не менше 6 годин.
 */
export async function enqueueRequestReminders(site: string, now: Date = new Date()) {
  if (!supabaseConfigured) return 0;
  const since = new Date(now.getTime() - REQUEST_EXPIRY_HOURS * HOUR).toISOString();
  const { data, error } = await createSupabaseAdminClient()
    .from("requests")
    .select("id, to_id, created_at")
    .eq("status", "pending")
    .gte("created_at", since);
  if (error) throw new Error(`request reminders: ${error.message}`);
  const due = remindableRequests((data ?? []) as PendingRequest[], now);
  for (const r of due) {
    const hours = Math.max(
      1,
      Math.round(
        (REQUEST_EXPIRY_HOURS * HOUR - (now.getTime() - new Date(r.created_at).getTime())) / HOUR,
      ),
    );
    await notify(
      {
        userId: r.to_id,
        type: "request_expiring",
        params: { name: "", hours },
        url: "/requests",
        dedupeKey: `request_expiring:${r.id}`,
      },
      { site },
    );
  }
  return due.length;
}
