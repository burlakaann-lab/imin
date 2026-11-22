"use client";

import Link from "next/link";
import { useSyncExternalStore } from "react";
import { useTranslations } from "next-intl";
import { X } from "lucide-react";

const KEY = "imin-reminder-dismissed";
const listeners = new Set<() => void>();
const subscribe = (fn: () => void) => {
  listeners.add(fn);
  return () => void listeners.delete(fn);
};
const isDismissed = () => {
  try {
    return localStorage.getItem(KEY) === "1";
  } catch {
    return false;
  }
};

/** Нагадування перед зустріччю: показуємо біля запису на подію й у чаті. Закрите лишається закритим. */
export function MeetupReminder() {
  const t = useTranslations("safety.reminder");
  // На сервері плашку ховаємо, щоб закрита не блимала при завантаженні.
  const dismissed = useSyncExternalStore(subscribe, isDismissed, () => true);
  const open = !dismissed;
  if (!open) return null;
  return (
    <aside className="bg-amber text-amber-ink flex items-start gap-3 rounded-xl px-4 py-3 text-sm">
      <p className="flex-1">
        {t("text")}{" "}
        <Link href="/safety" className="font-semibold underline">
          {t("link")}
        </Link>
      </p>
      <button
        type="button"
        aria-label={t("close")}
        onClick={() => {
          try {
            localStorage.setItem(KEY, "1");
          } catch {
            // Без сховища плашка просто повернеться при наступному відкритті.
          }
          listeners.forEach((fn) => fn());
        }}
        className="-m-1 shrink-0 rounded-full p-1"
      >
        <X className="size-4" aria-hidden />
      </button>
    </aside>
  );
}
