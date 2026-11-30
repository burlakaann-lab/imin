"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";

const SERVER_HEADERS = ["next-action", "rsc"];

/**
 * Показує відгук на натискання: тонка смужка вгорі, поки йде перехід або серверна дія,
 * і позначка «зайнято» на кнопці, яку щойно натиснули.
 */
export function NavFeedback() {
  const t = useTranslations("common");
  const [busy, setBusy] = useState(false);

  useEffect(() => {
    let pending = 0;
    let submitter: HTMLElement | null = null;
    const original = window.fetch;

    const release = () => {
      pending = Math.max(0, pending - 1);
      if (pending > 0) return;
      setBusy(false);
      submitter?.removeAttribute("aria-busy");
      submitter = null;
    };

    window.fetch = async (input, init) => {
      let tracked = false;
      try {
        const headers = new Headers(
          init?.headers ?? (input instanceof Request ? input.headers : undefined),
        );
        // Префетч сторінок у фоні не показуємо як очікування.
        tracked =
          SERVER_HEADERS.some((name) => headers.has(name)) &&
          !headers.has("next-router-prefetch") &&
          !headers.has("next-router-segment-prefetch");
      } catch {
        tracked = false;
      }
      if (tracked) {
        pending += 1;
        setBusy(true);
      }
      try {
        return await original(input, init);
      } finally {
        if (tracked) release();
      }
    };

    const onSubmit = (event: SubmitEvent) => {
      const el = event.submitter;
      if (el instanceof HTMLElement) {
        submitter = el;
        el.setAttribute("aria-busy", "true");
        // Якщо запит так і не пішов (перевірка в браузері) або затягнувся, не лишаємо кнопку «зайнятою».
        setTimeout(() => {
          if (submitter === el) {
            el.removeAttribute("aria-busy");
            submitter = null;
          }
        }, 8000);
      }
    };
    document.addEventListener("submit", onSubmit);

    return () => {
      window.fetch = original;
      document.removeEventListener("submit", onSubmit);
    };
  }, []);

  if (!busy) return null;
  return (
    <>
      <div aria-hidden className="pointer-events-none fixed inset-x-0 top-0 z-[70] h-[3px]">
        <div className="imin-progress bg-primary h-full" />
      </div>
      {/* Крутилка посередині з'являється, лише якщо чекати довше за чверть секунди. */}
      <div
        role="status"
        aria-label={t("loading")}
        className="imin-spinner pointer-events-none fixed inset-0 z-[70] flex items-center justify-center"
      >
        <div className="bg-surface/90 flex size-16 items-center justify-center rounded-full shadow-[0_10px_30px_-8px_rgba(0,0,0,0.35)] backdrop-blur">
          <div className="border-border border-t-primary size-8 animate-spin rounded-full border-4" />
        </div>
      </div>
    </>
  );
}
