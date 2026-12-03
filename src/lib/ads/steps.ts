import { QUIZ } from "@/config/quiz";

/** Кроки квізу в порядку проходження: так їх бачить воронка в адмінці. */
export const QUIZ_STEPS = [
  "intro",
  ...QUIZ.map((q) => `q:${q.id}`),
  "mirror",
  "offer",
  "cta",
] as const;

/** Кроки другого квізу (/start2). Префікс `v2:` відрізняє їх від кроків /start в одній таблиці. */
export const QUIZ2_STEPS = [
  "v2:intro",
  "v2:age",
  "v2:social-proof",
  "v2:gender",
  "v2:looking-for",
  "v2:city",
  "v2:personality",
  "v2:opinions",
  "v2:habit",
  "v2:industry",
  "v2:interests",
  "v2:children",
  "v2:relationship",
  "v2:understand",
  "v2:country",
  "v2:loader",
  "v2:email",
  "v2:cta",
] as const;

export type QuizVariant = "v1" | "v2";
export const FUNNEL_STEPS: Record<QuizVariant, readonly string[]> = {
  v1: QUIZ_STEPS,
  v2: QUIZ2_STEPS,
};

/** Три віхи, спільні для обох квізів: старт, остання сторінка перед реєстрацією, натискання кнопки. */
export const MILESTONES = {
  v1: { started: "intro", end: "offer", cta: "cta" },
  v2: { started: "v2:intro", end: "v2:email", cta: "v2:cta" },
} as const;

export type QuizStep = (typeof QUIZ_STEPS)[number] | (typeof QUIZ2_STEPS)[number];

export const isQuizStep = (value: unknown): value is QuizStep =>
  typeof value === "string" &&
  ((QUIZ_STEPS as readonly string[]).includes(value) ||
    (QUIZ2_STEPS as readonly string[]).includes(value));

export const NO_CAMPAIGN = "(без кампанії)";
