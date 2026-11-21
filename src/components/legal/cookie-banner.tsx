"use client";

import Link from "next/link";
import { useSyncExternalStore } from "react";
import { useTranslations } from "next-intl";

const KEY = "imin-cookie-ok";
const listeners = new Set<() => void>();

function read() {
  try {
    return localStorage.getItem(KEY) === "1";
  } catch {
    return false;
  }
}

/** Ми використовуємо лише необхідні cookie (вхід і мова), тож банер інформує й просить підтвердити. */
export function CookieBanner() {
  const t = useTranslations("legal.banner");
  const accepted = useSyncExternalStore(
    (cb) => (listeners.add(cb), () => listeners.delete(cb)),
    read,
    () => true,
  );
  if (accepted) return null;
  return (
    <div
      role="region"
      aria-label={t("label")}
      className="bg-surface border-border mx-auto flex w-full max-w-6xl flex-col gap-2 border-b px-4 py-3 text-sm sm:flex-row sm:items-center sm:justify-between"
    >
      <p>
        {t("text")}{" "}
        <Link href="/cookies" className="font-semibold underline">
          {t("more")}
        </Link>
      </p>
      <button
        type="button"
        onClick={() => {
          try {
            localStorage.setItem(KEY, "1");
          } catch {}
          listeners.forEach((l) => l());
        }}
        className="bg-primary text-primary-ink w-fit shrink-0 rounded-xl px-4 py-2 font-semibold"
      >
        {t("accept")}
      </button>
    </div>
  );
}
