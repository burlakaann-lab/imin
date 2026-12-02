import { PAID_REFUND_HOURS, PLANS } from "@/config/plans";
import { endsAtMs, startMs } from "./deposit";
import type { Attendee, EventItem } from "./types";

const HOUR = 3600_000;

export const isFree = (e: Pick<EventItem, "priceGrosze">) => e.priceGrosze === 0;
export const isLiveAttendee = (a: Attendee) => a.status !== "cancelled";

export function spotsLeft(event: EventItem, attendees: Attendee[]): number {
  const taken = attendees.filter((a) => a.eventId === event.id && isLiveAttendee(a)).length;
  return Math.max(0, event.capacity - taken);
}

/** Скільки безкоштовних записів людина має за весь час. Платні й скасовані не рахуються. */
export function freeJoinsTotal(attendees: Attendee[], events: EventItem[], userId: string): number {
  const free = new Set(events.filter(isFree).map((e) => e.id));
  return attendees.filter((a) => a.userId === userId && free.has(a.eventId) && isLiveAttendee(a))
    .length;
}

export type JoinCheck = "ok" | "own" | "cancelled" | "started" | "already" | "full" | "limit";

/** Чи може людина записатися. Ліміт безкоштовного плану стосується лише безкоштовних зустрічей. */
export function canJoin(args: {
  event: EventItem;
  attendees: Attendee[]; // усі записи на цю подію
  userAttendees: Attendee[]; // усі записи цієї людини (для ліміту безкоштовних)
  userEvents: EventItem[]; // події, на які вона записувалась
  userId: string;
  plan: keyof typeof PLANS;
  now?: Date;
}): JoinCheck {
  const { event, attendees, userAttendees, userEvents, userId, plan } = args;
  const now = args.now ?? new Date();
  if (event.hostId === userId) return "own";
  if (event.status === "cancelled") return "cancelled";
  if (startMs(event.startsAt) <= now.getTime()) return "started";
  if (attendees.some((a) => a.userId === userId && isLiveAttendee(a))) return "already";
  if (spotsLeft(event, attendees) === 0) return "full";
  if (
    isFree(event) &&
    freeJoinsTotal(userAttendees, userEvents, userId) >= PLANS[plan].freeEventJoins
  ) {
    return "limit";
  }
  return "ok";
}

/** Адреса видна лише організатору й тим, хто записаний. */
export function canSeeVenue(event: EventItem, userId: string, attendees: Attendee[]): boolean {
  return event.hostId === userId || attendees.some((a) => a.userId === userId && isLiveAttendee(a));
}

/** Платна подія: повне повернення, якщо скасував організатор або до початку 48 годин і більше. */
export function paidRefundDue(
  event: EventItem,
  cancelledBy: "host" | "attendee",
  now: Date = new Date(),
): boolean {
  if (cancelledBy === "host") return true;
  return startMs(event.startsAt) - now.getTime() >= PAID_REFUND_HOURS * HOUR;
}

/** Організатор може позначати присутність від початку події й до кінця вікна в 48 годин. */
export function checkinOpen(event: EventItem, now: Date = new Date()): boolean {
  return now.getTime() >= startMs(event.startsAt) && event.status === "published";
}

export const eventEndsAt = (e: EventItem) => new Date(endsAtMs(e.startsAt, e.durationMin));
