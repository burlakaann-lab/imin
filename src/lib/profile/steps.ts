import { MIN_AGE } from "@/config/taxonomy";
import type { ProfileData } from "./types";

export const STEP_COUNT = 13;

/** Кроки, без яких збіги не працюють: 1, 2, 3, 5, 6, 8. */
export const REQUIRED_STEPS: readonly number[] = [1, 2, 3, 5, 6, 8];

export function ageOn(birthDate: string, today: Date = new Date()): number {
  const [y, m, d] = birthDate.split("-").map(Number);
  let age = today.getFullYear() - y;
  if (today.getMonth() + 1 < m || (today.getMonth() + 1 === m && today.getDate() < d)) age -= 1;
  return age;
}

export function isAdult(birthDate: string | null, today: Date = new Date()): boolean {
  return !!birthDate && /^\d{4}-\d{2}-\d{2}$/.test(birthDate) && ageOn(birthDate, today) >= MIN_AGE;
}

/** Повнолітність: журі без дати народження виняток, їх додає лише адміністратор. */
export const adultOrJury = (p: Pick<ProfileData, "birthDate" | "isJury">) =>
  p.isJury || isAdult(p.birthDate);

/** Чи заповнений крок. Рахується з даних профілю, а не зберігається окремо. */
export function isStepComplete(step: number, p: ProfileData): boolean {
  switch (step) {
    case 1:
      return !!p.firstName?.trim() && adultOrJury(p);
    case 2:
      return !!p.district;
    case 3:
      return p.languages.length > 0;
    case 4:
      return !!p.timeInCity && !!p.reason;
    case 5:
      return p.lookingFor.length > 0;
    case 6:
      return p.activities.length > 0;
    case 7:
      return p.topics.length > 0;
    case 8:
      return p.availability.length > 0 && !!p.frequency;
    case 9:
      return p.groupSizes.length > 0 && !!p.format;
    case 10:
      return p.styleCalm !== null && p.styleSocial !== null && p.stylePlan !== null && !!p.alcohol;
    case 11:
      return p.matters.length > 0;
    case 12:
      return p.comfortConfirmed;
    case 13:
      return !!p.about?.trim();
    default:
      return false;
  }
}

export function completedSteps(p: ProfileData): number[] {
  return Array.from({ length: STEP_COUNT }, (_, i) => i + 1).filter((s) => isStepComplete(s, p));
}

/** Перший незаповнений обовʼязковий крок, а якщо їх немає, перший незаповнений узагалі. */
export function nextStep(p: ProfileData): number {
  const missingRequired = REQUIRED_STEPS.find((s) => !isStepComplete(s, p));
  if (missingRequired) return missingRequired;
  for (let s = 1; s <= STEP_COUNT; s++) if (!isStepComplete(s, p)) return s;
  return STEP_COUNT;
}

export function requiredStepsDone(p: ProfileData): boolean {
  return REQUIRED_STEPS.every((s) => isStepComplete(s, p));
}

/** Шкала сили профілю 0–100: обовʼязкові кроки по 12 балів, решта по 4. */
export function profileStrength(p: ProfileData): number {
  const total = completedSteps(p).reduce(
    (sum, s) => sum + (REQUIRED_STEPS.includes(s) ? 12 : 4),
    0,
  );
  return Math.min(100, total);
}

/** Користувач потрапляє в підбір, лише коли заповнені обовʼязкові кроки й є хоча б одне фото. */
export function isVisibleInMatching(p: ProfileData): boolean {
  return requiredStepsDone(p) && p.photos.length > 0;
}
