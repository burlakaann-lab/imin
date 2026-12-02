import { ageOn, isAdult, isVisibleInMatching, requiredStepsDone } from "@/lib/profile/steps";
import type { ProfileData } from "@/lib/profile/types";

/** Найменший рівень мови, з яким двоє можуть порозумітися. */
const TALKABLE = new Set(["native", "fluent", "intermediate"]);

export type MatchReason =
  "activities" | "topics" | "availability" | "style" | "district" | "matters" | "goals" | "age";

export type MatchResult = { score: number; reasons: MatchReason[]; commonLanguages: string[] };

const SKILL_RANK = { beginner: 0, intermediate: 1, strong: 2 } as const;

function overlap<T>(a: readonly T[], b: readonly T[]): T[] {
  const set = new Set(b);
  return a.filter((x) => set.has(x));
}

/** Частка спільного від меншого з двох наборів. 0, якщо хоч один порожній. */
function shared(a: readonly unknown[], b: readonly unknown[]): number {
  const smaller = Math.min(a.length, b.length);
  return smaller === 0 ? 0 : overlap(a, b).length / smaller;
}

export function commonLanguages(a: ProfileData, b: ProfileData): string[] {
  const mine = new Set(a.languages.filter((l) => TALKABLE.has(l.level)).map((l) => l.code));
  return b.languages.filter((l) => TALKABLE.has(l.level) && mine.has(l.code)).map((l) => l.code);
}

/**
 * Жорсткі умови: без них людей не показуємо взагалі.
 * Обидва видимі в підборі, дорослі, є мова для розмови,
 * а якщо жінка обрала «лише жіночі групи», показуємо їй лише жінок.
 */
export function isEligible(
  viewer: ProfileData,
  candidate: ProfileData,
  options: { sharedCommunity?: boolean } = {},
): boolean {
  // Люди зі спільної спільноти вже в одному колі: для них не вимагаємо спільної мови й фото,
  // але дорослість, заповнену анкету й вибір «лише жіночі групи» перевіряємо так само.
  if (options.sharedCommunity) {
    if (!requiredStepsDone(viewer) || !requiredStepsDone(candidate)) return false;
  } else {
    if (!isVisibleInMatching(viewer) || !isVisibleInMatching(candidate)) return false;
    if (commonLanguages(viewer, candidate).length === 0) return false;
  }
  if (!isAdult(viewer.birthDate) || !isAdult(candidate.birthDate)) return false;
  if (viewer.womenOnlyGroups && viewer.gender === "woman" && candidate.gender !== "woman")
    return false;
  if (candidate.womenOnlyGroups && candidate.gender === "woman" && viewer.gender !== "woman")
    return false;
  return true;
}

function activityScore(a: ProfileData, b: ProfileData): number {
  const mine = new Map(a.activities.map((x) => [x.key, x.level]));
  const common = b.activities.filter((x) => mine.has(x.key));
  if (common.length === 0) return 0;
  // Однакова зацікавленість важить більше, а близький рівень у спорті додає трохи.
  const points = common.map((x) => {
    const level = mine.get(x.key);
    if (!level || !x.level) return 1;
    const gap = Math.abs(SKILL_RANK[level] - SKILL_RANK[x.level]);
    return gap === 0 ? 1 : gap === 1 ? 0.8 : 0.5;
  });
  const sum = points.reduce((s, p) => s + p, 0);
  return Math.min(1, sum / Math.min(3, Math.min(a.activities.length, b.activities.length)));
}

function availabilityScore(a: ProfileData, b: ProfileData): number {
  const key = (x: { day: string; slot: string }) => `${x.day}:${x.slot}`;
  return shared(a.availability.map(key), b.availability.map(key));
}

function styleScore(a: ProfileData, b: ProfileData): number {
  const pairs: [number | null, number | null][] = [
    [a.styleCalm, b.styleCalm],
    [a.styleSocial, b.styleSocial],
    [a.stylePlan, b.stylePlan],
  ];
  const known = pairs.filter((p): p is [number, number] => p[0] !== null && p[1] !== null);
  if (known.length === 0) return 0.5; // невідомий стиль не штрафуємо
  const distance = known.reduce((s, [x, y]) => s + Math.abs(x - y), 0) / (known.length * 100);
  return 1 - distance;
}

function alcoholScore(a: ProfileData, b: ProfileData): number {
  const mismatch = (x: ProfileData, y: ProfileData) =>
    x.alcohol === "none" && x.alcoholComfortable === false && y.alcohol === "drink";
  return mismatch(a, b) || mismatch(b, a) ? 0 : 1;
}

/** Вік: до 5 років різниці повна оцінка, далі лінійно до нуля на 15 роках (у опитуванні 9 із 13 хотіли ±5). */
export function ageScore(a: ProfileData, b: ProfileData): number {
  if (!a.birthDate || !b.birthDate) return 0.5; // невідомий вік не штрафуємо
  const gap = Math.abs(ageOn(a.birthDate) - ageOn(b.birthDate));
  return gap <= 5 ? 1 : Math.max(0, 1 - (gap - 5) / 10);
}

const WEIGHTS = {
  activities: 30,
  availability: 20,
  topics: 12,
  style: 10,
  goals: 10,
  matters: 6,
  district: 2,
  alcohol: 4,
  age: 6,
};

function districtsOf(p: ProfileData): string[] {
  if (p.districts?.length) return p.districts;
  return p.district ? [p.district] : [];
}

function sharesDistrict(a: ProfileData, b: ProfileData): boolean {
  const mine = districtsOf(a);
  return districtsOf(b).some((d) => mine.includes(d));
}

/** Оцінка пари 0–100 з причинами для пояснення «чому ви підходите». Викликати лише після isEligible. */
export function scoreMatch(viewer: ProfileData, candidate: ProfileData): MatchResult {
  const parts = {
    activities: activityScore(viewer, candidate),
    availability: availabilityScore(viewer, candidate),
    topics: shared(viewer.topics, candidate.topics),
    style: styleScore(viewer, candidate),
    goals: shared(viewer.lookingFor, candidate.lookingFor),
    matters: shared(viewer.matters, candidate.matters),
    district: sharesDistrict(viewer, candidate) ? 1 : 0,
    alcohol: alcoholScore(viewer, candidate),
    age: ageScore(viewer, candidate),
  };
  const total = (Object.keys(WEIGHTS) as (keyof typeof WEIGHTS)[]).reduce(
    (s, k) => s + WEIGHTS[k] * parts[k],
    0,
  );
  const reasons: MatchReason[] = [];
  if (parts.activities > 0) reasons.push("activities");
  if (parts.availability > 0) reasons.push("availability");
  if (parts.topics > 0) reasons.push("topics");
  if (parts.style >= 0.8) reasons.push("style");
  if (parts.district) reasons.push("district");
  if (parts.age >= 1 && viewer.birthDate && candidate.birthDate) reasons.push("age");
  if (parts.matters > 0) reasons.push("matters");
  if (parts.goals > 0) reasons.push("goals");
  return {
    score: Math.round(total),
    reasons,
    commonLanguages: commonLanguages(viewer, candidate),
  };
}

export type Candidate = { id: string; profile: ProfileData };
export type Ranked = Candidate & MatchResult;

/** Відсіює непридатних, сортує за оцінкою (за рівної оцінки стабільно за id) і повертає не більше limit. */
export function rankCandidates(
  viewer: ProfileData,
  candidates: Candidate[],
  options: { limit?: number; minScore?: number } = {},
): Ranked[] {
  const { limit = 20, minScore = 10 } = options;
  return candidates
    .filter((c) => isEligible(viewer, c.profile))
    .map((c) => ({ ...c, ...scoreMatch(viewer, c.profile) }))
    .filter((c) => c.score >= minScore)
    .sort((x, y) => y.score - x.score || x.id.localeCompare(y.id))
    .slice(0, limit);
}
