import {
  DEPOSIT_HOLD_DAYS_BEFORE,
  FREE_CANCEL_HOURS,
  HOST_CHECKIN_GRACE_HOURS,
} from "@/config/plans";
import type { DepositState } from "./types";

const HOUR = 3600_000;
const DAY = 24 * HOUR;

export const startMs = (startsAt: string) => new Date(startsAt).getTime();
export const endsAtMs = (startsAt: string, durationMin: number) =>
  startMs(startsAt) + durationMin * 60_000;

/** Коли планувальник має поставити утримання: за 6 днів до початку. */
export function holdDueAt(startsAt: string): Date {
  return new Date(startMs(startsAt) - DEPOSIT_HOLD_DAYS_BEFORE * DAY);
}

/** Якщо до початку 6 днів або менше, утримання ставимо одразу. Інакше лише зберігаємо картку. */
export function holdImmediately(startsAt: string, now: Date = new Date()): boolean {
  return now.getTime() >= holdDueAt(startsAt).getTime();
}

/** Після цього моменту непозначені заставі звільняються автоматично. */
export function autoReleaseAt(startsAt: string, durationMin: number): Date {
  return new Date(endsAtMs(startsAt, durationMin) + HOST_CHECKIN_GRACE_HOURS * HOUR);
}

/** Скасування учасником за 24 години й більше безкоштовне. */
export function isEarlyCancel(startsAt: string, now: Date = new Date()): boolean {
  return startMs(startsAt) - now.getTime() >= FREE_CANCEL_HOURS * HOUR;
}

export type DepositAction =
  | "hold_placed" // утримання створено (одразу або планувальником)
  | "hold_failed" // картка відхилила утримання
  | "cancel_early" // учасник скасував за 24 год і раніше
  | "cancel_late" // учасник скасував пізніше: це неявка
  | "host_cancelled" // організатор скасував подію
  | "present"
  | "absent"
  | "auto_release"; // організатор не позначив нічого за 48 годин

const TABLE: Partial<Record<DepositState, Partial<Record<DepositAction, DepositState>>>> = {
  card_saved: {
    hold_placed: "held",
    hold_failed: "failed",
    cancel_early: "released",
    cancel_late: "captured",
    host_cancelled: "released",
    present: "released",
    absent: "captured",
    auto_release: "released",
  },
  held: {
    cancel_early: "released",
    cancel_late: "captured",
    host_cancelled: "released",
    present: "released",
    absent: "captured",
    auto_release: "released",
  },
};

/** Наступний стан застави або null, якщо перехід недопустимий (стан уже кінцевий). */
export function nextDepositState(state: DepositState, action: DepositAction): DepositState | null {
  return TABLE[state]?.[action] ?? null;
}

export const isFinalDeposit = (s: DepositState) =>
  s === "released" || s === "captured" || s === "failed";
