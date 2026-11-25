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
    // Перевірка картки: SetupIntent з обов'язковим 3-D Secure. Підтвердження робить Stripe.js у браузері
    // (потрібен Stripe Elements, його ще немає в інтерфейсі), а сервер лише перевіряє статус.
    async startCardVerification(userId) {
      try {
        const intent = await stripe.setupIntents.create({
          usage: "off_session",
          payment_method_options: { card: { request_three_d_secure: "any" } },
          metadata: { userId },
        });
        return { ok: true, id: intent.id };
      } catch {
        return { ok: false, reason: "declined" };
      }
    },
    async confirmCardVerification(userId, id) {
      try {
        const intent = await stripe.setupIntents.retrieve(id);
        return intent.status === "succeeded" && intent.metadata?.userId === userId
          ? { ok: true, id }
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
