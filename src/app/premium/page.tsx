import { getLocale, getTranslations } from "next-intl/server";
import { Check } from "lucide-react";
import { Wordmark } from "@/components/wordmark";
import { PremiumPanel } from "@/components/premium/premium-panel";
import { PLANS, FOUNDERS } from "@/config/plans";
import { getCurrentUser } from "@/lib/auth/session";
import { getEventsStore } from "@/lib/events/store";
import { formatWarsaw } from "@/lib/events/time";
import { cancelPremiumAction } from "@/lib/plans/actions";
import { premiumPurchaseEnabled } from "@/lib/plans/purchase";
import { premiumViaStripe } from "@/lib/plans/stripe-premium";
import { effectivePlan, founderSpotsLeft } from "@/lib/plans/rules";
import { getPlansStore } from "@/lib/plans/store";
import { ClaimOffer } from "@/components/premium/claim-offer";
import { offerState } from "@/lib/plans/offer";
import { getStore } from "@/lib/profile/store";
import { redirect } from "next/navigation";

export default async function PremiumPage(props: PageProps<"/premium">) {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/premium");
  const t = await getTranslations("premium");
  const justPaid = (await props.searchParams).checkout === "success";
  const locale = await getLocale();
  const plans = await getPlansStore();
  const [account, subscription, founders] = await Promise.all([
    plans.getAccount(user.id),
    plans.getSubscription(user.id),
    plans.registeredCount(),
  ]);
  const active = effectivePlan(account) === "premium";
  const until = account.premiumUntil ? formatWarsaw(account.premiumUntil, locale) : null;
  const left = founderSpotsLeft(founders);
  const offer = await offerState(plans, user.id, await (await getStore()).get(user.id));
  const hasCard = Boolean(await (await getEventsStore()).getCard(user.id));

  const perks: { key: string; title: string; values: Record<string, number> }[] = [
    { key: "events", title: t("perks.events"), values: {} },
    {
      key: "requests",
      title: t("perks.requests"),
      values: { count: PLANS.premium.activeOutgoingRequests },
    },
    {
      key: "matches",
      title: t("perks.matches"),
      values: { count: PLANS.premium.matchesPerDay },
    },
    { key: "filters", title: t("perks.filters"), values: {} },
  ];

  return (
    <div className="flex flex-col gap-5">
      {justPaid && !active && (
        <p role="status" className="bg-mint text-mint-ink rounded-xl px-4 py-3 text-sm font-medium">
          {t("processing")}
        </p>
      )}
      {offer.status === "available" && <ClaimOffer months={FOUNDERS.premiumMonths} />}
      {account.founderNo !== null && (
        <p
          className="bg-mint text-mint-ink rounded-xl px-4 py-3 text-sm font-medium"
          data-testid="founder-badge"
        >
          {t("founderBadge", { limit: FOUNDERS.limit, months: FOUNDERS.premiumMonths })}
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
        left > 0 &&
        offer.status !== "available" && (
          <p className="bg-mint text-mint-ink rounded-xl px-4 py-3 text-sm font-medium">
            {t("foundersLeft", { left, limit: FOUNDERS.limit })}
          </p>
        )
      )}

      <section className="bg-accent-soft border-border flex flex-col gap-5 rounded-3xl border p-6">
        <Wordmark />
        <header>
          <h1 className="font-display text-3xl font-extrabold">{t("title")}</h1>
          <p className="text-body mt-1">{t("tagline")}</p>
        </header>
        <ul className="flex flex-col gap-4">
          {perks.map((perk) => (
            <li key={perk.key} className="flex items-start gap-3">
              <span className="bg-primary text-primary-ink mt-0.5 flex size-6 shrink-0 items-center justify-center rounded-full">
                <Check className="size-4" aria-hidden />
              </span>
              <span>
                <span className="block font-semibold">{perk.title}</span>
                <span className="text-muted block text-sm">
                  {t(`perkSub.${perk.key}`, perk.values)}
                </span>
              </span>
            </li>
          ))}
        </ul>
        {subscription?.status !== "active" && (
          <PremiumPanel
            hasCard={hasCard}
            checkout={premiumViaStripe()}
            purchasable={premiumPurchaseEnabled()}
            hasPremium={active}
          />
        )}
        <p className="text-muted text-xs">{t("footer")}</p>
      </section>

      {premiumPurchaseEnabled() && (
        <p className="text-muted text-sm">
          {t("compare", {
            events: PLANS.free.freeEventJoins,
            requests: PLANS.free.activeOutgoingRequests,
            matches: PLANS.free.matchesPerDay,
          })}
        </p>
      )}

      {subscription?.status === "active" && (
        <form action={cancelPremiumAction} className="flex flex-col gap-1">
          <p className="text-sm">
            {t("renews", { date: formatWarsaw(subscription.currentPeriodEnd, locale) })}
          </p>
          <button className="border-border rounded-xl border px-4 py-2.5 text-sm font-semibold">
            {t("cancel")}
          </button>
        </form>
      )}
      {subscription?.status === "cancelled" && active && (
        <p className="text-muted text-sm">{t("cancelledNote")}</p>
      )}
      <p className="text-muted text-xs">{t("testMode")}</p>
    </div>
  );
}
