import { z } from "zod";
import { ACTIVITIES, DISTRICTS, LANGUAGE_CODES } from "@/config/taxonomy";
import { warsawLocalToIso } from "./time";

const HOUR = 3600_000;
export const MAX_EVENTS_PER_DAY = 5;
export const MAX_DAYS_AHEAD = 90;
export const MIN_PRICE_PLN = 5;
export const MAX_PRICE_PLN = 1000;

export const eventInputSchema = z.object({
  title: z.string().trim().min(3).max(80),
  activity: z.enum(ACTIVITIES as [string, ...string[]]),
  description: z.string().trim().max(1000),
  district: z.enum(DISTRICTS as unknown as [string, ...string[]]),
  venueName: z.string().trim().min(2).max(80),
  venueAddress: z.string().trim().min(3).max(160),
  startsLocal: z.string(),
  durationMin: z.coerce.number().int().min(15).max(720),
  capacity: z.coerce.number().int().min(2).max(100),
  language: z.enum(LANGUAGE_CODES as unknown as [string, ...string[]]),
  /** Ціна в злотих. 0 або порожньо: безкоштовна зустріч із заставою. */
  pricePln: z.coerce.number().min(0).max(MAX_PRICE_PLN).default(0),
});

export type EventInput = z.infer<typeof eventInputSchema>;

export type ParsedEvent = Omit<EventInput, "startsLocal" | "pricePln"> & {
  startsAt: string;
  priceGrosze: number;
};

export type ParseError = "invalid" | "badTime" | "past" | "tooFar" | "badPrice";

/** Перевіряє форму події. Час приходить за Варшавою, цінa в злотих, у базу йдуть UTC і groszy. */
export function parseEventInput(
  raw: unknown,
  now: Date = new Date(),
): { ok: true; event: ParsedEvent } | { ok: false; error: ParseError } {
  const parsed = eventInputSchema.safeParse(raw);
  if (!parsed.success) return { ok: false, error: "invalid" };
  const { startsLocal, pricePln, ...rest } = parsed.data;

  const startsAt = warsawLocalToIso(startsLocal);
  if (!startsAt) return { ok: false, error: "badTime" };
  const delta = new Date(startsAt).getTime() - now.getTime();
  if (delta < HOUR) return { ok: false, error: "past" };
  if (delta > MAX_DAYS_AHEAD * 24 * HOUR) return { ok: false, error: "tooFar" };

  if (pricePln !== 0 && pricePln < MIN_PRICE_PLN) return { ok: false, error: "badPrice" };
  return { ok: true, event: { ...rest, startsAt, priceGrosze: Math.round(pricePln * 100) } };
}
