import { eventEndsAt } from "./rules";
import type { Attendee, EventItem, HostReview } from "./types";

export const REVIEW_COMMENT_MAX = 500;

/** Відгук можна залишити після завершення події, якщо людина була записана (і не позначена «не прийшов»). */
export function canReview(
  event: EventItem,
  attendee: Pick<Attendee, "status"> | undefined,
  userId: string,
  existing: HostReview[],
  now: Date = new Date(),
): boolean {
  if (event.hostId === userId || event.status !== "published") return false;
  if (!attendee || (attendee.status !== "attended" && attendee.status !== "joined")) return false;
  if (now < eventEndsAt(event)) return false;
  return !existing.some((r) => r.eventId === event.id && r.authorId === userId);
}

export type ParsedReview = { ok: true; rating: number; comment: string | null } | { ok: false };

export function parseReview(rating: unknown, comment: unknown): ParsedReview {
  if (typeof rating !== "number" || !Number.isInteger(rating) || rating < 1 || rating > 5)
    return { ok: false };
  const text = typeof comment === "string" ? comment.trim() : "";
  if (text.length > REVIEW_COMMENT_MAX) return { ok: false };
  return { ok: true, rating, comment: text || null };
}

export function ratingSummary(reviews: Pick<HostReview, "rating">[]): {
  average: number | null;
  count: number;
} {
  if (!reviews.length) return { average: null, count: 0 };
  const sum = reviews.reduce((s, r) => s + r.rating, 0);
  return { average: Math.round((sum / reviews.length) * 10) / 10, count: reviews.length };
}
