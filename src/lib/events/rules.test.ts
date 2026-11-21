import { describe, expect, it } from "vitest";
import {
  canJoin,
  canSeeVenue,
  checkinOpen,
  freeJoinsThisMonth,
  paidRefundDue,
  spotsLeft,
} from "./rules";
import type { Attendee, EventItem } from "./types";

const NOW = new Date("2026-12-01T12:00:00Z");

const event = (patch: Partial<EventItem> = {}): EventItem => ({
  id: "e1",
  hostId: "host",
  title: "Padel",
  activity: "padel",
  description: "",
  district: "mokotow",
  venueName: "Klub",
  venueAddress: "ul. Testowa 1",
  startsAt: "2026-12-10T18:00:00Z",
  durationMin: 120,
  capacity: 2,
  language: "en",
  priceGrosze: 0,
  status: "published",
  checkinCode: "123456",
  createdAt: "2026-11-20T10:00:00Z",
  ...patch,
});

const attendee = (patch: Partial<Attendee> = {}): Attendee => ({
  id: "a1",
  eventId: "e1",
  userId: "u1",
  status: "joined",
  depositState: "held",
  depositRef: null,
  ticketRef: null,
  joinedAt: "2026-12-01T10:00:00Z",
  decidedAt: null,
  ...patch,
});

const base = (over: Partial<Parameters<typeof canJoin>[0]> = {}) => ({
  event: event(),
  attendees: [] as Attendee[],
  userAttendees: [] as Attendee[],
  userEvents: [] as EventItem[],
  userId: "me",
  plan: "free" as const,
  now: NOW,
  ...over,
});

describe("canJoin", () => {
  it("звичайний запис", () => expect(canJoin(base())).toBe("ok"));
  it("організатор не записується на власну подію", () =>
    expect(canJoin(base({ userId: "host" }))).toBe("own"));
  it("скасовану й розпочату подію не можна", () => {
    expect(canJoin(base({ event: event({ status: "cancelled" }) }))).toBe("cancelled");
    expect(canJoin(base({ event: event({ startsAt: "2026-12-01T11:00:00Z" }) }))).toBe("started");
  });
  it("повторний запис і переповнена подія", () => {
    expect(canJoin(base({ attendees: [attendee({ userId: "me" })] }))).toBe("already");
    expect(
      canJoin(
        base({
          attendees: [attendee({ id: "x", userId: "p" }), attendee({ id: "y", userId: "q" })],
        }),
      ),
    ).toBe("full");
  });
  it("скасований запис звільняє місце й дозволяє записатися знову", () => {
    const cancelled = attendee({ userId: "me", status: "cancelled" });
    expect(canJoin(base({ attendees: [cancelled] }))).toBe("ok");
    expect(spotsLeft(event(), [cancelled])).toBe(2);
  });
});

describe("ліміт 3 безкоштовні записи на місяць", () => {
  const events = ["a", "b", "c"].map((id) => event({ id }));
  const joined = events.map((e, i) => attendee({ id: `j${i}`, eventId: e.id, userId: "me" }));

  it("четвертий безкоштовний запис дає paywall для Free, але не для Premium", () => {
    const args = base({ userAttendees: joined, userEvents: events });
    expect(canJoin(args)).toBe("limit");
    expect(canJoin({ ...args, plan: "premium" })).toBe("ok");
  });
  it("платні події не рахуються в ліміт і не блокуються ним", () => {
    const args = base({
      userAttendees: joined,
      userEvents: events,
      event: event({ id: "p", priceGrosze: 5000 }),
    });
    expect(canJoin(args)).toBe("ok");
    const paid = event({ id: "pp", priceGrosze: 5000 });
    expect(
      freeJoinsThisMonth(
        [...joined, attendee({ id: "pj", eventId: "pp", userId: "me" })],
        [...events, paid],
        "me",
        NOW,
      ),
    ).toBe(3);
  });
  it("записи минулого місяця не рахуються", () => {
    const old = joined.map((a) => ({ ...a, joinedAt: "2026-11-05T10:00:00Z" }));
    expect(canJoin(base({ userAttendees: old, userEvents: events }))).toBe("ok");
  });
  it("скасований запис не займає ліміт", () => {
    const cancelled = joined.map((a, i) => (i === 0 ? { ...a, status: "cancelled" as const } : a));
    expect(canJoin(base({ userAttendees: cancelled, userEvents: events }))).toBe("ok");
  });
});

describe("адреса", () => {
  it("видна лише організатору й записаним", () => {
    const att = [attendee({ userId: "me" })];
    expect(canSeeVenue(event(), "me", att)).toBe(true);
    expect(canSeeVenue(event(), "host", [])).toBe(true);
    expect(canSeeVenue(event(), "stranger", att)).toBe(false);
    expect(canSeeVenue(event(), "me", [attendee({ userId: "me", status: "cancelled" })])).toBe(
      false,
    );
  });
});

describe("повернення за платний квиток", () => {
  it("організатор скасував: завжди повертаємо", () => {
    expect(paidRefundDue(event(), "host", new Date("2026-12-10T17:00:00Z"))).toBe(true);
  });
  it("учасник: повертаємо за 48 годин і раніше, пізніше ні", () => {
    expect(paidRefundDue(event(), "attendee", new Date("2026-12-08T18:00:00Z"))).toBe(true);
    expect(paidRefundDue(event(), "attendee", new Date("2026-12-08T18:00:01Z"))).toBe(false);
  });
});

describe("check-in", () => {
  it("відкривається з початком події", () => {
    expect(checkinOpen(event(), new Date("2026-12-10T17:59:00Z"))).toBe(false);
    expect(checkinOpen(event(), new Date("2026-12-10T18:00:00Z"))).toBe(true);
    expect(checkinOpen(event({ status: "cancelled" }), new Date("2026-12-10T19:00:00Z"))).toBe(
      false,
    );
  });
});
