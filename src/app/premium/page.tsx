import { getLocale, getTranslations } from "next-intl/server";
import { Check } from "lucide-react";
import { PremiumPanel } from "@/components/premium/premium-panel";
import { PLANS, FOUNDERS } from "@/config/plans";
import { getCurrentUser } from "@/lib/auth/session";
import { getEventsStore } from "@/lib/events/store";
import { formatWarsaw } from "@/lib/events/time";
import { cancelPremiumAction } from "@/lib/plans/actions";
import { effectivePlan, founderSpotsLeft } from "@/lib/plans/rules";
import { getPlansStore } from "@/lib/plans/store";
import { redirect } from "next/navigation";

export default async function PremiumPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/premium");
  const t = await getTranslations("premium");
  const locale = await getLocale();
  const plans = await getPlansStore();
  const [account, subscription, founders] = await Promise.all([
    plans.getAccount(user.id),
    plans.getSubscription(user.id),
    plans.founderCount(),
  ]);
  const active = effectivePlan(account) === "premium";
  const until = account.premiumUntil ? formatWarsaw(account.premiumUntil, locale) : null;
  const left = founderSpotsLeft(founders);
  const hasCard = Boolean(await (await getEventsStore()).getCard(user.id));

  const perks = [
    t("perks.events"),
    t("perks.requests", { count: PLANS.premium.activeOutgoingRequests }),
    t("perks.matches", { count: PLANS.premium.matchesPerDay }),
    t("perks.filters"),
  ];

  return (
    <div className="flex flex-col gap-5">
      <header>
        <h1 className="font-display text-3xl font-extrabold">{t("title")}</h1>
        <p className="text-muted">{t("subtitle")}</p>
      </header>

      {account.founderNo !== null && (
        <p
          className="bg-mint text-mint-ink rounded-xl px-4 py-3 text-sm font-medium"
          data-testid="founder-badge"
        >
          {t("founderBadge", { no: account.founderNo, months: FOUNDERS.premiumMonths })}
        </p>
      )}
      {active ? (
        <p
          className="bg-surface border-border rounded-xl border px-4 py-3 font-semibold"
          data-testid="premium-active"
        >
          {until ? t("activeUntil", { date: until }) : t("activeForever")}
        </p>
      ) : (
        left > 0 && (
          <p className="bg-mint text-mint-ink rounded-xl px-4 py-3 text-sm font-medium">
            {t("foundersLeft", { left, limit: FOUNDERS.limit })}
          </p>
        )
      )}

      <ul className="flex flex-col gap-2">
        {perks.map((perk) => (
          <li key={perk} className="flex items-start gap-2.5">
            <Check className="text-primary mt-0.5 size-5 shrink-0" aria-hidden />
            {perk}
          </li>
        ))}
      </ul>

      <p className="text-muted text-sm">
        {t("compare", {
          events: PLANS.free.eventJoinsPerMonth,
          requests: PLANS.free.activeOutgoingRequests,
          matches: PLANS.free.matchesPerDay,
        })}
      </p>

      {subscription?.status === "active" ? (
        <form action={cancelPremiumAction} className="flex flex-col gap-1">
          <p className="text-sm">
            {t("renews", { date: formatWarsaw(subscription.currentPeriodEnd, locale) })}
          </p>
          <button className="border-border rounded-xl border px-4 py-2.5 text-sm font-semibold">
            {t("cancel")}
          </button>
        </form>
      ) : (
        <PremiumPanel hasCard={hasCard} price={PLANS.premium.pricePerMonthPln} />
      )}
      {subscription?.status === "cancelled" && active && (
        <p className="text-muted text-sm">{t("cancelledNote")}</p>
      )}
      <p className="text-muted text-xs">{t("testMode")}</p>
    </div>
  );
}
