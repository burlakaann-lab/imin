import { z } from "zod";
import {
  ABOUT_MAX,
  ACTIVITIES,
  ALCOHOL,
  DAYS,
  DISTRICTS,
  MAX_DISTRICTS,
  FORMATS,
  FREQUENCIES,
  GENDERS,
  GROUP_SIZES,
  LANGUAGE_CODES,
  LANGUAGE_LEVELS,
  LOOKING_FOR,
  MATTERS,
  MAX_MATTERS,
  MAX_TOPICS,
  REASONS,
  REFERRAL_OTHER_MAX,
  REFERRAL_SOURCES,
  SKILL_LEVELS,
  SLOTS,
  SPORT_ACTIVITIES,
  TIME_IN_CITY,
  TOPICS,
} from "@/config/taxonomy";
import { isAdult } from "./steps";

const slider = z.number().int().min(0).max(100);
const text = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .transform((v) => v || null);

/** Схема для кожного кроку анкети. Повертає лише ті поля профілю, які цей крок змінює. */
export const stepSchemas: Record<number, z.ZodType<Record<string, unknown>>> = {
  1: z.object({
    firstName: z.string().trim().min(1).max(40),
    birthDate: z
      .string()
      .regex(/^\d{4}-\d{2}-\d{2}$/)
      .refine((v) => isAdult(v), { message: "underage" }),
    gender: z.enum(GENDERS).nullable(),
    referralSource: z.enum(REFERRAL_SOURCES).nullable().optional(),
    referralOther: text(REFERRAL_OTHER_MAX).optional(),
  }),
  2: z
    .object({ districts: z.array(z.enum(DISTRICTS)).min(1).max(MAX_DISTRICTS) })
    .transform(({ districts }) => {
      const unique = [...new Set(districts)];
      return { districts: unique, district: unique[0] };
    }),
  3: z.object({
    languages: z
      .array(z.object({ code: z.enum(LANGUAGE_CODES), level: z.enum(LANGUAGE_LEVELS) }))
      .min(1)
      .max(12)
      .refine((list) => new Set(list.map((l) => l.code)).size === list.length),
  }),
  4: z.object({ timeInCity: z.enum(TIME_IN_CITY), reason: z.enum(REASONS) }),
  5: z.object({ lookingFor: z.array(z.enum(LOOKING_FOR)).min(1) }),
  6: z.object({
    activities: z
      .array(z.object({ key: z.enum(ACTIVITIES), level: z.enum(SKILL_LEVELS).nullable() }))
      .min(1)
      .refine((list) => new Set(list.map((a) => a.key)).size === list.length)
      // Рівень питаємо лише для спорту; для решти зберігаємо null.
      .transform((list) =>
        list.map((a) => ({ ...a, level: SPORT_ACTIVITIES.includes(a.key) ? a.level : null })),
      ),
  }),
  7: z.object({ topics: z.array(z.enum(TOPICS)).max(MAX_TOPICS) }),
  8: z.object({
    availability: z.array(z.object({ day: z.enum(DAYS), slot: z.enum(SLOTS) })).min(1),
    frequency: z.enum(FREQUENCIES),
  }),
  9: z.object({ groupSizes: z.array(z.enum(GROUP_SIZES)).min(1), format: z.enum(FORMATS) }),
  10: z.object({
    styleCalm: slider,
    styleSocial: slider,
    stylePlan: slider,
    alcohol: z.enum(ALCOHOL),
    alcoholComfortable: z.boolean(),
  }),
  11: z.object({ matters: z.array(z.enum(MATTERS)).min(1).max(MAX_MATTERS) }),
  12: z
    .object({ womenOnlyGroups: z.boolean() })
    .transform((v) => ({ ...v, comfortConfirmed: true })),
  13: z.object({ about: text(ABOUT_MAX), idealEvening: text(ABOUT_MAX) }),
};

export type StepResult =
  { ok: true; patch: Record<string, unknown> } | { ok: false; error: "underage" | "invalid" };

export function parseStep(step: number, input: unknown): StepResult {
  const schema = stepSchemas[step];
  if (!schema) return { ok: false, error: "invalid" };
  const parsed = schema.safeParse(input);
  if (parsed.success) return { ok: true, patch: parsed.data };
  const underage = parsed.error.issues.some((i) => i.message === "underage");
  return { ok: false, error: underage ? "underage" : "invalid" };
}
