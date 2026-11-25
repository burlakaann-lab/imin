"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { useTranslations } from "next-intl";
import {
  confirmHostCardVerificationAction,
  startHostCardVerificationAction,
  type HostCardStart,
} from "@/lib/events/actions";

type Started = Extract<HostCardStart, { ok: true }>;

/** Підтвердження картки організатора через банк: запит на 0 зл і код підтвердження. */
export function HostCardForm({ alreadyVerified }: { alreadyVerified: boolean }) {
  const t = useTranslations("host.verify");
  const [card, setCard] = useState("");
  const [code, setCode] = useState("");
  const [started, setStarted] = useState<Started | null>(null);
  const [error, setError] = useState<"cardInvalid" | "cardDeclined" | "bankDeclined" | null>(null);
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

  const alert = error && (
    <p role="alert" className="bg-amber text-amber-ink rounded-xl px-4 py-3 text-sm">
      {t(error)}
    </p>
  );

  if (started)
    return (
      <form
        className="flex flex-col gap-3"
        onSubmit={(e) => {
          e.preventDefault();
          setError(null);
          start(async () => {
            const result = await confirmHostCardVerificationAction(started.verificationId, code, {
              brand: started.brand,
              last4: started.last4,
            });
            if (result.ok) setDone(true);
            else setError(result.error);
          });
        }}
      >
        <p className="bg-surface border-border rounded-xl border px-4 py-3 text-sm">
          {t("bankSent", { last4: started.last4 })}
        </p>
        <label className="flex flex-col gap-1.5 text-sm font-semibold">
          {t("bankCode")}
          <input
            inputMode="numeric"
            autoComplete="one-time-code"
            maxLength={6}
            value={code}
            onChange={(e) => setCode(e.target.value)}
            placeholder="123456"
            className="border-border bg-surface rounded-xl border px-4 py-3 text-base font-normal tracking-widest"
          />
        </label>
        <p className="text-muted text-xs">{t("bankTestHint")}</p>
        {alert}
        <button
          disabled={pending || code.trim().length < 4}
          className="bg-primary text-primary-ink rounded-xl px-5 py-3 text-base font-semibold disabled:opacity-50"
        >
          {t("confirm")}
        </button>
      </form>
    );

  return (
    <form
      className="flex flex-col gap-3"
      onSubmit={(e) => {
        e.preventDefault();
        setError(null);
        start(async () => {
          const result = await startHostCardVerificationAction(card);
          if (result.ok) setStarted(result);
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
      {alert}
      <button
        disabled={pending || !card.trim()}
        className="bg-primary text-primary-ink rounded-xl px-5 py-3 text-base font-semibold disabled:opacity-50"
      >
        {t("submit")}
      </button>
    </form>
  );
}
