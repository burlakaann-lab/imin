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
  /** Перевірка картки без списання (авторизація на 0, у Stripe це SetupIntent). */
  verifyCard(userId: string): Promise<PayResult>;
}

/** Картка, яку людина додала. У мок-режимі карта з кінцівкою 0002 завжди відхиляється. */
export type CardOnFile = { brand: string; last4: string; verifiedAt?: string | null };

export async function getPayments(): Promise<PaymentsProvider> {
  if (process.env.STRIPE_SECRET_KEY && !process.env.PAYMENTS_MOCK) {
    return (await import("./stripe-provider")).stripeProvider();
  }
  if (supabaseConfigured || mockAuthEnabled)
    return (await import("./mock-provider")).mockProvider();
  throw new Error("Платежі недоступні");
}
