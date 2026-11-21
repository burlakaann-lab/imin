import { WARSAW_TZ } from "@/config/plans";

/** Зсув Варшави відносно UTC у хвилинах на конкретний момент (враховує літній час). */
function warsawOffsetMin(at: Date): number {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: WARSAW_TZ,
    hourCycle: "h23",
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
    hour: "2-digit",
    minute: "2-digit",
    second: "2-digit",
  }).formatToParts(at);
  const get = (t: string) => Number(parts.find((p) => p.type === t)!.value);
  const asUtc = Date.UTC(
    get("year"),
    get("month") - 1,
    get("day"),
    get("hour"),
    get("minute"),
    get("second"),
  );
  return Math.round((asUtc - at.getTime()) / 60_000);
}

/** Перетворює «2026-12-20T18:00» (час у Варшаві, як у полі datetime-local) на ISO у UTC. null, якщо формат хибний. */
export function warsawLocalToIso(local: string): string | null {
  const m = /^(\d{4})-(\d{2})-(\d{2})T(\d{2}):(\d{2})$/.exec(local);
  if (!m) return null;
  const [y, mo, d, h, mi] = m.slice(1).map(Number);
  const guess = Date.UTC(y, mo - 1, d, h, mi);
  // Два наближення, щоб правильно потрапити в добу переходу на літній чи зимовий час.
  let utc = guess - warsawOffsetMin(new Date(guess)) * 60_000;
  utc = guess - warsawOffsetMin(new Date(utc)) * 60_000;
  const date = new Date(utc);
  return Number.isNaN(date.getTime()) ? null : date.toISOString();
}

export function formatWarsaw(iso: string, locale: string): string {
  return new Intl.DateTimeFormat(locale, {
    timeZone: WARSAW_TZ,
    weekday: "short",
    day: "numeric",
    month: "short",
    hour: "2-digit",
    minute: "2-digit",
  }).format(new Date(iso));
}
