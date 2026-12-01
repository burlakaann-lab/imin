import Stripe from "stripe";
import { PREMIUM_PERIODS, type PremiumPeriod } from "@/config/plans";
import type { PlansStore } from "./store";

/** Premium оплачується через Stripe Checkout, лише коли є ключ і явно ввімкнено PREMIUM_PAYMENTS=stripe. */
export const premiumViaStripe = () =>
  Boolean(process.env.STRIPE_SECRET_KEY) && process.env.PREMIUM_PAYMENTS === "stripe";

export const stripeClient = () => new Stripe(process.env.STRIPE_SECRET_KEY!);

const PERIOD_NAMES: Record<PremiumPeriod, string> = {
  month: "Month",
  quarter: "Quarter",
  year: "Year",
};

/** Інтервал Stripe для періоду: місяць, 3 місяці або рік. */
const interval = (period: PremiumPeriod) =>
  period === "year"
    ? ({ interval: "year", interval_count: 1 } as const)
    : ({ interval: "month", interval_count: PREMIUM_PERIODS[period].months } as const);

/**
 * Створює сторінку оплати підписки. Якщо в людини ще діє безкоштовний Premium (засновник),
 * перше списання відкладається до його кінця, щоб ці місяці не пропали.
 */
export async function createPremiumCheckout(args: {
  userId: string;
  email: string | null;
  period: PremiumPeriod;
  origin: string;
  premiumUntil: string | null;
  now?: Date;
}): Promise<string> {
  const now = args.now ?? new Date();
  const metadata = { userId: args.userId, period: args.period };
  const until = args.premiumUntil ? new Date(args.premiumUntil) : null;
  // Stripe вимагає, щоб кінець пробного періоду був щонайменше за 48 годин.
  const trialEnd =
    until && until.getTime() - now.getTime() > 49 * 3600_000
      ? Math.floor(until.getTime() / 1000)
      : undefined;
  const session = await stripeClient().checkout.sessions.create({
    mode: "subscription",
    client_reference_id: args.userId,
    customer_email: args.email ?? undefined,
    line_items: [
      {
        quantity: 1,
        price_data: {
          currency: "pln",
          unit_amount: PREMIUM_PERIODS[args.period].pricePln * 100,
          recurring: interval(args.period),
          product_data: { name: `Imin Premium · ${PERIOD_NAMES[args.period]}` },
        },
      },
    ],
    subscription_data: { metadata, ...(trialEnd ? { trial_end: trialEnd } : {}) },
    metadata,
    success_url: `${args.origin}/premium?checkout=success`,
    cancel_url: `${args.origin}/premium?checkout=cancelled`,
  });
  if (!session.url) throw new Error("Stripe не повернув адресу оплати");
  return session.url;
}

/** Скасування в Stripe: підписка триває до кінця оплаченого періоду й не продовжується. */
export async function cancelStripeSubscription(subscriptionId: string) {
  await stripeClient().subscriptions.update(subscriptionId, { cancel_at_period_end: true });
}

type SubscriptionLike = Pick<
  Stripe.Subscription,
  "id" | "status" | "metadata" | "cancel_at_period_end"
> & { items: { data: { current_period_end: number }[] } };

const ACCESS_STATUSES = new Set(["active", "trialing", "past_due"]);

/**
 * Приводить нашу базу у відповідність зі станом підписки в Stripe. Викликається з вебхука, тож
 * безпечна до повторів. Premium лише продовжується: коротшу за наявну дату не ставимо.
 */
export async function syncStripeSubscription(store: PlansStore, sub: SubscriptionLike) {
  const userId = sub.metadata?.userId;
  if (!userId) return { handled: false as const };
  const period: PremiumPeriod =
    sub.metadata.period && sub.metadata.period in PREMIUM_PERIODS
      ? (sub.metadata.period as PremiumPeriod)
      : "month";
  const endUnix = sub.items.data[0]?.current_period_end;
  if (!endUnix) return { handled: false as const };
  const end = new Date(endUnix * 1000).toISOString();

  if (!ACCESS_STATUSES.has(sub.status)) {
    // Скасована чи неоплачена підписка доступу не дає. Вже оплачений період лишається до своєї дати.
    await store.saveSubscription({
      userId,
      status: "expired",
      currentPeriodEnd: end,
      providerRef: sub.id,
      period,
    });
    return { handled: true as const, status: "expired" as const };
  }

  const account = await store.getAccount(userId);
  const keep = account.premiumUntil && account.premiumUntil > end ? account.premiumUntil : end;
  await store.setPremium(userId, keep);
  const status = sub.cancel_at_period_end ? ("cancelled" as const) : ("active" as const);
  await store.saveSubscription({
    userId,
    status,
    currentPeriodEnd: end,
    providerRef: sub.id,
    period,
  });
  return { handled: true as const, status };
}
