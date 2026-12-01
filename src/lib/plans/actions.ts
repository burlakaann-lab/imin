"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { getCurrentUser } from "@/lib/auth/session";
import { requireActive } from "@/lib/safety/guard";
import { notify } from "@/lib/notifications";
import { getEventsStore } from "@/lib/events/store";
import { isVerified } from "@/lib/social/verified";
import { getStore } from "@/lib/profile/store";
import { requiredStepsDone } from "@/lib/profile/steps";
import { FOUNDERS, PREMIUM_PERIODS, type PremiumPeriod } from "@/config/plans";
import { siteUrl } from "@/lib/site-url";
import { premiumPurchaseEnabled } from "./purchase";
import { effectivePlan } from "./rules";
import { claimFounderFor, planDeps } from "./index";
import {
  cancelStripeSubscription,
  createPremiumCheckout,
  premiumViaStripe,
} from "./stripe-premium";
import { getPlansStore } from "./store";
import { cancelPremium, startPremium, type StartResult } from "./service";

async function me() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  await requireActive(user);
  return user;
}

/** Поки покупка закрита: тим, у кого Premium уже є (акція), кажемо про це, іншим що платна версія скоро. */
async function purchaseClosedError(
  userId: string,
): Promise<"alreadyPremium" | "unavailable" | null> {
  if (premiumPurchaseEnabled()) return null;
  const account = await (await getPlansStore()).getAccount(userId);
  return effectivePlan(account) === "premium" ? "alreadyPremium" : "unavailable";
}

export async function startPremiumAction(
  period: PremiumPeriod = "month",
): Promise<StartResult | { ok: false; error: "notVerified" | "unavailable" | "alreadyPremium" }> {
  const user = await me();
  const closed = await purchaseClosedError(user.id);
  if (closed) return { ok: false, error: closed };
  if (!isVerified(user)) return { ok: false, error: "notVerified" };
  // Дія викликається з браузера, тож період перевіряємо тут.
  const safePeriod: PremiumPeriod = period in PREMIUM_PERIODS ? period : "month";
  const result = await startPremium(await planDeps(), user.id, safePeriod);
  if (result.ok)
    await notify({
      userId: user.id,
      type: "premium",
      url: "/premium",
      dedupeKey: `premium:${result.until}`,
    });
  revalidatePath("/", "layout");
  return result;
}

/** Оплата Premium на сторінці Stripe Checkout. Повертає адресу, куди треба перейти. */
export async function startPremiumCheckoutAction(
  period: PremiumPeriod = "month",
): Promise<
  | { ok: true; url: string }
  | { ok: false; error: "notVerified" | "failed" | "already" | "unavailable" | "alreadyPremium" }
> {
  const user = await me();
  const closed = await purchaseClosedError(user.id);
  if (closed) return { ok: false, error: closed };
  if (!isVerified(user)) return { ok: false, error: "notVerified" };
  if (!premiumViaStripe()) return { ok: false, error: "failed" };
  const safePeriod: PremiumPeriod = period in PREMIUM_PERIODS ? period : "month";
  const plans = await getPlansStore();
  const existing = await plans.getSubscription(user.id);
  if (existing?.status === "active") return { ok: false, error: "already" };
  try {
    const url = await createPremiumCheckout({
      userId: user.id,
      email: user.email,
      period: safePeriod,
      origin: await siteUrl(),
      premiumUntil: (await plans.getAccount(user.id)).premiumUntil,
    });
    return { ok: true, url };
  } catch {
    return { ok: false, error: "failed" };
  }
}

export async function cancelPremiumAction() {
  const user = await me();
  const plans = await getPlansStore();
  const sub = await plans.getSubscription(user.id);
  // Підписка зі Stripe скасовується там: вебхук підтвердить, а ми одразу показуємо статус.
  if (sub?.status === "active" && sub.providerRef?.startsWith("sub_")) {
    await cancelStripeSubscription(sub.providerRef);
    await plans.saveSubscription({ ...sub, status: "cancelled" });
  } else {
    await cancelPremium(await planDeps(), user.id);
  }
  revalidatePath("/premium");
}

/** Тестова картка для Premium. Справжнє збереження через Stripe Elements підключимо окремо. */
export async function saveTestCardForPremiumAction(number: string): Promise<{ ok: boolean }> {
  const user = await me();
  const digits = number.replace(/\s+/g, "");
  if (!/^\d{16}$/.test(digits)) return { ok: false };
  await (
    await getEventsStore()
  ).saveCard(user.id, { brand: digits.startsWith("4") ? "visa" : "card", last4: digits.slice(-4) });
  return { ok: true };
}

/** Кнопка «Забрати 3 місяці Premium»: працює лише коли обов'язкові кроки анкети пройдені й місця є. */
export async function claimOfferAction(): Promise<
  { ok: true } | { ok: false; error: "incomplete" | "soldOut" }
> {
  const user = await me();
  if (!requiredStepsDone(await (await getStore()).get(user.id)))
    return { ok: false, error: "incomplete" };
  const no = await claimFounderFor(user.id);
  if (no === null) return { ok: false, error: "soldOut" };
  await notify({
    userId: user.id,
    type: "founder",
    params: { no, months: FOUNDERS.premiumMonths },
    url: "/premium",
    dedupeKey: "founder",
  });
  revalidatePath("/", "layout");
  return { ok: true };
}
