"use client";

import { useEffect, useState } from "react";

const SERVER_HEADERS = ["next-action", "rsc"];

/**
 * Показує відгук на натискання: тонка смужка вгорі, поки йде перехід або серверна дія,
 * і позначка «зайнято» на кнопці, яку щойно натиснули.
 */
export function NavFeedback() {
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
          SERVER_HEADERS.some((name) => headers.has(name)) && !headers.has("next-router-prefetch");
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
        // Якщо запит так і не пішов (перевірка в браузері), не залишаємо кнопку «зайнятою».
        setTimeout(() => {
          if (pending === 0 && submitter === el) {
            el.removeAttribute("aria-busy");
            submitter = null;
          }
        }, 1500);
      }
    };
    document.addEventListener("submit", onSubmit);

    return () => {
      window.fetch = original;
      document.removeEventListener("submit", onSubmit);
    };
  }, []);

  return (
    <div
      aria-hidden
      className={`pointer-events-none fixed inset-x-0 top-0 z-[70] h-[3px] ${busy ? "" : "hidden"}`}
    >
      <div className="imin-progress bg-primary h-full" />
    </div>
  );
}
