/** Квіз-воронка: ключі питань і варіантів. Тексти лежать у messages/*.json у розділі `quiz`. */
export type QuizQuestion = {
  id: string;
  type: "single" | "multi";
  options: readonly string[];
};

export const QUIZ: readonly QuizQuestion[] = [
  { id: "time", type: "single", options: ["m3", "m12", "y3", "y3plus"] },
  { id: "wanted", type: "single", options: ["often", "sometimes", "rare", "never"] },
  { id: "result", type: "single", options: ["home", "alone", "cancel", "found"] },
  {
    id: "blockers",
    type: "multi",
    options: ["time", "nobody", "shy", "events", "trust", "language"],
  },
  { id: "coffee", type: "single", options: ["zero", "few", "some", "many"] },
  { id: "match", type: "single", options: ["very", "rather", "dontcare"] },
  {
    id: "interests",
    type: "multi",
    options: ["sport", "language", "coffee", "games", "workshop", "concert", "walk"],
  },
  { id: "group", type: "single", options: ["one", "small", "big"] },
  { id: "safety", type: "multi", options: ["verified", "public", "reviews", "women"] },
] as const;

/** Після яких питань (за id) показуємо «дзеркальну» картку з фактом. */
export const INSIGHT_AFTER: Record<string, "survey" | "plan"> = {
  wanted: "survey",
  coffee: "plan",
};

/** Скільки вечорів на місяць людина лишалась без компанії, за відповіддю на питання «wanted». */
export const EVENINGS_PER_MONTH: Record<string, number> = {
  often: 4,
  sometimes: 2,
  rare: 1,
  never: 0,
};

/** Теми, що найчастіше заважають, у порядку важливості для пояснення «як Imin це закриває». */
export const BLOCKER_PRIORITY = ["nobody", "shy", "time", "events", "trust", "language"] as const;

export const OFFER_COOKIE = "imin-offer";
