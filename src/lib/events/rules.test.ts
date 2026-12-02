import { describe, expect, it } from "vitest";
import {
  canJoin,
  canSeeVenue,
  checkinOpen,
  freeJoinsTotal,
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

describe("ліміт: одна безкоштовна зустріч на профіль", () => {
  const first = event({ id: "a" });
  const joined = [attendee({ id: "j0", eventId: "a", userId: "me" })];

  it("друга безкоштовна зустріч дає paywall для Free, але не для Premium", () => {
    const args = base({ userAttendees: joined, userEvents: [first] });
    expect(canJoin(args)).toBe("limit");
    expect(canJoin({ ...args, plan: "premium" })).toBe("ok");
  });
  it("перша безкоштовна зустріч проходить", () => {
    expect(canJoin(base())).toBe("ok");
  });
  it("ліміт не скидається з новим місяцем", () => {
    const old = joined.map((a) => ({ ...a, joinedAt: "2026-01-05T10:00:00Z" }));
    expect(canJoin(base({ userAttendees: old, userEvents: [first] }))).toBe("limit");
  });
  it("платні події не рахуються в ліміт і не блокуються ним", () => {
    const paid = event({ id: "pp", priceGrosze: 5000 });
    const args = base({ userAttendees: joined, userEvents: [first], event: paid });
    expect(canJoin(args)).toBe("ok");
    expect(
      freeJoinsTotal(
        [...joined, attendee({ id: "pj", eventId: "pp", userId: "me" })],
        [first, paid],
        "me",
      ),
    ).toBe(1);
  });
  it("скасований запис не займає ліміт", () => {
    const cancelled = joined.map((a) => ({ ...a, status: "cancelled" as const }));
    expect(canJoin(base({ userAttendees: cancelled, userEvents: [first] }))).toBe("ok");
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
