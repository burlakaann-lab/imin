import { FOUNDERS } from "@/config/plans";
import type { PlanAccount, PlanName } from "./types";

/** Додає місяці в UTC. 31 січня + 1 місяць це 28 (чи 29) лютого, а не 3 березня. */
export function addMonths(date: Date, months: number): Date {
  const result = new Date(date.getTime());
  const day = result.getUTCDate();
  result.setUTCDate(1);
  result.setUTCMonth(result.getUTCMonth() + months);
  const lastDay = new Date(
    Date.UTC(result.getUTCFullYear(), result.getUTCMonth() + 1, 0),
  ).getUTCDate();
  result.setUTCDate(Math.min(day, lastDay));
  return result;
}

/** Який план діє зараз. Premium без дати завершення безстроковий. */
export function effectivePlan(account: PlanAccount, now: Date = new Date()): PlanName {
  if (account.plan !== "premium") return "free";
  if (account.premiumUntil === null) return "premium";
  return new Date(account.premiumUntil).getTime() > now.getTime() ? "premium" : "free";
}

export const founderSpotsLeft = (founderCount: number) =>
  Math.max(0, FOUNDERS.limit - founderCount);
