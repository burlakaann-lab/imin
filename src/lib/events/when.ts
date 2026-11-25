export const WHEN_FILTERS = ["today", "week", "weekend"] as const;
export type WhenFilter = (typeof WHEN_FILTERS)[number];

export const isWhenFilter = (v: string): v is WhenFilter =>
  (WHEN_FILTERS as readonly string[]).includes(v);

const WARSAW = "Europe/Warsaw";

/** Календарний день у Варшаві як YYYY-MM-DD і день тижня (0 = неділя). */
function warsawDay(ms: number): { date: string; weekday: number } {
  const date = new Intl.DateTimeFormat("en-CA", {
    timeZone: WARSAW,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(ms);
  const weekday = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].indexOf(
    new Intl.DateTimeFormat("en-US", { timeZone: WARSAW, weekday: "short" }).format(ms),
  );
  return { date, weekday };
}

const dayNumber = (date: string) => Date.parse(`${date}T00:00:00Z`) / 86_400_000;

/** Чи потрапляє подія у вибраний проміжок: сьогодні, найближчі 7 днів або найближчі вихідні (сб, нд). */
export function matchesWhen(startsAtIso: string, when: WhenFilter, nowMs: number): boolean {
  const today = warsawDay(nowMs);
  const event = warsawDay(Date.parse(startsAtIso));
  const diff = dayNumber(event.date) - dayNumber(today.date);
  if (diff < 0) return false;
  if (when === "today") return diff === 0;
  if (when === "week") return diff < 7;
  // Найближчі вихідні: з сьогоднішньої суботи (або неділі) до кінця неділі.
  const untilSunday = (7 - today.weekday) % 7;
  const saturdayOffset = today.weekday === 0 ? 0 : untilSunday - 1;
  const first = today.weekday === 0 ? 0 : Math.max(saturdayOffset, 0);
  return diff >= first && diff <= untilSunday;
}
