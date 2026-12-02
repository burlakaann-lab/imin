"use client";

import { useState, useTransition } from "react";
import { useTranslations } from "next-intl";
import { savePrefsAction } from "@/lib/notifications/actions";
import { NOTIFICATION_TYPES, type NotificationPrefs } from "@/lib/notifications/types";

export function NotificationSettingsForm({ prefs }: { prefs: NotificationPrefs }) {
  const t = useTranslations("notifications");
  const [types, setTypes] = useState<Record<string, boolean>>(
    Object.fromEntries(NOTIFICATION_TYPES.map((x) => [x, prefs.types[x] !== false])),
  );
  const [emailEnabled, setEmailEnabled] = useState(prefs.emailEnabled);
  const [quietEnabled, setQuietEnabled] = useState(prefs.quietEnabled);
  const [quietStart, setQuietStart] = useState(prefs.quietStart);
  const [quietEnd, setQuietEnd] = useState(prefs.quietEnd);
  const [status, setStatus] = useState<"saved" | "invalid" | null>(null);
  const [pending, start] = useTransition();

  function save() {
    setStatus(null);
    start(async () => {
      const result = await savePrefsAction({
        types,
        emailEnabled,
        quietEnabled,
        quietStart,
        quietEnd,
      });
      setStatus(result.ok ? "saved" : "invalid");
    });
  }

  return (
    <div className="flex flex-col gap-5">
      <label className="flex items-center gap-3 py-1 font-semibold">
        <input
          type="checkbox"
          checked={emailEnabled}
          onChange={(e) => setEmailEnabled(e.target.checked)}
          className="size-5"
        />
        {t("settings.email")}
      </label>

      <fieldset className="flex flex-col gap-2">
        <legend className="mb-1 font-semibold">{t("settings.types")}</legend>
        {NOTIFICATION_TYPES.map((type) => (
          <label key={type} className="flex items-center gap-3 py-1">
            <input
              type="checkbox"
              checked={types[type]}
              onChange={(e) => setTypes({ ...types, [type]: e.target.checked })}
              className="size-5"
            />
            {t(`types.${type}.label`)}
          </label>
        ))}
      </fieldset>

      <fieldset className="flex flex-col gap-2">
        <legend className="mb-1 font-semibold">{t("settings.quiet")}</legend>
        <p className="text-muted text-sm">{t("settings.quietHint")}</p>
        <label className="flex items-center gap-3 py-1">
          <input
            type="checkbox"
            checked={quietEnabled}
            onChange={(e) => setQuietEnabled(e.target.checked)}
            className="size-5"
          />
          {t("settings.quietEnabled")}
        </label>
        <div className="flex gap-3">
          <label className="flex flex-col gap-1 text-sm">
            {t("settings.quietStart")}
            <input
              type="time"
              value={quietStart}
              onChange={(e) => setQuietStart(e.target.value)}
              disabled={!quietEnabled}
              className="border-border bg-bg rounded-xl border px-3 py-2 text-base"
            />
          </label>
          <label className="flex flex-col gap-1 text-sm">
            {t("settings.quietEnd")}
            <input
              type="time"
              value={quietEnd}
              onChange={(e) => setQuietEnd(e.target.value)}
              disabled={!quietEnabled}
              className="border-border bg-bg rounded-xl border px-3 py-2 text-base"
            />
          </label>
        </div>
      </fieldset>

      <button
        type="button"
        disabled={pending}
        onClick={save}
        className="bg-primary text-primary-ink rounded-xl px-5 py-3 text-base font-semibold disabled:opacity-50"
      >
        {t("settings.save")}
      </button>
      {status && (
        <p role="status" className="text-sm">
          {status === "saved" ? t("settings.saved") : t("settings.invalid")}
        </p>
      )}
    </div>
  );
}
