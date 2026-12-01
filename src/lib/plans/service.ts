import { FOUNDERS, PREMIUM_PERIODS, type PremiumPeriod } from "@/config/plans";
import type { CardOnFile, PaymentsProvider } from "@/lib/payments/provider";
import { addMonths, effectivePlan } from "./rules";
import type { PlansStore } from "./store";
import type { PlanName } from "./types";

type Deps = {
  store: PlansStore;
  payments: PaymentsProvider;
  getCard: (userId: string) => Promise<CardOnFile | null>;
  now?: () => Date;
};
const nowOf = (d: Deps) => (d.now ? d.now() : new Date());
const priceGrosze = (period: PremiumPeriod) => PREMIUM_PERIODS[period].pricePln * 100;

export async function planOf(d: Pick<Deps, "store" | "now">, userId: string): Promise<PlanName> {
  return effectivePlan(await d.store.getAccount(userId), d.now ? d.now() : new Date());
}

/**
 * Перші 200 зареєстрованих людей (не демо) отримують Premium на 3 місяці. Місця рахуються за порядком
 * реєстрації, тож ті, хто вже зареєструвався, теж займають їх. Повторний виклик безпечний.
 */
export async function claimFounder(d: Pick<Deps, "store" | "now">, userId: string) {
  const rank = await d.store.registrationRank(userId);
  if (rank > FOUNDERS.limit) return null;
  // Ліміт тут умовно знімаємо: його вже стереже номер реєстрації, а тестові акаунти не повинні забирати місця.
  return d.store.claimFounder(
    userId,
    NO_STORE_LIMIT,
    FOUNDERS.premiumMonths,
    d.now ? d.now() : new Date(),
  );
}

const NO_STORE_LIMIT = 1_000_000;

export type StartResult =
  { ok: true; until: string } | { ok: false; error: "cardRequired" | "cardDeclined" | "already" };

/** Підписка Premium: списуємо ціну обраного періоду й продовжуємо доступ від найпізнішої з дат (зараз чи кінець чинного періоду). */
export async function startPremium(
  d: Deps,
  userId: string,
  period: PremiumPeriod = "month",
): Promise<StartResult> {
  const now = nowOf(d);
  const existing = await d.store.getSubscription(userId);
  if (existing?.status === "active") return { ok: false, error: "already" };
  if (!(await d.getCard(userId))) return { ok: false, error: "cardRequired" };

  const paid = await d.payments.charge(userId, priceGrosze(period), `premium:${userId}`);
  if (!paid.ok) return { ok: false, error: "cardDeclined" };

  const account = await d.store.getAccount(userId);
  const current =
    account.premiumUntil && new Date(account.premiumUntil) > now
      ? new Date(account.premiumUntil)
      : now;
  const until = addMonths(current, PREMIUM_PERIODS[period].months).toISOString();
  await d.store.setPremium(userId, until);
  await d.store.saveSubscription({
    userId,
    status: "active",
    currentPeriodEnd: until,
    providerRef: paid.id,
    period,
  });
  return { ok: true, until };
}

/** Скасування вимикає продовження. Premium лишається до кінця оплаченого періоду. */
export async function cancelPremium(d: Pick<Deps, "store">, userId: string) {
  const sub = await d.store.getSubscription(userId);
  if (!sub || sub.status !== "active") return { ok: false as const };
  await d.store.saveSubscription({ ...sub, status: "cancelled" });
  return { ok: true as const };
}

/** Планувальник: продовжує активні підписки, у яких закінчився період. Невдале списання завершує підписку. */
export async function renewDue(d: Deps) {
  const now = nowOf(d);
  let renewed = 0;
  let expired = 0;
  for (const sub of await d.store.listSubscriptions()) {
    if (sub.status !== "active" || new Date(sub.currentPeriodEnd) > now) continue;
    // Підписками зі Stripe керує сам Stripe, а вебхук оновлює дати.
    if (sub.providerRef?.startsWith("sub_")) continue;
    const period = sub.period ?? "month";
    const paid = await d.payments.charge(sub.userId, priceGrosze(period), `premium:${sub.userId}`);
    if (!paid.ok) {
      await d.store.saveSubscription({ ...sub, status: "expired" });
      expired += 1;
      continue;
    }
    const until = addMonths(
      new Date(sub.currentPeriodEnd),
      PREMIUM_PERIODS[period].months,
    ).toISOString();
    await d.store.setPremium(sub.userId, until);
    await d.store.saveSubscription({ ...sub, currentPeriodEnd: until, providerRef: paid.id });
    renewed += 1;
  }
  return { renewed, expired };
}
