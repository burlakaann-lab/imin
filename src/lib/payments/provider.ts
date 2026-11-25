import { mockAuthEnabled, supabaseConfigured } from "@/lib/auth/mode";

export type PayResult = { ok: true; id: string } | { ok: false; reason: "declined" };

/** Усе, що сервіс подій вміє просити в платіжної системи. Суми в groszach. */
export interface PaymentsProvider {
  /** Утримання (manual capture): гроші блокуються, але не списуються. */
  hold(userId: string, amountGrosze: number, ref: string): Promise<PayResult>;
  release(holdId: string): Promise<void>;
  capture(holdId: string): Promise<void>;
  /** Одразу списати (платний квиток). */
  charge(userId: string, amountGrosze: number, ref: string): Promise<PayResult>;
  refund(paymentId: string): Promise<void>;
  /**
   * Перевірка картки через банк без списання (авторизація на 0 з підтвердженням банку, 3-D Secure).
   * Крок 1: банк надсилає виклик (код чи вікно підтвердження). Крок 2: підтвердження.
   */
  startCardVerification(userId: string): Promise<PayResult>;
  confirmCardVerification(userId: string, id: string, bankCode: string): Promise<PayResult>;
}

/** Картка, яку людина додала. У мок-режимі карта з кінцівкою 0002 завжди відхиляється. */
export type CardOnFile = { brand: string; last4: string; verifiedAt?: string | null };

export async function getPayments(): Promise<PaymentsProvider> {
  // Stripe вмикаємо лише явно: без Stripe Elements він не може списати з картки, яку ввела людина.
  if (
    process.env.STRIPE_SECRET_KEY &&
    process.env.PAYMENTS_PROVIDER === "stripe" &&
    !process.env.PAYMENTS_MOCK
  ) {
    return (await import("./stripe-provider")).stripeProvider();
  }
  if (supabaseConfigured || mockAuthEnabled)
    return (await import("./mock-provider")).mockProvider();
  throw new Error("Платежі недоступні");
}
