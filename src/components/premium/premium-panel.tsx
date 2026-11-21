"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { useTranslations } from "next-intl";
import { saveTestCardForPremiumAction, startPremiumAction } from "@/lib/plans/actions";

export function PremiumPanel({ hasCard, price }: { hasCard: boolean; price: number }) {
  const t = useTranslations("premium");
  const router = useRouter();
  const [needCard, setNeedCard] = useState(!hasCard);
  const [card, setCard] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();

  function subscribe() {
    setError(null);
    start(async () => {
      const result = await startPremiumAction();
      if (result.ok) return router.refresh();
      if (result.error === "cardRequired") setNeedCard(true);
      setError(result.error);
    });
  }

  function saveCardAndSubscribe() {
    setError(null);
    start(async () => {
      const saved = await saveTestCardForPremiumAction(card);
      if (!saved.ok) return setError("cardInvalid");
      setNeedCard(false);
      const result = await startPremiumAction();
      if (result.ok) router.refresh();
      else setError(result.error);
    });
  }

  return (
    <div className="flex flex-col gap-3">
      {needCard ? (
        <div className="bg-surface border-border flex flex-col gap-2 rounded-2xl border p-4">
          <h3 className="font-semibold">{t("cardTitle")}</h3>
          <p className="text-muted text-sm">{t("cardHint")}</p>
          <input
            inputMode="numeric"
            autoComplete="cc-number"
            value={card}
            onChange={(e) => setCard(e.target.value)}
            placeholder="4242 4242 4242 4242"
            aria-label={t("cardTitle")}
            className="border-border bg-bg rounded-xl border px-4 py-3 text-base"
          />
          <button
            type="button"
            disabled={pending || !card.trim()}
            onClick={saveCardAndSubscribe}
            className="bg-primary text-primary-ink rounded-xl px-5 py-3 text-base font-semibold disabled:opacity-50"
          >
            {t("cardSave", { price })}
          </button>
        </div>
      ) : (
        <button
          type="button"
          disabled={pending}
          onClick={subscribe}
          className="bg-primary text-primary-ink rounded-xl px-5 py-3 text-base font-semibold disabled:opacity-50"
        >
          {t("subscribe", { price })}
        </button>
      )}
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
