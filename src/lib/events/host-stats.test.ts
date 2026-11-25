import { describe, expect, it } from "vitest";
import { hostStats } from "./host-stats";
import type { Attendee, EventItem, LedgerEntry } from "./types";

const NOW = Date.parse("2026-11-25T12:00:00Z");
const event = (id: string, capacity: number, startsAt: string): EventItem =>
  ({ id, capacity, startsAt, status: "published", hostId: "h" }) as EventItem;
const att = (id: string, eventId: string, userId: string, status: Attendee["status"]): Attendee =>
  ({ id, eventId, userId, status }) as Attendee;
const sale = (
  eventId: string,
  net: number,
  at: string,
  kind: LedgerEntry["kind"] = "ticket_sale",
) =>
  ({
    id: Math.random().toString(),
    eventId,
    kind,
    hostNetGrosze: net,
    createdAt: at,
  }) as LedgerEntry;

describe("hostStats", () => {
  const events = [
    event("a", 4, "2026-12-01T10:00:00Z"),
    event("b", 10, "2026-12-05T10:00:00Z"),
    event("old", 5, "2026-11-01T10:00:00Z"),
  ];
  const attendees = [
    att("1", "a", "u1", "joined"),
    att("2", "a", "u2", "joined"),
    att("3", "a", "u3", "joined"),
    att("4", "a", "u4", "joined"),
    att("5", "b", "u1", "joined"),
    att("6", "old", "u1", "attended"),
    att("7", "old", "u2", "no_show"),
    att("8", "old", "u9", "cancelled"),
  ];
  const ledger = [
    sale("a", 3000, "2026-11-20T10:00:00Z"),
    sale("a", 3000, "2026-11-21T10:00:00Z"),
    sale("a", -3000, "2026-11-22T10:00:00Z", "ticket_refund"),
    sale("a", 3000, "2026-09-01T10:00:00Z"),
  ];
  const { stats, upcoming } = hostStats(events, attendees, ledger, NOW);

  it("рахує квитки й дохід лише за 30 днів, з поверненнями", () => {
    expect(stats.ticketsSold).toBe(1);
    expect(stats.netGrosze).toBe(3000);
  });
  it("відвідуваність і неявки з позначених", () => {
    expect(stats.attendanceRate).toBe(0.5);
    expect(stats.noShowRate).toBe(0.5);
  });
  it("повторні гості: були на 2+ подіях, скасовані не рахуються", () => {
    expect(stats.repeatRate).toBeCloseTo(2 / 4);
  });
  it("майбутні події зі станом", () => {
    expect(upcoming.map((r) => r.event.id)).toEqual(["a", "b"]);
    expect(upcoming[0]).toMatchObject({ sold: 4, state: "soldOut" });
    expect(upcoming[1]).toMatchObject({ sold: 1, state: "low" });
  });
  it("без даних: проценти порожні", () => {
    const empty = hostStats([], [], [], NOW).stats;
    expect(empty.attendanceRate).toBeNull();
    expect(empty.repeatRate).toBeNull();
  });
});
