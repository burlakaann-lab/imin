import { z } from "zod";

export const emailSchema = z.string().trim().toLowerCase().pipe(z.email());
export const passwordSchema = z.string().min(8).max(72);

/** Телефон у форматі E.164: +, потім 8–15 цифр. Пробіли, дужки й дефіси прибираємо. */
export function normalizePhone(input: string): string | null {
  const cleaned = input.replace(/[\s()-]/g, "");
  return /^\+[1-9]\d{7,14}$/.test(cleaned) ? cleaned : null;
}

export const otpSchema = z
  .string()
  .trim()
  .regex(/^\d{6}$/);

/** Дозволяє редирект лише на внутрішні шляхи, щоб не було відкритого перенаправлення. */
export function safeNext(next: string | null | undefined, fallback = "/"): string {
  if (!next || !next.startsWith("/") || next.startsWith("//") || next.includes("\\")) {
    return fallback;
  }
  return next;
}
