"use client";

import { useSyncExternalStore } from "react";
import { useTranslations } from "next-intl";
import { Download, Share, SquarePlus, X } from "lucide-react";

type InstallEvent = Event & { prompt: () => Promise<void> };

const DISMISS_KEY = "imin-install-dismissed";
const listeners = new Set<() => void>();
const notify = () => listeners.forEach((fn) => fn());
let deferred: InstallEvent | null = null;
let installed = false;

// Браузер надсилає подію один раз, зазвичай ще до показу компонента, тож ловимо її одразу при завантаженні.
if (typeof window !== "undefined") {
  window.addEventListener("beforeinstallprompt", (event) => {
    event.preventDefault();
    deferred = event as InstallEvent;
    notify();
  });
  window.addEventListener("appinstalled", () => {
    installed = true;
    deferred = null;
    notify();
  });
}

const subscribe = (fn: () => void) => {
  listeners.add(fn);
  return () => void listeners.delete(fn);
};

type Mode = "hidden" | "native" | "ios";

function mode(): Mode {
  const standalone =
    window.matchMedia("(display-mode: standalone)").matches ||
    (navigator as Navigator & { standalone?: boolean }).standalone === true;
  if (installed || standalone) return "hidden";
  const ua = navigator.userAgent;
  const ios =
    /iPhone|iPad|iPod/.test(ua) || (ua.includes("Macintosh") && navigator.maxTouchPoints > 1);
  // Пропонуємо лише на телефонах і планшетах: на комп'ютері людині це не потрібне.
  if (!ios && !/Android/.test(ua)) return "hidden";
  if (deferred) return "native";
  return ios ? "ios" : "hidden";
}

const isDismissed = () => {
  try {
    return localStorage.getItem(DISMISS_KEY) === "1";
  } catch {
    return false;
  }
};

/**
 * Додавання на головний екран. Chrome й Android мають готове вікно встановлення, а в Safari на iPhone
 * його немає, тому показуємо короткий крок «Поділитись, потім На екран Додому».
 * `banner` можна закрити, `card` лишається в налаштуваннях.
 */
export function InstallPrompt({ variant = "banner" }: { variant?: "banner" | "card" }) {
  const t = useTranslations("install");
  const current = useSyncExternalStore(subscribe, mode, () => "hidden" as Mode);
  const dismissed = useSyncExternalStore(subscribe, isDismissed, () => true);

  if (current === "hidden") {
    return variant === "card" ? <p className="text-muted text-sm">{t("other")}</p> : null;
  }
  if (variant === "banner" && dismissed) return null;

  const install = async () => {
    if (!deferred) return;
    await deferred.prompt();
    // Вікно можна показати лише раз: далі чекаємо нової події від браузера.
    deferred = null;
    notify();
  };

  return (
    <aside
      data-testid="install-prompt"
      className="bg-surface border-border flex items-start gap-3 rounded-2xl border p-4"
    >
      <div className="flex min-w-0 flex-1 flex-col gap-2">
        <p className="font-semibold">{t("title")}</p>
        {current === "native" ? (
          <>
            <p className="text-muted text-sm">{t("text")}</p>
            <button
              type="button"
              onClick={install}
              className="bg-primary text-primary-ink flex w-fit items-center gap-2 rounded-xl px-4 py-2.5 text-sm font-semibold"
            >
              <Download className="size-4" aria-hidden />
              {t("button")}
            </button>
          </>
        ) : (
          <ol className="text-muted flex list-none flex-col gap-1.5 text-sm">
            <li className="flex items-center gap-2">
              <Share className="text-ink size-4 shrink-0" aria-hidden />
              {t("ios1")}
            </li>
            <li className="flex items-center gap-2">
              <SquarePlus className="text-ink size-4 shrink-0" aria-hidden />
              {t("ios2")}
            </li>
          </ol>
        )}
      </div>
      {variant === "banner" && (
        <button
          type="button"
          aria-label={t("close")}
          onClick={() => {
            try {
              localStorage.setItem(DISMISS_KEY, "1");
            } catch {
              // Без сховища плашка повернеться при наступному відкритті.
            }
            notify();
          }}
          className="-m-1 shrink-0 rounded-full p-1"
        >
          <X className="size-4" aria-hidden />
        </button>
      )}
    </aside>
  );
}
