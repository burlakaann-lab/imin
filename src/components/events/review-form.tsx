"use client";

import { useRouter } from "next/navigation";
import { useState, useTransition } from "react";
import { useTranslations } from "next-intl";
import { Star } from "lucide-react";
import { submitReviewAction } from "@/lib/events/actions";
import { REVIEW_COMMENT_MAX } from "@/lib/events/reviews";

/** Відгук про організатора після події: зірки й необов'язковий коментар. */
export function ReviewForm({ eventId }: { eventId: string }) {
  const t = useTranslations("events.review");
  const router = useRouter();
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState("");
  const [error, setError] = useState<"invalid" | "failed" | null>(null);
  const [pending, start] = useTransition();

  return (
    <form
      className="bg-surface border-border flex flex-col gap-3 rounded-2xl border p-4"
      onSubmit={(e) => {
        e.preventDefault();
        if (!rating) return setError("invalid");
        setError(null);
        start(async () => {
          const result = await submitReviewAction(eventId, rating, comment);
          if (result.ok) router.refresh();
          else setError(result.error === "invalid" ? "invalid" : "failed");
        });
      }}
    >
      <h2 className="font-display text-lg font-bold">{t("title")}</h2>
      <div role="group" aria-label={t("rating")} className="flex gap-1">
        {[1, 2, 3, 4, 5].map((n) => (
          <button
            key={n}
            type="button"
            aria-pressed={rating === n}
            aria-label={t("stars", { n })}
            onClick={() => setRating(n)}
            className="rounded-full p-1"
          >
            <Star
              className={`size-8 ${n <= rating ? "fill-primary text-primary" : "text-muted"}`}
              aria-hidden
            />
          </button>
        ))}
      </div>
      <textarea
        value={comment}
        maxLength={REVIEW_COMMENT_MAX}
        onChange={(e) => setComment(e.target.value)}
        aria-label={t("comment")}
        placeholder={t("comment")}
        rows={3}
        className="border-border bg-bg rounded-xl border px-3 py-2 text-base"
      />
      {error && (
        <p role="alert" className="bg-amber text-amber-ink rounded-xl px-3 py-2 text-sm">
          {t(error)}
        </p>
      )}
      <button
        disabled={pending}
        className="bg-primary text-primary-ink rounded-xl px-5 py-3 font-semibold disabled:opacity-50"
      >
        {t("submit")}
      </button>
    </form>
  );
}
