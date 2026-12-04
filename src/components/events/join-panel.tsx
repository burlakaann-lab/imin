"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { useTranslations } from "next-intl";
import {
  cancelAttendanceAction,
  checkInCodeAction,
  joinEventAction,
  saveTestCardAction,
} from "@/lib/events/actions";
import type { AttendeeStatus, DepositState } from "@/lib/events/types";

const primary =
  "bg-primary text-primary-ink rounded-xl px-5 py-3 text-base font-semibold disabled:opacity-50";

/** Запис на подію: кнопка, форма картки за потреби, м'який paywall при ліміті. */
export function JoinPanel({
  eventId,
  paid,
  priceLabel,
  hasCard,
  deposit,
}: {
  eventId: string;
  paid: boolean;
  priceLabel: string;
  hasCard: boolean;
  deposit: boolean;
}) {
  const t = useTranslations("events");
  const router = useRouter();
  const [error, setError] = useState<string | null>(null);
  const [needCard, setNeedCard] = useState((paid || deposit) && !hasCard);
  const [card, setCard] = useState("");
  const [pending, start] = useTransition();

  function join() {
    setError(null);
    start(async () => {
      const result = await joinEventAction(eventId);
      if (result.ok) return router.refresh();
      // Картку відхилено: даємо ввести іншу, а не лишаємо людину без виходу.
      if (result.error === "cardRequired" || result.error === "cardDeclined") setNeedCard(true);
      setError(result.error);
    });
  }

  function saveCardAndJoin() {
    setError(null);
    start(async () => {
      const saved = await saveTestCardAction(card);
      if (!saved.ok) return setError("cardInvalid");
      setNeedCard(false);
      const result = await joinEventAction(eventId);
      if (result.ok) router.refresh();
      else setError(result.error);
    });
  }

  if (error === "limit") {
    return (
      <div className="bg-accent-soft border-border flex flex-col gap-2 rounded-2xl border p-4">
        <p className="font-display text-lg font-bold">{t("paywall.title")}</p>
        <p className="text-body text-sm">{t("paywall.text")}</p>
        <Link
          href="/premium"
          className="bg-primary text-primary-ink rounded-xl px-4 py-2.5 text-center text-sm font-semibold"
        >
          {t("paywall.cta")}
        </Link>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-3">
      {needCard ? (
        <div className="bg-surface border-border flex flex-col gap-2 rounded-2xl border p-4">
          <h3 className="font-semibold">{t("join.cardTitle")}</h3>
          <p className="text-muted text-sm">{t("join.cardHint")}</p>
          <input
            inputMode="numeric"
            autoComplete="cc-number"
            value={card}
            onChange={(e) => setCard(e.target.value)}
            placeholder="4242 4242 4242 4242"
            aria-label={t("join.cardTitle")}
            className="border-border bg-bg rounded-xl border px-4 py-3 text-base"
          />
          <button
            type="button"
            disabled={pending || !card.trim()}
            onClick={saveCardAndJoin}
            className={primary}
          >
            {t("join.cardSave")}
          </button>
        </div>
      ) : (
        <button type="button" disabled={pending} onClick={join} className={primary}>
          {paid
            ? t("join.buy", { price: priceLabel })
            : deposit
              ? t("join.join")
              : t("join.joinFree")}
        </button>
      )}
      {error && error !== "cardRequired" && (
        <p role="alert" className="bg-amber text-amber-ink rounded-xl px-4 py-3 text-sm">
          {error === "cardInvalid" ? t("join.cardInvalid") : t(`errors.${error}`)}{" "}
          {error === "notVerified" && (
            <Link href="/verification" className="font-semibold underline">
              {t("errors.verifyCta")}
            </Link>
          )}
          {error === "notReady" && (
            <Link href="/me" className="font-semibold underline">
              {t("errors.profileCta")}
            </Link>
          )}
        </p>
      )}
    </div>
  );
}

/** Для того, хто вже записаний: статус, скасування, запасний check-in за кодом. */
export function AttendeePanel({
  eventId,
  attendeeId,
  status,
  depositState,
  paid,
  checkinOpen,
}: {
  eventId: string;
  attendeeId: string;
  status: AttendeeStatus;
  depositState: DepositState;
  paid: boolean;
  checkinOpen: boolean;
}) {
  const t = useTranslations("events");
  const router = useRouter();
  const [code, setCode] = useState("");
  const [message, setMessage] = useState<string | null>(null);
  const [pending, start] = useTransition();

  return (
    <div className="bg-surface border-border flex flex-col gap-3 rounded-2xl border p-4">
      <p className="font-semibold">
        {t("detail.youAreIn")} · {t(`status.${status}`)}
      </p>
      {!paid && depositState !== "none" && (
        <p className="text-muted text-sm">{t(`join.deposit.${depositState}`)}</p>
      )}

      {status === "joined" && checkinOpen && (
        <form
          className="flex flex-col gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            start(async () => {
              const result = await checkInCodeAction(eventId, code);
              setMessage(result.ok ? t("checkin.ok") : t("checkin.bad"));
              if (result.ok) router.refresh();
            });
          }}
        >
          <label className="text-sm font-semibold" htmlFor="checkin-code">
            {t("checkin.label")}
          </label>
          <div className="flex gap-2">
            <input
              id="checkin-code"
              inputMode="numeric"
              maxLength={6}
              value={code}
              onChange={(e) => setCode(e.target.value)}
              className="border-border bg-bg min-w-0 flex-1 rounded-xl border px-4 py-3 text-base tracking-widest"
            />
            <button disabled={pending || code.length < 6} className={primary}>
              {t("checkin.submit")}
            </button>
          </div>
        </form>
      )}
      {message && (
        <p role="status" className="text-sm font-medium">
          {message}
        </p>
      )}

      {status === "joined" && (
        <button
          type="button"
          disabled={pending}
          onClick={() =>
            start(async () => {
              await cancelAttendanceAction(attendeeId, eventId);
              router.refresh();
            })
          }
          className="border-border rounded-xl border px-4 py-2.5 text-sm font-semibold disabled:opacity-50"
        >
          {t("join.cancel")}
        </button>
      )}
    </div>
  );
}
