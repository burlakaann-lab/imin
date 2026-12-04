"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { after } from "next/server";
import { randomInt, randomUUID } from "node:crypto";
import { getCurrentUser } from "@/lib/auth/session";
import { requireActive } from "@/lib/safety/guard";
import { isMember } from "@/lib/communities/rules";
import { getCommunitiesStore } from "@/lib/communities/store";
import { isVisibleInMatching } from "@/lib/profile/steps";
import { getStore } from "@/lib/profile/store";
import { getPayments } from "@/lib/payments/provider";
import { getPlan } from "@/lib/plans";
import { MAX_PHOTO_BYTES, sniffImageType } from "@/lib/profile/image";
import { canReview, parseReview } from "./reviews";
import { notifyNewEvent } from "@/lib/notifications/event-match";
import { siteUrl } from "@/lib/site-url";
import { isVerified } from "@/lib/social/verified";
import { MAX_EVENTS_PER_DAY, parseEventInput, type ParseError } from "./schema";
import {
  cancelAttendance,
  cancelEvent,
  checkInWithCode,
  joinEvent,
  markAttendance,
  updateCapacity,
  type JoinResult,
} from "./service";
import { getEventsStore } from "./store";
import type { EventItem } from "./types";

async function me() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  await requireActive(user);
  return user;
}

async function deps() {
  return { store: await getEventsStore(), payments: await getPayments() };
}

export type CreateEventState = {
  error?:
    | ParseError
    | "notVerified"
    | "notReady"
    | "hostCardRequired"
    | "rateLimit"
    | "notMember"
    | "invalidImage"
    | "tooLarge"
    | "failed";
  values?: Record<string, string>;
};

export async function createEventAction(
  _prev: CreateEventState,
  formData: FormData,
): Promise<CreateEventState> {
  const user = await me();
  const values = Object.fromEntries(
    [...formData.entries()].filter(([, v]) => typeof v === "string"),
  ) as Record<string, string>;
  if (!isVerified(user)) return { error: "notVerified", values };
  if (!isVisibleInMatching(await (await getStore()).get(user.id)))
    return { error: "notReady", values };

  const parsed = parseEventInput(values);
  if (!parsed.ok) return { error: parsed.error, values };

  // Обкладинка необовʼязкова. Тип визначаємо за байтами, а не за іменем файлу.
  const file = formData.get("image");
  let image: { bytes: Uint8Array; contentType: string } | null = null;
  if (file instanceof File && file.size > 0) {
    if (file.size > MAX_PHOTO_BYTES) return { error: "tooLarge", values };
    const bytes = new Uint8Array(await file.arrayBuffer());
    const contentType = sniffImageType(bytes);
    if (!contentType) return { error: "invalidImage", values };
    image = { bytes, contentType };
  }

  const store = await getEventsStore();
  // Комерційний організатор спершу підтверджує картку: перевірка без списання.
  if (parsed.event.priceGrosze > 0 && !(await store.getCard(user.id))?.verifiedAt)
    return { error: "hostCardRequired", values };
  const dayAgo = Date.now() - 24 * 3600_000;
  const recent = (await store.listEvents()).filter(
    (e) => e.hostId === user.id && new Date(e.createdAt).getTime() > dayAgo,
  );
  if (recent.length >= MAX_EVENTS_PER_DAY) return { error: "rateLimit", values };

  // Подію в спільноті може створити лише її учасник.
  const communityId = values.community || null;
  if (communityId) {
    const members = await (await getCommunitiesStore()).members(communityId);
    if (!isMember(members, user.id)) return { error: "notMember", values };
  }

  const e = parsed.event;
  const event: EventItem = {
    id: randomUUID(),
    hostId: user.id,
    communityId,
    title: e.title,
    activity: e.activity as EventItem["activity"],
    description: e.description,
    district: e.district as EventItem["district"],
    venueName: e.venueName,
    venueAddress: e.venueAddress,
    startsAt: e.startsAt,
    durationMin: e.durationMin,
    capacity: e.capacity,
    language: e.language,
    priceGrosze: e.priceGrosze,
    status: "published",
    checkinCode: String(randomInt(0, 1_000_000)).padStart(6, "0"),
    createdAt: new Date().toISOString(),
  };
  try {
    await store.insertEvent(event);
  } catch {
    return { error: "failed", values };
  }
  if (image) {
    try {
      await store.saveImage(event.id, image);
    } catch (error) {
      // Подія вже створена: без картинки вона все одно працює.
      console.error("event image failed", error);
    }
  }
  // Людям, яким подія підходить, надсилаємо сповіщення й лист після відповіді організатору.
  try {
    const site = await siteUrl();
    after(async () => {
      try {
        await notifyNewEvent(event, site);
      } catch (error) {
        console.error("notify new event failed", error);
      }
    });
  } catch (error) {
    console.error("notify new event failed", error);
  }
  revalidatePath("/events");
  redirect(`/events/${event.id}`);
}

export type JoinActionResult =
  | { ok: true }
  | { ok: false; error: Exclude<JoinResult, { ok: true }>["error"] | "notVerified" | "notReady" };

export async function joinEventAction(eventId: string): Promise<JoinActionResult> {
  const user = await me();
  if (!isVerified(user)) return { ok: false, error: "notVerified" };
  if (!isVisibleInMatching(await (await getStore()).get(user.id)))
    return { ok: false, error: "notReady" };
  const plan = await getPlan(user.id);
  const result = await joinEvent(await deps(), { userId: user.id, eventId, plan });
  revalidatePath(`/events/${eventId}`);
  return result.ok ? { ok: true } : { ok: false, error: result.error };
}

/** Тестова картка. Справжнє збереження картки через Stripe Elements підключимо окремо. */
export async function saveTestCardAction(number: string): Promise<{ ok: boolean }> {
  const user = await me();
  const digits = number.replace(/\s+/g, "");
  if (!/^\d{16}$/.test(digits)) return { ok: false };
  await (
    await getEventsStore()
  ).saveCard(user.id, {
    brand: digits.startsWith("4") ? "visa" : "card",
    last4: digits.slice(-4),
    // Нова картка ще не підтверджена банком, навіть якщо попередня була.
    verifiedAt: null,
  });
  revalidatePath("/settings");
  return { ok: true };
}

/** Видаляє збережену картку. Нову можна додати в налаштуваннях або під час запису на подію. */
export async function removeCardAction(): Promise<{ ok: true }> {
  const user = await me();
  await (await getEventsStore()).removeCard(user.id);
  revalidatePath("/settings");
  revalidatePath("/events", "layout");
  return { ok: true };
}

export type HostCardStart =
  | { ok: true; verificationId: string; brand: string; last4: string }
  | { ok: false; error: "cardInvalid" | "cardDeclined" };

/** Крок 1: банк отримує запит на 0 зл і надсилає код підтвердження. Гроші не списуються. */
export async function startHostCardVerificationAction(number: string): Promise<HostCardStart> {
  const user = await me();
  const digits = number.replace(/\s+/g, "");
  if (!/^\d{16}$/.test(digits)) return { ok: false, error: "cardInvalid" };
  const started = await (await getPayments()).startCardVerification(user.id);
  if (!started.ok) return { ok: false, error: "cardDeclined" };
  return {
    ok: true,
    verificationId: started.id,
    brand: digits.startsWith("4") ? "visa" : "card",
    last4: digits.slice(-4),
  };
}

/** Крок 2: людина ввела код із банку. Лише після цього картка вважається підтвердженою. */
export async function confirmHostCardVerificationAction(
  verificationId: string,
  bankCode: string,
  card: { brand: string; last4: string },
): Promise<{ ok: true } | { ok: false; error: "bankDeclined" }> {
  const user = await me();
  const done = await (
    await getPayments()
  ).confirmCardVerification(user.id, verificationId, bankCode.trim());
  if (!done.ok) return { ok: false, error: "bankDeclined" };
  await (
    await getEventsStore()
  ).saveCard(user.id, {
    brand: card.brand.slice(0, 20),
    last4: /^\d{4}$/.test(card.last4) ? card.last4 : "0000",
    verifiedAt: new Date().toISOString(),
  });
  revalidatePath("/host");
  return { ok: true };
}

export type ReviewResult = { ok: true } | { ok: false; error: "invalid" | "notAllowed" | "failed" };

/** Відгук про організатора після події: 1–5 зірок і необов'язковий коментар. */
export async function submitReviewAction(
  eventId: string,
  rating: number,
  comment: string,
): Promise<ReviewResult> {
  const user = await me();
  const parsed = parseReview(rating, comment);
  if (!parsed.ok) return { ok: false, error: "invalid" };
  const store = await getEventsStore();
  const event = await store.getEvent(eventId);
  if (!event) return { ok: false, error: "notAllowed" };
  const [attendees, existing] = await Promise.all([
    store.listAttendees(eventId),
    store.reviewsForEvent(eventId),
  ]);
  const mine = attendees.find((a) => a.userId === user.id);
  if (!canReview(event, mine, user.id, existing)) return { ok: false, error: "notAllowed" };
  try {
    const saved = await store.addReview({
      id: randomUUID(),
      eventId,
      hostId: event.hostId,
      authorId: user.id,
      rating: parsed.rating,
      comment: parsed.comment,
      createdAt: new Date().toISOString(),
    });
    if (saved === "duplicate") return { ok: false, error: "notAllowed" };
  } catch {
    return { ok: false, error: "failed" };
  }
  revalidatePath(`/events/${eventId}`);
  revalidatePath("/host");
  return { ok: true };
}

export async function cancelAttendanceAction(attendeeId: string, eventId: string) {
  const user = await me();
  await cancelAttendance(await deps(), { userId: user.id, attendeeId });
  revalidatePath(`/events/${eventId}`);
}

export async function cancelEventAction(eventId: string) {
  const user = await me();
  await cancelEvent(await deps(), { hostId: user.id, eventId });
  revalidatePath(`/events/${eventId}`);
  revalidatePath("/events");
}

export async function updateCapacityAction(eventId: string, formData: FormData) {
  const user = await me();
  const result = await updateCapacity(await deps(), {
    hostId: user.id,
    eventId,
    capacity: Number(formData.get("capacity")),
  });
  revalidatePath(`/events/${eventId}`);
  revalidatePath("/events");
  revalidatePath("/host");
  if (!result.ok) redirect(`/events/${eventId}?capacityError=${result.error}`);
  redirect(`/events/${eventId}?capacitySaved=1`);
}

export async function markAttendanceAction(attendeeId: string, eventId: string, present: boolean) {
  const user = await me();
  await markAttendance(await deps(), { hostId: user.id, attendeeId, present });
  revalidatePath(`/events/${eventId}`);
}

export async function checkInCodeAction(eventId: string, code: string): Promise<{ ok: boolean }> {
  const user = await me();
  const result = await checkInWithCode(await deps(), { userId: user.id, eventId, code });
  revalidatePath(`/events/${eventId}`);
  return { ok: result.ok };
}
