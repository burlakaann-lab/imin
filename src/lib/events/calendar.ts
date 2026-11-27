import { WARSAW_TZ } from "@/config/plans";

const pad = (n: number) => String(n).padStart(2, "0");

/** Календарний день у Варшаві як YYYY-MM-DD. */
export function warsawDate(ms: number): string {
  return new Intl.DateTimeFormat("en-CA", {
    timeZone: WARSAW_TZ,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).format(ms);
}

export type Month = { year: number; month: number }; // month 1–12

/** Розбирає «2026-12». Невалідне або дивне значення дає null. */
export function parseMonth(value: string | undefined): Month | null {
  const m = /^(\d{4})-(\d{2})$/.exec(value ?? "");
  if (!m) return null;
  const year = Number(m[1]);
  const month = Number(m[2]);
  return month >= 1 && month <= 12 && year >= 2000 && year <= 2100 ? { year, month } : null;
}

export const monthKey = ({ year, month }: Month) => `${year}-${pad(month)}`;

export function shiftMonth({ year, month }: Month, delta: number): Month {
  const index = year * 12 + (month - 1) + delta;
  return { year: Math.floor(index / 12), month: (index % 12) + 1 };
}

/** Сітка місяця: тижні з понеділка, у кожному 7 дат (дні сусідніх місяців теж потрібні, щоб заповнити рядки). */
export function monthGrid({ year, month }: Month): string[][] {
  const first = Date.UTC(year, month - 1, 1);
  const offset = (new Date(first).getUTCDay() + 6) % 7;
  const daysInMonth = new Date(Date.UTC(year, month, 0)).getUTCDate();
  const rows = Math.ceil((offset + daysInMonth) / 7);
  return Array.from({ length: rows }, (_, r) =>
    Array.from({ length: 7 }, (_, c) => {
      const d = new Date(first + (r * 7 + c - offset) * 86_400_000);
      return `${d.getUTCFullYear()}-${pad(d.getUTCMonth() + 1)}-${pad(d.getUTCDate())}`;
    }),
  );
}

export const monthOf = (date: string): string => date.slice(0, 7);
