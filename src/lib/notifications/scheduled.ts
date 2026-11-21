import type { EventsStore } from "@/lib/events/store";
import { formatWarsaw } from "@/lib/events/time";
import { enqueue } from "./service";
import { reminderDue, type ReminderKind } from "./rules";
import type { NotificationsStore } from "./store";

const KINDS: ReminderKind[] = ["event_reminder_24h", "event_reminder_2h"];

/**
 * Створює нагадування про події. Ключ дедуплікації гарантує одне нагадування кожного виду
 * на людину й подію, скільки б разів планувальник не запускався.
 */
export async function enqueueEventReminders(
  d: { notifications: NotificationsStore; events: EventsStore; now?: () => Date },
  locale = "en",
) {
  const now = d.now ? d.now() : new Date();
  let created = 0;
  for (const event of await d.events.listEvents()) {
    if (event.status !== "published" || new Date(event.startsAt) <= now) continue;
    const attendees = (await d.events.listAttendees(event.id)).filter((a) => a.status === "joined");
    for (const attendee of attendees) {
      for (const kind of KINDS) {
        if (!reminderDue(kind, event.startsAt, attendee.joinedAt, now)) continue;
        const made = await enqueue(
          { store: d.notifications, now: d.now },
          {
            userId: attendee.userId,
            type: kind,
            params: { title: event.title, when: formatWarsaw(event.startsAt, locale) },
            url: `/events/${event.id}`,
            dedupeKey: `${kind}:${event.id}`,
          },
        );
        if (made) created += 1;
      }
    }
  }
  return created;
}
