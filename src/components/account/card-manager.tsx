"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { useTranslations } from "next-intl";
import { removeCardAction, saveTestCardAction } from "@/lib/events/actions";

/** Збережена картка: показати, видалити, замінити на нову. */
export function CardManager({
  card,
}: {
  card: { brand: string; last4: string; verified: boolean } | null;
}) {
  const t = useTranslations("settings.card");
  const router = useRouter();
  const [replacing, setReplacing] = useState(false);
  const [number, setNumber] = useState("");
  const [error, setError] = useState(false);
  const [pending, start] = useTransition();

  const save = () =>
    start(async () => {
      const saved = await saveTestCardAction(number);
      if (!saved.ok) return setError(true);
      setError(false);
      setNumber("");
      setReplacing(false);
      router.refresh();
    });
  const remove = () =>
    start(async () => {
      await removeCardAction();
      router.refresh();
    });

  const showForm = !card || replacing;
  const secondary = "border-border rounded-xl border px-4 py-2.5 text-sm font-semibold";
  return (
    <div className="flex flex-col gap-3">
      {card ? (
        <p
          className="flex flex-wrap items-center gap-2 text-sm font-medium"
          data-testid="saved-card"
        >
          <span className="uppercase">{card.brand}</span> •••• {card.last4}
          {card.verified && (
            <span className="bg-mint text-mint-ink rounded-full px-2.5 py-0.5 text-xs font-semibold">
              {t("verified")}
            </span>
          )}
        </p>
      ) : (
        <p className="text-muted text-sm">{t("none")}</p>
      )}
      {showForm && (
        <div className="flex flex-col gap-2">
          <input
            inputMode="numeric"
            autoComplete="cc-number"
            value={number}
            onChange={(e) => setNumber(e.target.value)}
            placeholder="4242 4242 4242 4242"
            aria-label={t("number")}
            className="border-border bg-bg rounded-xl border px-4 py-3 text-base"
          />
          <p className="text-muted text-xs">{t("hint")}</p>
          {error && (
            <p role="alert" className="bg-amber text-amber-ink rounded-xl px-4 py-3 text-sm">
              {t("invalid")}
            </p>
          )}
          <div className="flex gap-2">
            <button
              type="button"
              disabled={pending || !number.trim()}
              onClick={save}
              className="bg-primary text-primary-ink rounded-xl px-4 py-2.5 text-sm font-semibold disabled:opacity-50"
            >
              {card ? t("replaceSave") : t("add")}
            </button>
            {replacing && (
              <button type="button" onClick={() => setReplacing(false)} className={secondary}>
                {t("cancel")}
              </button>
            )}
          </div>
        </div>
      )}
      {card && !replacing && (
        <div className="flex flex-wrap gap-2">
          <button type="button" onClick={() => setReplacing(true)} className={secondary}>
            {t("replace")}
          </button>
          <button type="button" disabled={pending} onClick={remove} className={secondary}>
            {t("remove")}
          </button>
        </div>
      )}
    </div>
  );
}
