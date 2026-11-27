"use client";

import Link from "next/link";
import { useSyncExternalStore } from "react";
import { useTranslations } from "next-intl";
import { PIXEL_REQUIRES_CONSENT } from "@/config/analytics";
import { readConsent, saveConsent, subscribeConsent } from "@/lib/consent";

/** Необхідні cookie працюють завжди, рекламний піксель Meta лише після згоди «Прийняти всі». */
export function CookieBanner() {
  const t = useTranslations("legal.banner");
  const consent = useSyncExternalStore(subscribeConsent, readConsent, () => "necessary" as const);
  if (consent !== "none") return null;
  return (
    <div
      role="region"
      aria-label={t("label")}
      className="bg-surface border-border mx-auto flex w-full max-w-6xl flex-col gap-3 border-b px-4 py-3 text-sm sm:flex-row sm:items-center sm:justify-between"
    >
      <p>
        {PIXEL_REQUIRES_CONSENT ? t("text") : t("textTracking")}{" "}
        <Link href="/cookies" className="font-semibold underline">
          {t("more")}
        </Link>
      </p>
      <div className="flex shrink-0 gap-2">
        {PIXEL_REQUIRES_CONSENT && (
          <button
            type="button"
            onClick={() => saveConsent("necessary")}
            className="border-border rounded-xl border px-4 py-2 font-semibold"
          >
            {t("necessary")}
          </button>
        )}
        <button
          type="button"
          onClick={() => saveConsent("all")}
          className="bg-primary text-primary-ink rounded-xl px-4 py-2 font-semibold"
        >
          {PIXEL_REQUIRES_CONSENT ? t("accept") : t("ok")}
        </button>
      </div>
    </div>
  );
}
