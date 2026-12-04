"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { useTranslations } from "next-intl";
import { ACTIVITY_EMOJI, TOPIC_EMOJI } from "@/config/emoji";
import { MapPin } from "lucide-react";
import { ReportBlock } from "@/components/safety/report-block";
import { INTRO_MAX } from "@/lib/social/rules";
import { sendRequestAction } from "@/lib/social/actions";
import type { MatchReason } from "@/lib/matching/engine";
import type { PublicCard } from "@/lib/social/types";

export type CardState = "none" | "pending" | "accepted";

export function PersonCard({
  card,
  score,
  reasons,
  languageNames,
  initialState,
  canRequest = true,
}: {
  card: PublicCard;
  score: number | null;
  reasons: MatchReason[];
  languageNames: string[];
  initialState: CardState;
  canRequest?: boolean;
}) {
  const t = useTranslations("discover");
  const ot = useTranslations("onboarding");
  const [state, setState] = useState<CardState>(initialState);
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  function send() {
    setError(null);
    startTransition(async () => {
      const result = await sendRequestAction(card.id, text);
      if (result.ok) {
        setState("pending");
        setOpen(false);
      } else setError(result.error);
    });
  }

  return (
    <li className="bg-surface border-border flex flex-col gap-3 rounded-2xl border p-4">
      <div className="flex gap-4">
        {card.photoId ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={`/api/photos/${card.photoId}`}
            alt=""
            className="size-20 shrink-0 rounded-2xl object-cover"
          />
        ) : (
          <div className="bg-mint text-mint-ink font-display flex size-20 shrink-0 items-center justify-center rounded-2xl text-3xl font-extrabold">
            {card.firstName.slice(0, 1)}
          </div>
        )}
        <div className="min-w-0 flex-1">
          <div className="flex items-baseline justify-between gap-2">
            <h2 className="font-display truncate text-xl font-extrabold">
              {card.age > 0 ? `${card.firstName}, ${card.age}` : card.firstName}
            </h2>
            {score !== null && (
              <span className="bg-mint text-mint-ink shrink-0 rounded-full px-2.5 py-0.5 text-xs font-bold">
                {t("match", { score })}
              </span>
            )}
          </div>
          {card.districts.length > 0 && (
            <p className="text-muted flex items-center gap-1 text-sm">
              <MapPin className="size-3.5" aria-hidden />
              {card.districts.map((d) => ot(`options.district.${d}`)).join(", ")}
            </p>
          )}
          {languageNames.length > 0 && (
            <p className="text-muted text-sm">
              {t("speaks", { languages: languageNames.join(", ") })}
            </p>
          )}
        </div>
      </div>

      {card.about && <p className="text-sm">{card.about}</p>}

      <ul className="flex flex-wrap gap-1.5">
        {card.activities.slice(0, 5).map((a) => (
          <li key={a} className="border-border rounded-full border px-2.5 py-1 text-xs font-medium">
            <span aria-hidden>{ACTIVITY_EMOJI[a as keyof typeof ACTIVITY_EMOJI]} </span>
            {ot(`options.activity.${a}`)}
          </li>
        ))}
      </ul>

      {card.topics.length > 0 && (
        <ul className="flex flex-wrap gap-1.5" aria-label={t("topics")}>
          {card.topics.slice(0, 8).map((k) => (
            <li
              key={k}
              className="bg-accent-soft text-accent-ink rounded-full px-2.5 py-1 text-xs font-medium"
            >
              <span aria-hidden>{TOPIC_EMOJI[k as keyof typeof TOPIC_EMOJI]} </span>
              {ot(`options.topic.${k}`)}
            </li>
          ))}
        </ul>
      )}

      {reasons.length > 0 && (
        <p className="text-muted text-xs">
          {t("why")} {reasons.map((r) => t(`reasons.${r}`)).join(" · ")}
        </p>
      )}

      <ReportBlock targetType="user" targetId={card.id} blockUserId={card.id} />
      {state === "pending" && (
        <p className="text-muted bg-bg rounded-xl px-4 py-2.5 text-center text-sm font-medium">
          {t("sent")}
        </p>
      )}
      {state === "accepted" && (
        <Link
          href="/requests"
          className="bg-primary text-primary-ink rounded-xl px-4 py-2.5 text-center text-sm font-semibold"
        >
          {t("openChat")}
        </Link>
      )}
      {state === "none" && !canRequest && (
        <p className="text-muted bg-bg rounded-xl px-4 py-2.5 text-center text-sm">
          {t("cannotRequest")}
        </p>
      )}
      {state === "none" && canRequest && !open && (
        <button
          type="button"
          onClick={() => setOpen(true)}
          className="bg-primary text-primary-ink rounded-xl px-4 py-2.5 text-sm font-semibold"
        >
          {t("sayHi", { name: card.firstName })}
        </button>
      )}
      {state === "none" && canRequest && open && (
        <div className="flex flex-col gap-2">
          <label className="flex flex-col gap-1.5">
            <span className="text-sm font-semibold">{t("introLabel")}</span>
            <textarea
              value={text}
              maxLength={INTRO_MAX}
              onChange={(e) => setText(e.target.value)}
              placeholder={t("introPlaceholder")}
              className="border-border bg-bg min-h-20 w-full rounded-xl border px-3 py-2 text-sm"
            />
          </label>
          {error && (
            <p role="alert" className="bg-amber text-amber-ink rounded-xl px-3 py-2 text-sm">
              {t(`errors.${error}`)}{" "}
              {error === "limit" && (
                <Link href="/premium" className="font-semibold underline">
                  {t("premiumCta")}
                </Link>
              )}
              {error === "notVerified" && (
                <Link href="/verification" className="font-semibold underline">
                  {t("verifyCta")}
                </Link>
              )}
            </p>
          )}
          <div className="flex gap-2">
            <button
              type="button"
              onClick={send}
              disabled={pending || !text.trim()}
              className="bg-primary text-primary-ink flex-1 rounded-xl px-4 py-2.5 text-sm font-semibold disabled:opacity-50"
            >
              {t("send")}
            </button>
            <button
              type="button"
              onClick={() => setOpen(false)}
              className="border-border rounded-xl border px-4 py-2.5 text-sm font-semibold"
            >
              {t("cancel")}
            </button>
          </div>
        </div>
      )}
    </li>
  );
}
