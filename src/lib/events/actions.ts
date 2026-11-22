"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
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
import { isVerified } from "@/lib/social/verified";
import { MAX_EVENTS_PER_DAY, parseEventInput, type ParseError } from "./schema";
import {
  cancelAttendance,
  cancelEvent,
  checkInWithCode,
  joinEvent,
  markAttendance,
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
  ).saveCard(user.id, { brand: digits.startsWith("4") ? "visa" : "card", last4: digits.slice(-4) });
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
