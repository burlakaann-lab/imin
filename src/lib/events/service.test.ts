import { describe, expect, it } from "vitest";
import { mockProvider } from "@/lib/payments/mock-provider";
import type { PaymentsProvider } from "@/lib/payments/provider";
import { emptyEventsData, memoryEventsStore } from "./memory-store";
import {
  cancelAttendance,
  cancelEvent,
  checkInWithCode,
  joinEvent,
  markAttendance,
  runScheduled,
  updateCapacity,
} from "./service";
import type { EventItem } from "./types";

const START = "2026-12-20T18:00:00Z"; // 120 хв
const iso = (s: string) => new Date(s);

function setup(opts: { now?: string; event?: Partial<EventItem> } = {}) {
  const data = emptyEventsData();
  const store = memoryEventsStore(data);
  const log: string[] = [];
  const base = mockProvider();
  const payments: PaymentsProvider = {
    hold: async (...a) => {
      const r = await base.hold(...a);
      log.push(`hold:${r.ok}`);
      return r;
    },
    release: async (id) => void log.push(`release:${id.slice(0, 9)}`),
    capture: async (id) => void log.push(`capture:${id.slice(0, 9)}`),
    charge: async (...a) => {
      const r = await base.charge(...a);
      log.push(`charge:${r.ok}`);
      return r;
    },
    refund: async () => void log.push("refund"),
    startCardVerification: (...a) => base.startCardVerification(...a),
    confirmCardVerification: (...a) => base.confirmCardVerification(...a),
  };
  let now = iso(opts.now ?? "2026-12-17T10:00:00Z"); // за 3 дні до початку
  const d = { store, payments, now: () => now, depositEnabled: true };
  data.events.push({
    id: "e1",
    hostId: "host",
    title: "Padel",
    activity: "padel",
    description: "",
    district: "mokotow",
    venueName: "Klub",
    venueAddress: "ul. 1",
    startsAt: START,
    durationMin: 120,
    capacity: 5,
    language: "en",
    priceGrosze: 0,
    status: "published",
    checkinCode: "246810",
    createdAt: "2026-12-01T00:00:00Z",
    ...opts.event,
  });
  for (const id of ["u1", "u2", "u3", "u1-decline"])
    data.cards[id] = { brand: "visa", last4: "4242" };
  return { d, data, log, setNow: (s: string) => (now = iso(s)) };
}

const join = (d: ReturnType<typeof setup>["d"], userId = "u1", plan: "free" | "premium" = "free") =>
  joinEvent(d, { userId, eventId: "e1", plan });

describe("запис на безкоштовну зустріч", () => {
  it("без застави запис не потребує картки й нічого не утримує", async () => {
    const { d, data, log } = setup();
    delete data.cards.u1;
    const r = await join({ ...d, depositEnabled: false });
    expect(r.ok && r.attendee.depositState).toBe("none");
    expect(log).toEqual([]);
    expect(data.attendees).toHaveLength(1);
  });

  it("за 3 дні до початку утримання створюється одразу", async () => {
    const { d, data, log } = setup();
    const r = await join(d);
    expect(r.ok && r.attendee.depositState).toBe("held");
    expect(log).toEqual(["hold:true"]);
    expect(data.attendees).toHaveLength(1);
  });
  it("за 10 днів до початку зберігається лише картка, утримання ще немає", async () => {
    const { d, log } = setup({ now: "2026-12-10T10:00:00Z" });
    const r = await join(d);
    expect(r.ok && r.attendee.depositState).toBe("card_saved");
    expect(log).toEqual([]);
  });
  it("без картки запис не проходить", async () => {
    const { d, data } = setup();
    data.cards = {};
    expect(await join(d)).toEqual({ ok: false, error: "cardRequired" });
  });
  it("відхилена картка: запису немає", async () => {
    const { d, data } = setup();
    expect(await join(d, "u1-decline")).toEqual({ ok: false, error: "cardDeclined" });
    expect(data.attendees).toHaveLength(0);
  });
  it("друга безкоштовна зустріч упирається в ліміт Free", async () => {
    const { d, data } = setup();
    data.events.push({ ...data.events[0], id: "a" });
    expect((await joinEvent(d, { userId: "u1", eventId: "a", plan: "free" })).ok).toBe(true);
    expect(await join(d)).toEqual({ ok: false, error: "limit" });
    expect((await join(d, "u1", "premium")).ok).toBe(true);
  });
});

describe("присутність і неявка", () => {
  it("організатор позначив присутнім: утримання звільняється", async () => {
    const { d, data, log, setNow } = setup();
    const r = await join(d);
    if (!r.ok) throw new Error();
    setNow("2026-12-20T18:30:00Z");
    expect(
      await markAttendance(d, { hostId: "host", attendeeId: r.attendee.id, present: true }),
    ).toEqual({ ok: true });
    expect(data.attendees[0]).toMatchObject({ status: "attended", depositState: "released" });
    expect(log.at(-1)).toMatch(/^release/);
    expect(data.ledger).toHaveLength(0);
  });
  it("неявка: утримання списується й потрапляє в ledger", async () => {
    const { d, data, log, setNow } = setup();
    const r = await join(d);
    if (!r.ok) throw new Error();
    setNow("2026-12-20T18:30:00Z");
    await markAttendance(d, { hostId: "host", attendeeId: r.attendee.id, present: false });
    expect(data.attendees[0]).toMatchObject({ status: "no_show", depositState: "captured" });
    expect(log.at(-1)).toMatch(/^capture/);
    expect(data.ledger[0]).toMatchObject({ kind: "deposit_captured", grossGrosze: 2000 });
  });
  it("чужа людина не може позначати, і до початку події теж не можна", async () => {
    const { d, setNow } = setup();
    const r = await join(d);
    if (!r.ok) throw new Error();
    expect(
      (await markAttendance(d, { hostId: "host", attendeeId: r.attendee.id, present: true })).ok,
    ).toBe(false);
    setNow("2026-12-20T19:00:00Z");
    expect(
      (await markAttendance(d, { hostId: "stranger", attendeeId: r.attendee.id, present: true }))
        .ok,
    ).toBe(false);
  });
  it("повторне позначення не рухає гроші вдруге", async () => {
    const { d, log, setNow } = setup();
    const r = await join(d);
    if (!r.ok) throw new Error();
    setNow("2026-12-20T19:00:00Z");
    await markAttendance(d, { hostId: "host", attendeeId: r.attendee.id, present: false });
    const before = log.length;
    expect(
      (await markAttendance(d, { hostId: "host", attendeeId: r.attendee.id, present: true })).ok,
    ).toBe(false);
    expect(log.length).toBe(before);
  });
  it("запасний шлях: учасник вводить код організатора", async () => {
    const { d, data, setNow } = setup();
    const r = await join(d);
    if (!r.ok) throw new Error();
    setNow("2026-12-20T18:10:00Z");
    expect((await checkInWithCode(d, { userId: "u1", eventId: "e1", code: "000000" })).ok).toBe(
      false,
    );
    expect((await checkInWithCode(d, { userId: "u1", eventId: "e1", code: "246810" })).ok).toBe(
      true,
    );
    expect(data.attendees[0]).toMatchObject({ status: "attended", depositState: "released" });
  });
});

describe("скасування учасником", () => {
  it("за 24 години й раніше: нічого не списується", async () => {
    const { d, data, setNow } = setup();
    const r = await join(d);
    if (!r.ok) throw new Error();
    setNow("2026-12-19T18:00:00Z");
    expect(await cancelAttendance(d, { userId: "u1", attendeeId: r.attendee.id })).toEqual({
      ok: true,
      charged: false,
    });
    expect(data.attendees[0]).toMatchObject({ status: "cancelled", depositState: "released" });
    expect(data.ledger).toHaveLength(0);
  });
  it("пізніше за 24 години: це неявка, застава списується", async () => {
    const { d, data, setNow } = setup();
    const r = await join(d);
    if (!r.ok) throw new Error();
    setNow("2026-12-20T10:00:00Z");
    expect(await cancelAttendance(d, { userId: "u1", attendeeId: r.attendee.id })).toEqual({
      ok: true,
      charged: true,
    });
    expect(data.attendees[0].depositState).toBe("captured");
    expect(data.ledger[0].kind).toBe("deposit_captured");
  });
  it("організатор скасував подію: усі застави звільняються, навіть пізні", async () => {
    const { d, data, setNow } = setup();
    await join(d, "u1");
    await join(d, "u2");
    setNow("2026-12-20T16:00:00Z");
    expect(await cancelEvent(d, { hostId: "host", eventId: "e1" })).toEqual({ ok: true });
    expect(data.attendees.map((a) => a.depositState)).toEqual(["released", "released"]);
    expect(data.attendees.every((a) => a.status === "cancelled")).toBe(true);
    expect(data.ledger).toHaveLength(0);
  });
});

describe("кількість місць", () => {
  it("організатор змінює місця, але не нижче за вже записаних", async () => {
    const { d, data } = setup();
    await join(d, "u1");
    await join(d, "u2");
    await join(d, "u3");
    expect(await updateCapacity(d, { hostId: "host", eventId: "e1", capacity: 2 })).toEqual({
      ok: false,
      error: "belowTaken",
      taken: 3,
    });
    expect(await updateCapacity(d, { hostId: "host", eventId: "e1", capacity: 10 })).toEqual({
      ok: true,
    });
    expect(data.events[0].capacity).toBe(10);
  });
  it("чужа людина чи неправильне число: нічого не змінюється", async () => {
    const { d, data } = setup();
    expect(await updateCapacity(d, { hostId: "u1", eventId: "e1", capacity: 8 })).toMatchObject({
      ok: false,
    });
    expect(await updateCapacity(d, { hostId: "host", eventId: "e1", capacity: 101 })).toMatchObject(
      { ok: false },
    );
    expect(data.events[0].capacity).toBe(5);
  });
});

describe("планувальник", () => {
  it("ставить утримання рівно за 6 днів до початку", async () => {
    const { d, data, log, setNow } = setup({ now: "2026-12-05T10:00:00Z" });
    await join(d);
    expect(data.attendees[0].depositState).toBe("card_saved");
    setNow("2026-12-14T17:00:00Z");
    expect(await runScheduled(d)).toMatchObject({ held: 0 });
    setNow("2026-12-14T18:00:00Z");
    expect(await runScheduled(d)).toMatchObject({ held: 1 });
    expect(data.attendees[0]).toMatchObject({ depositState: "held" });
    expect(log).toContain("hold:true");
  });
  it("якщо картка відхилила утримання, місце звільняється", async () => {
    const { d, data, setNow } = setup({ now: "2026-12-05T10:00:00Z" });
    await join(d, "u1");
    data.attendees[0].userId = "u1-decline"; // картка стала недійсною до моменту утримання
    setNow("2026-12-15T10:00:00Z");
    expect(await runScheduled(d)).toMatchObject({ failed: 1 });
    expect(data.attendees[0]).toMatchObject({ depositState: "failed", status: "cancelled" });
  });
  it("якщо організатор нічого не позначив, через 48 годин усе звільняється автоматично", async () => {
    const { d, data, log, setNow } = setup();
    await join(d, "u1");
    await join(d, "u2");
    setNow("2026-12-22T19:59:00Z"); // за хвилину до кінця вікна (20:00 + 48 год = 22.12 20:00)
    expect(await runScheduled(d)).toMatchObject({ released: 0 });
    setNow("2026-12-22T20:00:00Z");
    expect(await runScheduled(d)).toMatchObject({ released: 2 });
    expect(data.attendees.map((a) => a.depositState)).toEqual(["released", "released"]);
    expect(log.filter((l) => l.startsWith("capture"))).toHaveLength(0);
    // повторний запуск нічого не змінює
    expect(await runScheduled(d)).toMatchObject({ released: 0 });
  });
  it("уже позначених організатором автозвільнення не зачіпає", async () => {
    const { d, data, setNow } = setup();
    const r = await join(d);
    if (!r.ok) throw new Error();
    setNow("2026-12-20T19:00:00Z");
    await markAttendance(d, { hostId: "host", attendeeId: r.attendee.id, present: false });
    setNow("2026-12-30T00:00:00Z");
    await runScheduled(d);
    expect(data.attendees[0].depositState).toBe("captured");
  });
});

describe("платні події", () => {
  const paid = { priceGrosze: 10000 };

  it("квиток оплачується одразу, без застави, комісія 15% іде в ledger", async () => {
    const { d, data, log } = setup({ event: paid });
    delete (data.cards as Record<string, unknown>).u1; // для платної події картка в профілі не потрібна
    const r = await join(d);
    expect(r.ok && r.attendee).toMatchObject({ depositState: "none" });
    expect(log).toEqual(["charge:true"]);
    expect(data.ledger[0]).toMatchObject({
      kind: "ticket_sale",
      grossGrosze: 10000,
      commissionGrosze: 1500,
      hostNetGrosze: 8500,
    });
  });
  it("платні події не рахуються в безкоштовний ліміт", async () => {
    const { d, data } = setup({ event: paid });
    for (const id of ["a", "b", "c"]) data.events.push({ ...data.events[0], id, priceGrosze: 0 });
    for (const id of ["a", "b", "c"])
      await joinEvent(d, { userId: "u1", eventId: id, plan: "free" });
    expect((await join(d, "u1")).ok).toBe(true);
  });
  it("скасування за 48 годин і раніше: повне повернення, ledger сходиться в нуль", async () => {
    const { d, data, log, setNow } = setup({ event: paid });
    const r = await join(d);
    if (!r.ok) throw new Error();
    setNow("2026-12-18T18:00:00Z");
    await cancelAttendance(d, { userId: "u1", attendeeId: r.attendee.id });
    expect(log).toContain("refund");
    expect(data.ledger.reduce((s, l) => s + l.grossGrosze, 0)).toBe(0);
    expect(data.ledger.reduce((s, l) => s + l.commissionGrosze, 0)).toBe(0);
  });
  it("скасування пізніше за 48 годин: повернення немає", async () => {
    const { d, data, log, setNow } = setup({ event: paid });
    const r = await join(d);
    if (!r.ok) throw new Error();
    setNow("2026-12-19T10:00:00Z");
    await cancelAttendance(d, { userId: "u1", attendeeId: r.attendee.id });
    expect(log).not.toContain("refund");
    expect(data.ledger).toHaveLength(1);
  });
  it("організатор скасував подію: усім повертаємо гроші", async () => {
    const { d, data, log } = setup({ event: paid });
    await join(d, "u1");
    await join(d, "u2");
    await cancelEvent(d, { hostId: "host", eventId: "e1" });
    expect(log.filter((l) => l === "refund")).toHaveLength(2);
    expect(data.ledger.reduce((s, l) => s + l.grossGrosze, 0)).toBe(0);
  });
  it("відхилена оплата: запису й ledger немає", async () => {
    const { d, data } = setup({ event: paid });
    expect(await join(d, "u1-decline")).toEqual({ ok: false, error: "cardDeclined" });
    expect(data.attendees).toHaveLength(0);
    expect(data.ledger).toHaveLength(0);
  });
});

describe("місця", () => {
  it("коли місць немає, запис відхиляється", async () => {
    const { d } = setup({ event: { capacity: 1 } });
    expect((await join(d, "u1")).ok).toBe(true);
    expect(await join(d, "u2")).toEqual({ ok: false, error: "full" });
  });
});

describe("картка людини", () => {
  it("можна замінити на нову, видалити й додати знову", async () => {
    const store = memoryEventsStore(emptyEventsData());
    await store.saveCard("u1", {
      brand: "visa",
      last4: "4242",
      verifiedAt: "2026-11-01T00:00:00Z",
    });
    await store.saveCard("u1", { brand: "card", last4: "1111", verifiedAt: null });
    expect(await store.getCard("u1")).toEqual({ brand: "card", last4: "1111", verifiedAt: null });
    await store.removeCard("u1");
    expect(await store.getCard("u1")).toBeNull();
    await store.saveCard("u1", { brand: "visa", last4: "4242" });
    expect((await store.getCard("u1"))?.last4).toBe("4242");
  });
});
