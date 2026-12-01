/** Квіз-воронка: ключі питань і варіантів. Тексти лежать у messages/*.json у розділі `quiz`. */
export type QuizQuestion = {
  id: string;
  type: "single" | "multi";
  options: readonly string[];
};

export const QUIZ: readonly QuizQuestion[] = [
  { id: "wanted", type: "single", options: ["often", "sometimes", "rare", "never"] },
  { id: "coffee", type: "single", options: ["zero", "few", "some", "many"] },
  {
    id: "blockers",
    type: "multi",
    options: ["time", "nobody", "shy", "events", "trust", "language"],
  },
  {
    id: "interests",
    type: "multi",
    options: ["sport", "language", "coffee", "games", "workshop", "concert", "walk"],
  },
] as const;

/** Після яких питань (за id) показуємо «дзеркальну» картку з фактом. */
export const INSIGHT_AFTER: Record<string, "survey" | "plan"> = {
  wanted: "survey",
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
