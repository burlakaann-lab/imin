"use client";

import { useActionState } from "react";
import { useTranslations } from "next-intl";
import { trackerLoginAction } from "@/lib/ads/tracker-actions";

const input = "border-border bg-surface w-full rounded-xl border px-4 py-3 text-base";

export function TrackerLoginForm() {
  const t = useTranslations("ads.login");
  const [state, action, pending] = useActionState(trackerLoginAction, null);
  return (
    <form action={action} className="flex flex-col gap-4">
      <label className="flex flex-col gap-1.5 text-sm font-semibold">
        {t("login")}
        <input
          name="login"
          defaultValue={state?.login ?? ""}
          type="text"
          required
          autoComplete="username"
          autoCapitalize="none"
          autoCorrect="off"
          className={input}
        />
      </label>
      <label className="flex flex-col gap-1.5 text-sm font-semibold">
        {t("password")}
        <input
          name="password"
          type="password"
          required
          autoComplete="current-password"
          className={input}
        />
      </label>
      {state?.error && (
        <p role="alert" className="text-sm font-semibold text-red-600">
          {t("wrong")}
        </p>
      )}
      <button
        disabled={pending}
        className="bg-primary text-primary-ink rounded-xl px-5 py-3 font-semibold disabled:opacity-60"
      >
        {t("submit")}
      </button>
    </form>
  );
}
