import { PLANS, REQUEST_EXPIRY_HOURS } from "@/config/plans";
import { ageOn } from "@/lib/profile/steps";
import type { ProfileData } from "@/lib/profile/types";
import type { ChatRequest, PublicCard, RequestStatus } from "./types";

export const MESSAGE_MAX = 1000;
export const INTRO_MAX = 300;

const HOUR = 60 * 60 * 1000;

export function expiresAt(request: Pick<ChatRequest, "createdAt">): Date {
  return new Date(new Date(request.createdAt).getTime() + REQUEST_EXPIRY_HOURS * HOUR);
}

/** Запит без відповіді через 24 години вважається простроченим. */
export function isExpired(request: ChatRequest, now: Date = new Date()): boolean {
  return request.status === "pending" && expiresAt(request) <= now;
}

export type EffectiveStatus = RequestStatus | "expired";

export function effectiveStatus(request: ChatRequest, now: Date = new Date()): EffectiveStatus {
  return isExpired(request, now) ? "expired" : request.status;
}

export function activeOutgoing(requests: ChatRequest[], userId: string, now: Date = new Date()) {
  return requests.filter((r) => r.fromId === userId && effectiveStatus(r, now) === "pending");
}

export type SendCheck = "ok" | "self" | "limit" | "exists";

/** Чи можна надіслати запит: не собі, не повторно, у межах ліміту плану. */
export function canSendRequest(
  requests: ChatRequest[],
  userId: string,
  targetId: string,
  plan: keyof typeof PLANS,
  now: Date = new Date(),
): SendCheck {
  if (userId === targetId) return "self";
  const open = requests.some(
    (r) =>
      ((r.fromId === userId && r.toId === targetId) ||
        (r.fromId === targetId && r.toId === userId)) &&
      ["pending", "accepted"].includes(effectiveStatus(r, now)),
  );
  if (open) return "exists";
  if (activeOutgoing(requests, userId, now).length >= PLANS[plan].activeOutgoingRequests)
    return "limit";
  return "ok";
}

export function toPublicCard(id: string, p: ProfileData, today: Date = new Date()): PublicCard {
  return {
    id,
    firstName: p.firstName ?? "",
    age: p.birthDate ? ageOn(p.birthDate, today) : 0,
    district: p.district,
    districts: p.districts?.length ? p.districts : p.district ? [p.district] : [],
    about: p.about,
    photoId: p.photos[0]?.id ?? null,
    activities: p.activities.map((a) => a.key),
    topics: p.topics,
    languages: p.languages.map((l) => l.code),
  };
}

export function otherParty(request: ChatRequest, userId: string): string {
  return request.fromId === userId ? request.toId : request.fromId;
}
