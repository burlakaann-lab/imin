"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { useTranslations } from "next-intl";
import { claimOfferAction } from "@/lib/plans/actions";

/** Кнопка «Забрати 3 місяці Premium». Після натискання сторінка показує дату, до якої діє Premium. */
export function ClaimOffer({ months }: { months: number }) {
  const t = useTranslations("premium.claim");
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [pending, start] = useTransition();
  return (
    <section
      data-testid="claim-offer"
      className="bg-mint text-mint-ink flex flex-col gap-3 rounded-2xl p-5"
    >
      <h2 className="font-display text-xl font-extrabold">{t("title", { months })}</h2>
      <p className="text-sm">{t("text")}</p>
      <button
        type="button"
        disabled={pending}
        onClick={() =>
          start(async () => {
            const result = await claimOfferAction();
            if (result.ok) router.refresh();
            else setError(result.error);
          })
        }
        className="bg-ink text-bg w-fit rounded-xl px-5 py-3 text-base font-semibold disabled:opacity-50"
      >
        {t("button", { months })}
      </button>
      {error && (
        <p role="alert" className="text-sm font-semibold">
          {t(`errors.${error}`)}
        </p>
      )}
    </section>
  );
}
