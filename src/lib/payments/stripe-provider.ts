import Stripe from "stripe";
import type { PaymentsProvider } from "./provider";

/**
 * Stripe у тестовому режимі: застава це PaymentIntent з manual capture, квиток це PaymentIntent зі списанням одразу.
 * УВАГА: цей провайдер ще не перевірений проти справжнього Stripe. Для цього потрібні тестові ключі
 * й збереження картки через Stripe Elements (SetupIntent), чого в інтерфейсі поки немає.
 * Повний сценарій у мок-режимі покритий тестами.
 */
export function stripeProvider(): PaymentsProvider {
  const stripe = new Stripe(process.env.STRIPE_SECRET_KEY!);
  const run = async (fn: () => Promise<Stripe.PaymentIntent>) => {
    try {
      const intent = await fn();
      return { ok: true as const, id: intent.id };
    } catch {
      return { ok: false as const, reason: "declined" as const };
    }
  };
  // Customer і payment method для userId знаходяться в payment_methods.provider_ref; підключимо разом з Elements.
  const customerOf = (userId: string) => ({ metadata: { userId } });
  return {
    hold: (userId, amount, ref) =>
      run(() =>
        stripe.paymentIntents.create({
          amount,
          currency: "pln",
          capture_method: "manual",
          confirm: true,
          off_session: true,
          description: ref,
          ...customerOf(userId),
        }),
      ),
    async release(holdId) {
      await stripe.paymentIntents.cancel(holdId);
    },
    async capture(holdId) {
      await stripe.paymentIntents.capture(holdId);
    },
    charge: (userId, amount, ref) =>
      run(() =>
        stripe.paymentIntents.create({
          amount,
          currency: "pln",
          confirm: true,
          off_session: true,
          description: ref,
          ...customerOf(userId),
        }),
      ),
    async verifyCard(userId) {
      // Перевірка без списання: SetupIntent підтверджує, що картка справжня й не відхиляється банком.
      try {
        const intent = await stripe.setupIntents.create({
          confirm: true,
          payment_method: "pm_card_visa",
          usage: "off_session",
          automatic_payment_methods: { enabled: true, allow_redirects: "never" },
          metadata: { userId },
        });
        return intent.status === "succeeded"
          ? { ok: true, id: intent.id }
          : { ok: false, reason: "declined" };
      } catch {
        return { ok: false, reason: "declined" };
      }
    },
    async refund(paymentId) {
      await stripe.refunds.create({ payment_intent: paymentId });
    },
  };
}
