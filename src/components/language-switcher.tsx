"use client";

import { useTransition } from "react";
import { useLocale, useTranslations } from "next-intl";
import { locales } from "@/config/app";
import { setLocale } from "@/i18n/actions";

export function LanguageSwitcher() {
  const current = useLocale();
  const t = useTranslations();
  const [pending, startTransition] = useTransition();

  return (
    <label className="inline-flex items-center gap-2 text-sm">
      <span className="sr-only">{t("common.language")}</span>
      <select
        value={current}
        disabled={pending}
        onChange={(event) => startTransition(() => setLocale(event.target.value))}
        className="border-border bg-surface text-ink rounded-full border px-3 py-1.5 text-sm"
      >
        {locales.map((code) => (
          <option key={code} value={code}>
            {t(`languages.${code}`)}
          </option>
        ))}
      </select>
    </label>
  );
}
