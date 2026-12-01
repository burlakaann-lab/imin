"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { useTranslations } from "next-intl";
import { Check } from "lucide-react";
import {
  PREMIUM_PERIODS,
  PREMIUM_PERIOD_KEYS,
  periodSavingPercent,
  type PremiumPeriod,
} from "@/config/plans";
import {
  saveTestCardForPremiumAction,
  startPremiumAction,
  startPremiumCheckoutAction,
} from "@/lib/plans/actions";

/** Вибір тарифу (місяць, квартал, рік) і оплата. Стоїть на темному тлі пейволу. */
export function PremiumPanel({
  hasCard,
  checkout,
  purchasable,
  hasPremium,
}: {
  hasCard: boolean;
  checkout: boolean;
  purchasable: boolean;
  hasPremium: boolean;
}) {
  const t = useTranslations("premium");
  const router = useRouter();
  const [period, setPeriod] = useState<PremiumPeriod>("quarter");
  const [needCard, setNeedCard] = useState(!hasCard);
  const [card, setCard] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const price = PREMIUM_PERIODS[period].pricePln;

  function goToCheckout() {
    setError(null);
    startTransition(async () => {
      const result = await startPremiumCheckoutAction(period);
      if (result.ok) window.location.href = result.url;
      else setError(result.error);
    });
  }

  function subscribe() {
    setError(null);
    startTransition(async () => {
      const result = await startPremiumAction(period);
      if (result.ok) return router.refresh();
      if (result.error === "cardRequired") setNeedCard(true);
      setError(result.error);
    });
  }

  function saveCardAndSubscribe() {
    setError(null);
    startTransition(async () => {
      const saved = await saveTestCardForPremiumAction(card);
      if (!saved.ok) return setError("cardInvalid");
      setNeedCard(false);
      const result = await startPremiumAction(period);
      if (result.ok) router.refresh();
      else setError(result.error);
    });
  }

  return (
    <div className="flex flex-col gap-4">
      {!purchasable && hasPremium && (
        <p role="status" className="bg-mint text-mint-ink rounded-xl px-4 py-3 text-sm font-medium">
          {t("alreadyHave")}
        </p>
      )}
      <h2 className="font-display text-lg font-bold">{t("plansTitle")}</h2>
      <div role="radiogroup" aria-label={t("plansTitle")} className="flex flex-col gap-3">
        {PREMIUM_PERIOD_KEYS.map((key) => {
          const { months, pricePln } = PREMIUM_PERIODS[key];
          const selected = key === period;
          const saving = periodSavingPercent(key);
          const badge =
            key === "quarter" ? t("plans.popular") : key === "year" ? t("plans.best") : null;
          return (
            <label
              key={key}
              className={`relative flex cursor-pointer items-center gap-3 rounded-2xl border-2 px-4 py-4 transition ${
                selected
                  ? "border-primary bg-white/10"
                  : "border-white/15 bg-white/5 hover:bg-white/10"
              }`}
            >
              {badge && (
                <span className="bg-primary text-primary-ink absolute -top-2.5 left-4 rounded-full px-2.5 py-0.5 text-[11px] leading-none font-bold">
                  {badge}
                </span>
              )}
              <input
                type="radio"
                name="premium-plan"
                value={key}
                checked={selected}
                onChange={() => setPeriod(key)}
                className="sr-only"
              />
              <span
                aria-hidden
                className={`flex size-6 shrink-0 items-center justify-center rounded-full border-2 ${
                  selected ? "border-primary bg-primary text-primary-ink" : "border-white/40"
                }`}
              >
                {selected && <Check className="size-4" strokeWidth={3} />}
              </span>
              <span className="flex min-w-0 flex-1 flex-col">
                <span className="text-base font-bold">{t(`plans.${key}.name`)}</span>
                <span className="text-sm text-white/60">
                  {t("plans.perMonth", { price: Math.round(pricePln / months) })}
                </span>
              </span>
              <span className="flex flex-col items-end">
                <span className="text-xl font-extrabold">
                  {t("plans.total", { price: pricePln })}
                </span>
                {saving > 0 && (
                  <span className="bg-mint text-mint-ink rounded-full px-2 py-0.5 text-xs font-bold">
                    {t("plans.save", { percent: saving })}
                  </span>
                )}
              </span>
            </label>
          );
        })}
      </div>

      {!purchasable && hasPremium ? null : !purchasable ? (
        <>
          <button
            type="button"
            disabled
            className="bg-primary text-primary-ink rounded-xl px-5 py-3.5 text-base font-bold opacity-50"
          >
            {t("soonButton")}
          </button>
          <p className="text-center text-sm text-white/70">{t("soon")}</p>
        </>
      ) : checkout ? (
        <button
          type="button"
          disabled={pending}
          onClick={goToCheckout}
          className="bg-primary text-primary-ink rounded-xl px-5 py-3.5 text-base font-bold disabled:opacity-50"
        >
          {t("checkout", { price })}
        </button>
      ) : needCard ? (
        <div className="flex flex-col gap-2 rounded-2xl border border-white/15 bg-white/5 p-4">
          <h3 className="font-semibold">{t("cardTitle")}</h3>
          <p className="text-sm text-white/60">{t("cardHint")}</p>
          <input
            inputMode="numeric"
            autoComplete="cc-number"
            value={card}
            onChange={(e) => setCard(e.target.value)}
            placeholder="4242 4242 4242 4242"
            aria-label={t("cardTitle")}
            className="rounded-xl border border-white/20 bg-white/10 px-4 py-3 text-base text-white placeholder:text-white/40"
          />
          <button
            type="button"
            disabled={pending || !card.trim()}
            onClick={saveCardAndSubscribe}
            className="bg-primary text-primary-ink rounded-xl px-5 py-3.5 text-base font-bold disabled:opacity-50"
          >
            {t("cardSave", { price })}
          </button>
        </div>
      ) : (
        <button
          type="button"
          disabled={pending}
          onClick={subscribe}
          className="bg-primary text-primary-ink rounded-xl px-5 py-3.5 text-base font-bold disabled:opacity-50"
        >
          {t("subscribe", { price })}
        </button>
      )}
      <p className={`text-center text-xs text-white/50 ${purchasable ? "" : "hidden"}`}>
        {t("renewNote", { period: t(`plans.${period}.renew`) })}
        {checkout && ` ${t("checkoutNote")}`}
      </p>
      {error && error !== "cardRequired" && (
        <p role="alert" className="bg-amber text-amber-ink rounded-xl px-4 py-3 text-sm">
          {error === "cardInvalid" ? t("cardInvalid") : t(`errors.${error}`)}{" "}
          {error === "notVerified" && (
            <Link href="/verification" className="font-semibold underline">
              {t("verifyCta")}
            </Link>
          )}
        </p>
      )}
    </div>
  );
}
