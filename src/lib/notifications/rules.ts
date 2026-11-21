import { WARSAW_TZ } from "@/config/plans";
import type { NotificationPrefs, NotificationType } from "./types";

const HOUR = 3600_000;

export const isTypeEnabled = (prefs: NotificationPrefs, type: NotificationType) =>
  prefs.types[type] !== false;

const toMinutes = (hhmm: string) => {
  const [h, m] = hhmm.split(":").map(Number);
  return h * 60 + m;
};

export const isValidTime = (value: string) => /^([01]\d|2[0-3]):[0-5]\d$/.test(value);

/** Хвилини від півночі за Варшавою. */
export function warsawMinutes(at: Date): number {
  const parts = new Intl.DateTimeFormat("en-GB", {
    timeZone: WARSAW_TZ,
    hourCycle: "h23",
    hour: "2-digit",
    minute: "2-digit",
  }).formatToParts(at);
  const get = (t: string) => Number(parts.find((p) => p.type === t)!.value);
  return get("hour") * 60 + get("minute");
}

/** Тихі години, зокрема вікно через північ (22:00–08:00). Однакові початок і кінець означають, що тихих годин немає. */
export function inQuietHours(at: Date, prefs: NotificationPrefs): boolean {
  if (!prefs.quietEnabled) return false;
  const start = toMinutes(prefs.quietStart);
  const end = toMinutes(prefs.quietEnd);
  if (start === end) return false;
  const now = warsawMinutes(at);
  return start < end ? now >= start && now < end : now >= start || now < end;
}

/** Коли можна відправити push: одразу, а в тихі години після їх закінчення. */
export function deliverAfter(at: Date, prefs: NotificationPrefs): Date {
  if (!inQuietHours(at, prefs)) return at;
  const delta = (toMinutes(prefs.quietEnd) - warsawMinutes(at) + 1440) % 1440;
  const base = new Date(at.getTime());
  base.setUTCSeconds(0, 0);
  return new Date(base.getTime() + delta * 60_000);
}

export type ReminderKind = "event_reminder_24h" | "event_reminder_2h";

const REMINDER_HOURS: Record<ReminderKind, number> = {
  event_reminder_24h: 24,
  event_reminder_2h: 2,
};

/**
 * Чи пора надсилати нагадування. Воно настає за 24 чи 2 години до початку,
 * але не надсилається тому, хто записався вже після цього моменту, і не після початку події.
 */
export function reminderDue(
  kind: ReminderKind,
  startsAt: string,
  joinedAt: string,
  now: Date,
): boolean {
  const start = new Date(startsAt).getTime();
  const due = start - REMINDER_HOURS[kind] * HOUR;
  return now.getTime() >= due && now.getTime() < start && new Date(joinedAt).getTime() <= due;
}

/** Запит варто нагадати адресату, якщо до завершення лишилося не більше 2 годин. */
export function requestExpiringSoon(expiresAt: Date, now: Date): boolean {
  const left = expiresAt.getTime() - now.getTime();
  return left > 0 && left <= 2 * HOUR;
}
