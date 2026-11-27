import { QUIZ } from "@/config/quiz";

/** Кроки квізу в порядку проходження: так їх бачить воронка в адмінці. */
export const QUIZ_STEPS = [
  "intro",
  ...QUIZ.map((q) => `q:${q.id}`),
  "mirror",
  "offer",
  "cta",
] as const;

export type QuizStep = (typeof QUIZ_STEPS)[number];

export const isQuizStep = (value: unknown): value is QuizStep =>
  typeof value === "string" && (QUIZ_STEPS as readonly string[]).includes(value);

export const NO_CAMPAIGN = "(без кампанії)";
