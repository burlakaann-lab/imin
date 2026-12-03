import { warsawDate } from "@/lib/events/calendar";
import { FUNNEL_STEPS, MILESTONES, NO_CAMPAIGN, type QuizVariant } from "./steps";

export type QuizEvent = {
  session: string;
  step: string;
  source: string | null;
  campaign: string | null;
  adset?: string | null;
  ad?: string | null;
  /** Момент події (ISO), потрібен для звіту по днях. */
  at?: string;
};

/** Рівень звіту: кампанія, адсет усередині кампанії або окреме оголошення. */
export const LEVELS = ["campaign", "adset", "ad"] as const;
export type Level = (typeof LEVELS)[number];
export const isLevel = (v: unknown): v is Level =>
  typeof v === "string" && (LEVELS as readonly string[]).includes(v);

export type AdPerson = {
  source: string;
  campaign: string | null;
  adset?: string | null;
  ad?: string | null;
  /** Коли зареєструвалась (ISO). */
  at?: string;
  profileReady: boolean;
  claimed: boolean;
};

export type CampaignRow = {
  campaign: string;
  quizStarted: number;
  quizOffer: number;
  quizCta: number;
  registered: number;
  profileReady: number;
  claimed: number;
  spendGrosze: number | null;
  /** Ціна за реєстрацію й за готовий профіль, у groszach. Немає витрат чи людей, немає й ціни. */
  perRegistration: number | null;
  perProfileReady: number | null;
};

/** До якої з трьох віх квізу належить крок (обидва квізи разом). */
function milestoneOf(step: string): "started" | "end" | "cta" | null {
  for (const m of Object.values(MILESTONES)) {
    if (step === m.started) return "started";
    if (step === m.end) return "end";
    if (step === m.cta) return "cta";
  }
  return null;
}

const per = (spend: number | null, count: number) =>
  spend !== null && count > 0 ? Math.round(spend / count) : null;

const NONE = "—";

/** Назва рядка звіту на вибраному рівні: «кампанія», «кампанія / адсет» або «кампанія / адсет / оголошення». */
export function keyOf(
  level: Level,
  p: { campaign: string | null; adset?: string | null; ad?: string | null },
): string {
  const parts = [p.campaign ?? NO_CAMPAIGN];
  if (level !== "campaign") parts.push(p.adset ?? NONE);
  if (level === "ad") parts.push(p.ad ?? NONE);
  return parts.join(" / ");
}

/** Мітки сесії беруться з першої події, де вони відомі (в посиланні вони є лише на першому кроці). */
function sessionKeys(events: QuizEvent[], level: Level): Map<string, string | null> {
  const map = new Map<string, string | null>();
  for (const e of events) if (!map.get(e.session) && e.source) map.set(e.session, keyOf(level, e));
  for (const e of events) if (!map.has(e.session)) map.set(e.session, null);
  return map;
}

export function buildReport(input: {
  events: QuizEvent[];
  people: AdPerson[];
  spend: Record<string, number>;
  level?: Level;
}): CampaignRow[] {
  const level = input.level ?? "campaign";
  const sessions = sessionKeys(input.events, level);
  const rows = new Map<string, CampaignRow>();
  const row = (campaign: string): CampaignRow => {
    let r = rows.get(campaign);
    if (!r) {
      r = {
        campaign,
        quizStarted: 0,
        quizOffer: 0,
        quizCta: 0,
        registered: 0,
        profileReady: 0,
        claimed: 0,
        spendGrosze: input.spend[campaign] ?? null,
        perRegistration: null,
        perProfileReady: null,
      };
      rows.set(campaign, r);
    }
    return r;
  };

  const seen = new Set<string>();
  for (const e of input.events) {
    const campaign = sessions.get(e.session);
    if (!campaign) continue; // без мітки це не реклама (органіка не в цьому звіті)
    const key = `${e.session}|${e.step}`;
    if (seen.has(key)) continue;
    seen.add(key);
    const m = milestoneOf(e.step);
    if (m === "started") row(campaign).quizStarted += 1;
    if (m === "end") row(campaign).quizOffer += 1;
    if (m === "cta") row(campaign).quizCta += 1;
  }
  for (const p of input.people) {
    const r = row(keyOf(level, p));
    r.registered += 1;
    if (p.profileReady) r.profileReady += 1;
    if (p.claimed) r.claimed += 1;
  }
  // Рядок з витратами без трафіку теж має бути в таблиці (лише того ж рівня: у ключі стільки частин, скільки в рівні).
  const parts = LEVELS.indexOf(level) + 1;
  for (const key of Object.keys(input.spend)) if (key.split(" / ").length === parts) row(key);

  return [...rows.values()]
    .map((r) => ({
      ...r,
      perRegistration: per(r.spendGrosze, r.registered),
      perProfileReady: per(r.spendGrosze, r.profileReady),
    }))
    .sort((a, b) => b.registered - a.registered || b.quizStarted - a.quizStarted);
}

/** Скільки сесій дійшло до кожного кроку квізу. `campaign` null означає всі кампанії з міткою. */
export function funnel(
  events: QuizEvent[],
  campaign: string | null,
  level: Level = "campaign",
  variant: QuizVariant = "v1",
) {
  const sessions = sessionKeys(events, level);
  const reached = new Map<string, Set<string>>();
  for (const e of events) {
    const c = sessions.get(e.session);
    if (!c || (campaign && c !== campaign)) continue;
    if (!reached.has(e.step)) reached.set(e.step, new Set());
    reached.get(e.step)!.add(e.session);
  }
  const first = reached.get(MILESTONES[variant].started)?.size ?? 0;
  return FUNNEL_STEPS[variant].map((step) => {
    const count = reached.get(step)?.size ?? 0;
    return { step, count, share: first > 0 ? count / first : 0 };
  });
}

export type VariantRow = {
  variant: QuizVariant;
  started: number;
  reachedEnd: number;
  cta: number;
  /** Частки від тих, хто почав квіз (0..1). */
  endShare: number | null;
  ctaShare: number | null;
};

/** Порівняння двох квізів (/start і /start2) за тими самими фільтрами, що й воронка. */
export function compareVariants(
  events: QuizEvent[],
  campaign: string | null,
  level: Level = "campaign",
): VariantRow[] {
  return (["v1", "v2"] as const).map((variant) => {
    const byStep = new Map(funnel(events, campaign, level, variant).map((s) => [s.step, s.count]));
    const m = MILESTONES[variant];
    const started = byStep.get(m.started) ?? 0;
    const reachedEnd = byStep.get(m.end) ?? 0;
    const cta = byStep.get(m.cta) ?? 0;
    return {
      variant,
      started,
      reachedEnd,
      cta,
      endShare: started > 0 ? reachedEnd / started : null,
      ctaShare: started > 0 ? cta / started : null,
    };
  });
}

export type DailySpend = { day: string; key: string; grosze: number };

export type DayRow = {
  day: string;
  quizStarted: number;
  quizOffer: number;
  quizCta: number;
  registered: number;
  profileReady: number;
  claimed: number;
  spendGrosze: number | null;
  perRegistration: number | null;
  perProfileReady: number | null;
};

const dayOf = (iso: string | undefined) => (iso ? warsawDate(Date.parse(iso)) : null);

/**
 * Звіт по днях (за варшавським часом). `key` null означає весь рівень, інакше один рядок звіту.
 * Квіз рахується за днем першої події сесії, реєстрація за днем реєстрації (готовий профіль і Premium теж за днем реєстрації).
 */
export function dailyReport(input: {
  events: QuizEvent[];
  people: AdPerson[];
  daily: DailySpend[];
  level: Level;
  key: string | null;
}): DayRow[] {
  const { level, key } = input;
  const parts = LEVELS.indexOf(level) + 1;
  const sessions = sessionKeys(input.events, level);
  const rows = new Map<string, DayRow>();
  const row = (day: string): DayRow => {
    let r = rows.get(day);
    if (!r) {
      r = {
        day,
        quizStarted: 0,
        quizOffer: 0,
        quizCta: 0,
        registered: 0,
        profileReady: 0,
        claimed: 0,
        spendGrosze: null,
        perRegistration: null,
        perProfileReady: null,
      };
      rows.set(day, r);
    }
    return r;
  };

  // День сесії квізу = день її першої події.
  const sessionDay = new Map<string, string>();
  for (const e of [...input.events].sort((a, b) => (a.at ?? "").localeCompare(b.at ?? ""))) {
    const day = dayOf(e.at);
    if (day && !sessionDay.has(e.session)) sessionDay.set(e.session, day);
  }
  const seen = new Set<string>();
  for (const e of input.events) {
    const k = sessions.get(e.session);
    const day = sessionDay.get(e.session);
    if (!k || !day || (key && k !== key)) continue;
    const id = `${e.session}|${e.step}`;
    if (seen.has(id)) continue;
    seen.add(id);
    const m = milestoneOf(e.step);
    if (m === "started") row(day).quizStarted += 1;
    if (m === "end") row(day).quizOffer += 1;
    if (m === "cta") row(day).quizCta += 1;
  }
  for (const p of input.people) {
    const day = dayOf(p.at);
    if (!day || (key && keyOf(level, p) !== key)) continue;
    const r = row(day);
    r.registered += 1;
    if (p.profileReady) r.profileReady += 1;
    if (p.claimed) r.claimed += 1;
  }
  for (const s of input.daily) {
    if (key ? s.key !== key : s.key.split(" / ").length !== parts) continue;
    const r = row(s.day);
    r.spendGrosze = (r.spendGrosze ?? 0) + s.grosze;
  }
  return [...rows.values()]
    .map((r) => ({
      ...r,
      perRegistration: per(r.spendGrosze, r.registered),
      perProfileReady: per(r.spendGrosze, r.profileReady),
    }))
    .sort((a, b) => b.day.localeCompare(a.day));
}

export type Period = { from: string | null; to: string | null };
export const NO_PERIOD: Period = { from: null, to: null };
const DAY = /^\d{4}-\d{2}-\d{2}$/;
export const parseDay = (v: unknown): string | null =>
  typeof v === "string" && DAY.test(v) ? v : null;

const inRange = (day: string | null, { from, to }: Period) =>
  day !== null && (!from || day >= from) && (!to || day <= to);

/** Залишає лише те, що сталося в період (включно з обома межами, дні за варшавським часом). Квіз за днем першої події сесії. */
export function filterPeriod<E extends QuizEvent, P extends AdPerson>(
  input: { events: E[]; people: P[]; daily: DailySpend[] },
  period: Period,
) {
  if (!period.from && !period.to) return input;
  const sessionDay = new Map<string, string>();
  for (const e of [...input.events].sort((a, b) => (a.at ?? "").localeCompare(b.at ?? ""))) {
    const day = dayOf(e.at);
    if (day && !sessionDay.has(e.session)) sessionDay.set(e.session, day);
  }
  return {
    events: input.events.filter((e) => inRange(sessionDay.get(e.session) ?? null, period)),
    people: input.people.filter((p) => inRange(dayOf(p.at), period)),
    daily: input.daily.filter((d) => inRange(d.day, period)),
  };
}

export type StageRow = {
  key: "quizStarted" | "quizOffer" | "quizCta" | "registered" | "profileReady" | "claimed";
  count: number;
  /** Скільки коштував один такий результат, у groszach. */
  cost: number | null;
  /** Яка частка дійшла з попереднього етапу й від початку квізу (0..1). */
  fromPrev: number | null;
  fromStart: number | null;
};

/** Підсумок етапів за набором днів: скільки коштував кожен етап і яка конверсія між етапами. */
export function summarize(
  days: DayRow[],
  extraSpendGrosze = 0,
): { spendGrosze: number | null; stages: StageRow[] } {
  const sum = (f: (d: DayRow) => number) => days.reduce((s, d) => s + f(d), 0);
  const spendKnown = days.some((d) => d.spendGrosze !== null) || extraSpendGrosze > 0;
  const spendGrosze = spendKnown ? sum((d) => d.spendGrosze ?? 0) + extraSpendGrosze : null;
  const counts: [StageRow["key"], number][] = [
    ["quizStarted", sum((d) => d.quizStarted)],
    ["quizOffer", sum((d) => d.quizOffer)],
    ["quizCta", sum((d) => d.quizCta)],
    ["registered", sum((d) => d.registered)],
    ["profileReady", sum((d) => d.profileReady)],
    ["claimed", sum((d) => d.claimed)],
  ];
  const first = counts[0][1];
  return {
    spendGrosze,
    stages: counts.map(([key, count], i) => ({
      key,
      count,
      cost: per(spendGrosze, count),
      fromPrev: i === 0 ? null : counts[i - 1][1] > 0 ? count / counts[i - 1][1] : null,
      fromStart: i === 0 ? null : first > 0 ? count / first : null,
    })),
  };
}
