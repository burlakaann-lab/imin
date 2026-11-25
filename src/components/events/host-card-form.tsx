"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { useTranslations } from "next-intl";
import { verifyHostCardAction } from "@/lib/events/actions";

/** Підтвердження картки організатора перевіркою на 0 зл. */
export function HostCardForm({ alreadyVerified }: { alreadyVerified: boolean }) {
  const t = useTranslations("host.verify");
  const [card, setCard] = useState("");
  const [error, setError] = useState<"cardInvalid" | "cardDeclined" | null>(null);
  const [done, setDone] = useState(alreadyVerified);
  const [pending, start] = useTransition();

  if (done)
    return (
      <div className="flex flex-col gap-3">
        <p role="status" className="bg-mint text-mint-ink rounded-xl px-4 py-3 text-sm font-medium">
          {t("done")}
        </p>
        <Link
          href="/events/new"
          className="bg-primary text-primary-ink rounded-xl px-4 py-2.5 text-center text-sm font-semibold"
        >
          {t("create")}
        </Link>
      </div>
    );

  return (
    <form
      className="flex flex-col gap-3"
      onSubmit={(e) => {
        e.preventDefault();
        setError(null);
        start(async () => {
          const result = await verifyHostCardAction(card);
          if (result.ok) setDone(true);
          else setError(result.error);
        });
      }}
    >
      <label className="flex flex-col gap-1.5 text-sm font-semibold">
        {t("label")}
        <input
          inputMode="numeric"
          autoComplete="cc-number"
          value={card}
          onChange={(e) => setCard(e.target.value)}
          placeholder="4242 4242 4242 4242"
          className="border-border bg-surface rounded-xl border px-4 py-3 text-base font-normal"
        />
      </label>
      <p className="text-muted text-xs">{t("testHint")}</p>
      {error && (
        <p role="alert" className="bg-amber text-amber-ink rounded-xl px-4 py-3 text-sm">
          {t(error)}
        </p>
      )}
      <button
        disabled={pending || !card.trim()}
        className="bg-primary text-primary-ink rounded-xl px-5 py-3 text-base font-semibold disabled:opacity-50"
      >
        {t("submit")}
      </button>
    </form>
  );
}
