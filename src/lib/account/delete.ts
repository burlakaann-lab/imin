import { supabaseConfigured } from "@/lib/auth/mode";
import { cancelAttendance } from "@/lib/events/service";
import { getEventsStore } from "@/lib/events/store";
import { getPayments } from "@/lib/payments/provider";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { purgeMockUser } from "./mock-purge";

export type DeleteResult = { ok: true } | { ok: false; error: "hostsEvents" };

/**
 * Видалення акаунта. Спершу відпускаємо людину з подій (застави повертаються за звичайними правилами),
 * а якщо вона організує майбутню подію з учасниками, просимо спершу скасувати її, щоб не підвести людей.
 */
export async function deleteAccount(userId: string): Promise<DeleteResult> {
  const events = await getEventsStore();
  const payments = await getPayments();
  const now = Date.now();

  for (const event of await events.listEvents()) {
    if (
      event.hostId !== userId ||
      event.status !== "published" ||
      new Date(event.startsAt).getTime() <= now
    )
      continue;
    const guests = (await events.listAttendees(event.id)).filter((a) => a.status === "joined");
    if (guests.length > 0) return { ok: false, error: "hostsEvents" };
  }

  for (const attendee of await events.listUserAttendees(userId)) {
    if (attendee.status !== "joined") continue;
    await cancelAttendance({ store: events, payments }, { userId, attendeeId: attendee.id });
  }

  if (supabaseConfigured) {
    const admin = createSupabaseAdminClient();
    const { data } = await admin.storage.from("profile-photos").list(userId);
    if (data?.length)
      await admin.storage.from("profile-photos").remove(data.map((f) => `${userId}/${f.name}`));
    const { error } = await admin.auth.admin.deleteUser(userId);
    if (error) throw new Error(`delete user: ${error.message}`);
  } else {
    await purgeMockUser(userId);
  }
  return { ok: true };
}
