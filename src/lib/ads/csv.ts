import {
  filterPeriod,
  type AdPerson,
  type DailySpend,
  type Period,
  type QuizEvent,
} from "./report";

const HEADER = [
  "type",
  "at",
  "session",
  "step",
  "quiz",
  "source",
  "campaign",
  "adset",
  "ad",
  "profile_ready",
  "claimed_premium",
  "spend_key",
  "spend_pln",
] as const;

/** Клітинка CSV: лапки навколо тексту з комою, лапками чи переносом; формули в Excel не виконуються. */
function cell(value: string | number | boolean | null | undefined): string {
  let s = value === null || value === undefined ? "" : String(value);
  if (/^[=+\-@]/.test(s)) s = `'${s}`;
  return /[",\n\r]/.test(s) ? `"${s.replace(/"/g, '""')}"` : s;
}

/** Усі дані трекера одним файлом: події квізу, реєстрації та витрати. Без пошт і імен. */
export function trackerCsv(
  input: { events: QuizEvent[]; people: AdPerson[]; daily: DailySpend[] },
  period: Period,
): string {
  const { events, people, daily } = filterPeriod(input, period);
  const rows: (string | number | boolean | null | undefined)[][] = [];
  for (const e of events)
    rows.push([
      "quiz",
      e.at,
      e.session,
      e.step,
      e.step.startsWith("v2:") ? "v2" : "v1",
      e.source,
      e.campaign,
      e.adset,
      e.ad,
    ]);
  for (const p of people)
    rows.push([
      "registration",
      p.at,
      "",
      "",
      "",
      p.source,
      p.campaign,
      p.adset,
      p.ad,
      p.profileReady,
      p.claimed,
    ]);
  for (const d of daily)
    rows.push(["spend", d.day, "", "", "", "", "", "", "", "", "", d.key, d.grosze / 100]);
  return [HEADER.join(","), ...rows.map((r) => HEADER.map((_, i) => cell(r[i])).join(","))].join(
    "\r\n",
  );
}
