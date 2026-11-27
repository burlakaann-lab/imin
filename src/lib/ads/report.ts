import { NO_CAMPAIGN, QUIZ_STEPS } from "./steps";

export type QuizEvent = {
  session: string;
  step: string;
  source: string | null;
  campaign: string | null;
  adset?: string | null;
  ad?: string | null;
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
    if (e.step === "intro") row(campaign).quizStarted += 1;
    if (e.step === "offer") row(campaign).quizOffer += 1;
    if (e.step === "cta") row(campaign).quizCta += 1;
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
export function funnel(events: QuizEvent[], campaign: string | null, level: Level = "campaign") {
  const sessions = sessionKeys(events, level);
  const reached = new Map<string, Set<string>>();
  for (const e of events) {
    const c = sessions.get(e.session);
    if (!c || (campaign && c !== campaign)) continue;
    if (!reached.has(e.step)) reached.set(e.step, new Set());
    reached.get(e.step)!.add(e.session);
  }
  const first = reached.get("intro")?.size ?? 0;
  return QUIZ_STEPS.map((step) => {
    const count = reached.get(step)?.size ?? 0;
    return { step, count, share: first > 0 ? count / first : 0 };
  });
}
