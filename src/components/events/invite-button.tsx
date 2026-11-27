"use client";

import { useState } from "react";
import { useTranslations } from "next-intl";
import { Check, UserPlus } from "lucide-react";

/** Запросити друга: на телефоні відкриває системне «Поділитись», інакше копіює посилання на подію. */
export function InviteButton({ title }: { title: string }) {
  const t = useTranslations("events.invite");
  const [copied, setCopied] = useState(false);

  async function invite() {
    const url = window.location.href;
    try {
      if (navigator.share) {
        await navigator.share({ title, text: t("shareText", { title }), url });
        return;
      }
      await navigator.clipboard.writeText(url);
      setCopied(true);
      setTimeout(() => setCopied(false), 2500);
    } catch {
      // Людина закрила вікно «Поділитись»: нічого не робимо.
    }
  }

  return (
    <button
      type="button"
      onClick={invite}
      className="border-border bg-surface flex w-fit items-center gap-2 rounded-full border px-4 py-2 text-sm font-semibold"
    >
      {copied ? (
        <Check className="size-4" aria-hidden />
      ) : (
        <UserPlus className="size-4" aria-hidden />
      )}
      <span>{copied ? t("copied") : t("button")}</span>
    </button>
  );
}
