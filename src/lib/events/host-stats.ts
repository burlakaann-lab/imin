import type { Attendee, EventItem, LedgerEntry } from "./types";

const DAY = 86_400_000;

export type HostStats = {
  ticketsSold: number;
  netGrosze: number;
  /** Частка тих, хто прийшов, серед позначених «прийшов» чи «не прийшов». Null, якщо ще нікого не позначено. */
  attendanceRate: number | null;
  noShowRate: number | null;
  /** Частка гостей, які були на двох і більше подіях цього організатора. Null, якщо гостей немає. */
  repeatRate: number | null;
};

export type HostEventRow = {
  event: EventItem;
  sold: number;
  netGrosze: number;
  state: "selling" | "soldOut" | "low" | "cancelled";
};

/** Цифри кабінету організатора за останні 30 днів і по кожній події. Усе рахується з уже відомих даних. */
export function hostStats(
  events: EventItem[],
  attendees: Attendee[],
  ledger: LedgerEntry[],
  now: number,
): { stats: HostStats; upcoming: HostEventRow[] } {
  const since = now - 30 * DAY;
  const live = attendees.filter((a) => a.status !== "cancelled");
  const sale = (l: LedgerEntry) => l.kind !== "deposit_captured";

  const ticketsSold = ledger.filter(
    (l) => l.kind === "ticket_sale" && Date.parse(l.createdAt) >= since,
  ).length;
  const refunded = ledger.filter(
    (l) => l.kind === "ticket_refund" && Date.parse(l.createdAt) >= since,
  ).length;
  const netGrosze = ledger
    .filter((l) => sale(l) && Date.parse(l.createdAt) >= since)
    .reduce((s, l) => s + l.hostNetGrosze, 0);

  const attended = attendees.filter((a) => a.status === "attended").length;
  const noShow = attendees.filter((a) => a.status === "no_show").length;
  const decided = attended + noShow;

  const visits = new Map<string, number>();
  for (const a of live) visits.set(a.userId, (visits.get(a.userId) ?? 0) + 1);
  const guests = visits.size;
  const repeat = [...visits.values()].filter((n) => n >= 2).length;

  const soldBy = new Map<string, number>();
  for (const a of live) soldBy.set(a.eventId, (soldBy.get(a.eventId) ?? 0) + 1);
  const upcoming = events
    .filter((e) => e.status === "published" && Date.parse(e.startsAt) > now)
    .sort((a, b) => a.startsAt.localeCompare(b.startsAt))
    .map((event): HostEventRow => {
      const sold = soldBy.get(event.id) ?? 0;
      const net = ledger
        .filter((l) => l.eventId === event.id && sale(l))
        .reduce((s, l) => s + l.hostNetGrosze, 0);
      const state =
        sold >= event.capacity ? "soldOut" : sold / event.capacity < 0.3 ? "low" : "selling";
      return { event, sold, netGrosze: net, state };
    });

  return {
    stats: {
      ticketsSold: Math.max(0, ticketsSold - refunded),
      netGrosze,
      attendanceRate: decided ? attended / decided : null,
      noShowRate: decided ? noShow / decided : null,
      repeatRate: guests ? repeat / guests : null,
    },
    upcoming,
  };
}
