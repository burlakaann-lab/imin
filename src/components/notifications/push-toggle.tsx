"use client";

import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import {
  removePushSubscriptionAction,
  savePushSubscriptionAction,
} from "@/lib/notifications/actions";

const urlBase64ToUint8Array = (base64: string) => {
  const padded = (base64 + "=".repeat((4 - (base64.length % 4)) % 4))
    .replace(/-/g, "+")
    .replace(/_/g, "/");
  return Uint8Array.from(atob(padded), (c) => c.charCodeAt(0));
};

const toB64 = (buf: ArrayBuffer | null) =>
  buf
    ? btoa(String.fromCharCode(...new Uint8Array(buf)))
        .replace(/\+/g, "-")
        .replace(/\//g, "_")
        .replace(/=+$/, "")
    : "";

export function PushToggle({ publicKey }: { publicKey: string | null }) {
  const t = useTranslations("notifications.push");
  const [state, setState] = useState<"loading" | "unsupported" | "off" | "on">("loading");
  const [message, setMessage] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    (async () => {
      if (!("serviceWorker" in navigator) || !("PushManager" in window))
        return active && setState("unsupported");
      const reg = await navigator.serviceWorker.getRegistration();
      const sub = await reg?.pushManager.getSubscription();
      if (active) setState(sub ? "on" : "off");
    })().catch(() => active && setState("unsupported"));
    return () => {
      active = false;
    };
  }, []);

  async function enable() {
    setMessage(null);
    if (!publicKey) return setMessage(t("notConfigured"));
    try {
      if ((await Notification.requestPermission()) !== "granted") return setMessage(t("denied"));
      const reg =
        (await navigator.serviceWorker.getRegistration()) ??
        (await navigator.serviceWorker.register("/sw.js"));
      await navigator.serviceWorker.ready;
      const sub = await reg.pushManager.subscribe({
        userVisibleOnly: true,
        applicationServerKey: urlBase64ToUint8Array(publicKey),
      });
      const saved = await savePushSubscriptionAction({
        endpoint: sub.endpoint,
        p256dh: toB64(sub.getKey("p256dh")),
        auth: toB64(sub.getKey("auth")),
      });
      if (!saved.ok) throw new Error("save");
      setState("on");
    } catch {
      setMessage(t("failed"));
    }
  }

  async function disable() {
    const reg = await navigator.serviceWorker.getRegistration();
    const sub = await reg?.pushManager.getSubscription();
    if (sub) {
      await removePushSubscriptionAction(sub.endpoint);
      await sub.unsubscribe();
    }
    setState("off");
  }

  if (state === "loading") return null;
  return (
    <section className="bg-surface border-border flex flex-col gap-2 rounded-2xl border p-4">
      <h2 className="font-semibold">{t("title")}</h2>
      <p className="text-muted text-sm">
        {state === "unsupported" ? t("unsupported") : state === "on" ? t("on") : t("hint")}
      </p>
      {state === "off" && (
        <button
          type="button"
          onClick={enable}
          className="bg-primary text-primary-ink rounded-xl px-4 py-2.5 text-sm font-semibold"
        >
          {t("enable")}
        </button>
      )}
      {state === "on" && (
        <button
          type="button"
          onClick={disable}
          className="border-border rounded-xl border px-4 py-2.5 text-sm font-semibold"
        >
          {t("disable")}
        </button>
      )}
      {message && (
        <p role="alert" className="bg-amber text-amber-ink rounded-xl px-3 py-2 text-sm">
          {message}
        </p>
      )}
    </section>
  );
}
