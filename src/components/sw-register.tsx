"use client";

import { useEffect } from "react";

/** Реєструє service worker лише в продакшні, щоб кеш не плутав розробку. */
export function ServiceWorkerRegister() {
  useEffect(() => {
    if (process.env.NODE_ENV === "production" && "serviceWorker" in navigator) {
      navigator.serviceWorker.register("/sw.js").catch(() => {});
    }
  }, []);
  return null;
}
