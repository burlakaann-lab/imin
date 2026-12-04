import { randomUUID } from "node:crypto";
import { DEPOSIT_PLN, PLANS, depositEnabled } from "@/config/plans";
import type { PaymentsProvider } from "@/lib/payments/provider";
import { splitRefund, splitSale } from "@/lib/payments/ledger";
import {
  autoReleaseAt,
  holdDueAt,
  holdImmediately,
  isEarlyCancel,
  nextDepositState,
  type DepositAction,
} from "./deposit";
import {
  canJoin,
  checkinOpen,
  isFree,
  isLiveAttendee,
  paidRefundDue,
  type JoinCheck,
} from "./rules";
import type { EventsStore } from "./store";
import type { Attendee, DepositState, EventItem } from "./types";

const DEPOSIT_GROSZE = DEPOSIT_PLN * 100;

type Deps = {
  store: EventsStore;
  payments: PaymentsProvider;
  now?: () => Date;
  depositEnabled?: boolean;
};
type Plan = keyof typeof PLANS;

const nowOf = (d: Deps) => (d.now ? d.now() : new Date());

export type JoinResult =
  | { ok: true; attendee: Attendee }
  | { ok: false; error: JoinCheck | "cardRequired" | "cardDeclined" | "failed" };

/** Застосовує дію до застави: рухає гроші в провайдері лише якщо перехід допустимий. Повертає новий стан. */
async function moveDeposit(
  d: Deps,
  event: EventItem,
  a: Attendee,
  action: DepositAction,
): Promise<DepositState> {
  const next = nextDepositState(a.depositState, action);
  if (!next) return a.depositState; // уже кінцевий стан, повторно гроші не рухаємо
  if (a.depositRef) {
    if (next === "released") await d.payments.release(a.depositRef);
    if (next === "captured") await d.payments.capture(a.depositRef);
  }
  if (next === "captured") {
    // Списана застава лишається платформі. Виплати організаторам це фаза 2.
    await d.store.addLedger({
      id: randomUUID(),
      eventId: event.id,
      attendeeId: a.id,
      kind: "deposit_captured",
      grossGrosze: DEPOSIT_GROSZE,
      commissionGrosze: DEPOSIT_GROSZE,
      hostNetGrosze: 0,
      createdAt: nowOf(d).toISOString(),
    });
  }
  return next;
}

export async function joinEvent(
  d: Deps,
  args: { userId: string; eventId: string; plan: Plan },
): Promise<JoinResult> {
  const { store, payments } = d;
  const now = nowOf(d);
  const event = await store.getEvent(args.eventId);
  if (!event) return { ok: false, error: "cancelled" };

  const userAttendees = await store.listUserAttendees(args.userId);
  const allEvents = await store.listEvents();
  const check = canJoin({
    event,
    attendees: await store.listAttendees(event.id),
    userAttendees,
    userEvents: allEvents.filter((e) => userAttendees.some((a) => a.eventId === e.id)),
    userId: args.userId,
    plan: args.plan,
    now,
  });
  if (check !== "ok") return { ok: false, error: check };

  const attendee: Attendee = {
    id: randomUUID(),
    eventId: event.id,
    userId: args.userId,
    status: "joined",
    depositState: "none",
    depositRef: null,
    ticketRef: null,
    joinedAt: now.toISOString(),
    decidedAt: null,
  };

  if (isFree(event)) {
    // Без застави безкоштовна подія не потребує картки: просто записуємо.
    if (d.depositEnabled ?? depositEnabled()) {
      if (!(await store.getCard(args.userId))) return { ok: false, error: "cardRequired" };
      if (holdImmediately(event.startsAt, now)) {
        const hold = await payments.hold(args.userId, DEPOSIT_GROSZE, `deposit:${attendee.id}`);
        if (!hold.ok) return { ok: false, error: "cardDeclined" };
        attendee.depositState = "held";
        attendee.depositRef = hold.id;
      } else {
        attendee.depositState = "card_saved"; // утримання поставить планувальник за 6 днів до початку
      }
    }
  } else {
    const pay = await payments.charge(args.userId, event.priceGrosze, `ticket:${attendee.id}`);
    if (!pay.ok) return { ok: false, error: "cardDeclined" };
    attendee.ticketRef = pay.id;
  }

  const inserted = await store.insertAttendee(attendee);
  if (inserted !== "ok") {
    // Місце забрали паралельно: повертаємо гроші.
    if (attendee.depositRef) await payments.release(attendee.depositRef);
    if (attendee.ticketRef) await payments.refund(attendee.ticketRef);
    return { ok: false, error: inserted === "full" ? "full" : "already" };
  }
  if (attendee.ticketRef) {
    await store.addLedger({
      id: randomUUID(),
      eventId: event.id,
      attendeeId: attendee.id,
      kind: "ticket_sale",
      ...splitSale(event.priceGrosze),
      createdAt: now.toISOString(),
    });
  }
  return { ok: true, attendee };
}

async function refundTicket(d: Deps, event: EventItem, a: Attendee) {
  if (!a.ticketRef) return;
  await d.payments.refund(a.ticketRef);
  await d.store.addLedger({
    id: randomUUID(),
    eventId: event.id,
    attendeeId: a.id,
    kind: "ticket_refund",
    ...splitRefund(event.priceGrosze),
    createdAt: nowOf(d).toISOString(),
  });
}

/** Учасник скасовує запис. Безкоштовна: раніше за 24 год без списання, пізніше це неявка. Платна: повернення за 48 год. */
export async function cancelAttendance(d: Deps, args: { userId: string; attendeeId: string }) {
  const a = await d.store.getAttendee(args.attendeeId);
  if (!a || a.userId !== args.userId || a.status !== "joined") return { ok: false as const };
  const event = await d.store.getEvent(a.eventId);
  if (!event) return { ok: false as const };
  const now = nowOf(d);

  const patch: Partial<Attendee> = { status: "cancelled" };
  if (isFree(event)) {
    patch.depositState = await moveDeposit(
      d,
      event,
      a,
      isEarlyCancel(event.startsAt, now) ? "cancel_early" : "cancel_late",
    );
  } else if (paidRefundDue(event, "attendee", now)) {
    await refundTicket(d, event, a);
  }
  await d.store.updateAttendee(a.id, patch);
  return { ok: true as const, charged: patch.depositState === "captured" };
}

/** Організатор скасовує подію: усі застави звільняються, квитки повертаються. */
export async function cancelEvent(d: Deps, args: { hostId: string; eventId: string }) {
  const event = await d.store.getEvent(args.eventId);
  if (!event || event.hostId !== args.hostId || event.status === "cancelled")
    return { ok: false as const };
  await d.store.updateEvent(event.id, { status: "cancelled" });
  for (const a of await d.store.listAttendees(event.id)) {
    if (a.status !== "joined") continue;
    const patch: Partial<Attendee> = { status: "cancelled" };
    if (isFree(event)) patch.depositState = await moveDeposit(d, event, a, "host_cancelled");
    else await refundTicket(d, event, a);
    await d.store.updateAttendee(a.id, patch);
  }
  return { ok: true as const };
}

/** Організатор змінює кількість місць. Менше за вже записаних поставити не можна. */
export async function updateCapacity(
  d: Deps,
  args: { hostId: string; eventId: string; capacity: number },
) {
  const event = await d.store.getEvent(args.eventId);
  if (!event || event.hostId !== args.hostId || event.status !== "published")
    return { ok: false as const, error: "notAllowed" as const };
  if (!Number.isInteger(args.capacity) || args.capacity < 2 || args.capacity > 100)
    return { ok: false as const, error: "invalid" as const };
  const taken = (await d.store.listAttendees(event.id)).filter(isLiveAttendee).length;
  if (args.capacity < taken) return { ok: false as const, error: "belowTaken" as const, taken };
  await d.store.updateEvent(event.id, { capacity: args.capacity });
  return { ok: true as const };
}

/** Організатор позначає присутній чи ні. Присутній: застава звільняється, відсутній: списується. */
export async function markAttendance(
  d: Deps,
  args: { hostId: string; attendeeId: string; present: boolean },
) {
  const a = await d.store.getAttendee(args.attendeeId);
  if (!a || a.status !== "joined") return { ok: false as const };
  const event = await d.store.getEvent(a.eventId);
  if (!event || event.hostId !== args.hostId || !checkinOpen(event, nowOf(d)))
    return { ok: false as const };

  const patch: Partial<Attendee> = {
    status: args.present ? "attended" : "no_show",
    decidedAt: nowOf(d).toISOString(),
  };
  if (isFree(event))
    patch.depositState = await moveDeposit(d, event, a, args.present ? "present" : "absent");
  await d.store.updateAttendee(a.id, patch);
  return { ok: true as const };
}

/** Запасний шлях: учасник вводить код, який показує організатор. */
export async function checkInWithCode(
  d: Deps,
  args: { userId: string; eventId: string; code: string },
) {
  const event = await d.store.getEvent(args.eventId);
  if (!event || event.checkinCode !== args.code.trim() || !checkinOpen(event, nowOf(d)))
    return { ok: false as const };
  const mine = (await d.store.listAttendees(event.id)).find(
    (a) => a.userId === args.userId && a.status === "joined",
  );
  if (!mine) return { ok: false as const };
  const patch: Partial<Attendee> = { status: "attended", decidedAt: nowOf(d).toISOString() };
  if (isFree(event)) patch.depositState = await moveDeposit(d, event, mine, "present");
  await d.store.updateAttendee(mine.id, patch);
  return { ok: true as const };
}

/** Планувальник: ставить утримання за 6 днів до початку та звільняє застави, яких організатор не позначив за 48 годин. */
export async function runScheduled(d: Deps) {
  const now = nowOf(d);
  let held = 0;
  let failed = 0;
  let released = 0;
  for (const a of await d.store.listPendingAttendees()) {
    const event = await d.store.getEvent(a.eventId);
    if (!event || !isFree(event)) continue;

    if (
      a.depositState === "card_saved" &&
      event.status === "published" &&
      holdDueAt(event.startsAt) <= now
    ) {
      const hold = await d.payments.hold(a.userId, DEPOSIT_GROSZE, `deposit:${a.id}`);
      if (hold.ok) {
        await d.store.updateAttendee(a.id, { depositState: "held", depositRef: hold.id });
        held += 1;
      } else {
        // Картка відхилила: місце звільняємо, щоб воно не пустувало.
        await d.store.updateAttendee(a.id, { depositState: "failed", status: "cancelled" });
        failed += 1;
      }
      continue;
    }
    if (autoReleaseAt(event.startsAt, event.durationMin) <= now) {
      const next = await moveDeposit(d, event, a, "auto_release");
      await d.store.updateAttendee(a.id, { depositState: next, decidedAt: now.toISOString() });
      released += 1;
    }
  }
  return { held, failed, released };
}
