import { splitEventLink } from "@/lib/chat/event-link";
import type { EventPreview, ThreadSnapshot } from "@/lib/chat/types";
import { getEventsStore } from "@/lib/events/store";
import { formatWarsaw } from "@/lib/events/time";

/** Додає до чату картки подій, на які є посилання в повідомленнях. Неопубліковані події не показуємо. */
export async function withEventPreviews(
  snap: ThreadSnapshot,
  locale: string,
): Promise<ThreadSnapshot> {
  const ids = [
    ...new Set(
      snap.messages.map((m) => splitEventLink(m.body).eventId).filter((id): id is string => !!id),
    ),
  ];
  if (ids.length === 0) return snap;
  const store = await getEventsStore();
  const events: Record<string, EventPreview> = {};
  for (const id of ids) {
    const e = await store.getEvent(id);
    if (!e || e.status !== "published") continue;
    events[id] = {
      id,
      title: e.title,
      activity: e.activity,
      whenLabel: formatWarsaw(e.startsAt, locale),
      venueName: e.venueName,
    };
  }
  return { ...snap, events };
}
