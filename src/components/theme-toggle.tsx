"use client";

import { useSyncExternalStore } from "react";
import { Moon, Sun } from "lucide-react";
import { useTranslations } from "next-intl";

const KEY = "imin-theme";
const listeners = new Set<() => void>();

const current = () => (document.documentElement.dataset.theme === "dark" ? "dark" : "light");

function apply(theme: "light" | "dark") {
  document.documentElement.dataset.theme = theme;
  try {
    localStorage.setItem(KEY, theme);
  } catch {}
  listeners.forEach((l) => l());
}

/** Світла тема за замовчуванням. Вибір пам'ятається в браузері, а скрипт у head ставить його до першого малювання. */
export function ThemeToggle() {
  const t = useTranslations("common");
  const theme = useSyncExternalStore(
    (cb) => (listeners.add(cb), () => listeners.delete(cb)),
    current,
    () => "light",
  );
  const next = theme === "dark" ? "light" : "dark";
  return (
    <button
      type="button"
      onClick={() => apply(next)}
      aria-label={next === "dark" ? t("themeDark") : t("themeLight")}
      className="border-border bg-surface text-ink hover:text-primary inline-flex size-9 items-center justify-center rounded-full border shadow-sm transition-colors"
    >
      {theme === "dark" ? (
        <Sun className="size-5" aria-hidden />
      ) : (
        <Moon className="size-5" aria-hidden />
      )}
    </button>
  );
}
