"use client";

import { useActionState } from "react";
import { useTranslations } from "next-intl";
import { requestPasswordReset, updatePassword } from "@/lib/auth/actions";
import type { AuthState } from "@/lib/auth/types";
import { FormMessage, inputClass, primaryButtonClass } from "./field";

export function ForgotForm() {
  const t = useTranslations("auth");
  const [state, action, pending] = useActionState<AuthState, FormData>(requestPasswordReset, {});
  return (
    <form action={action} className="flex flex-col gap-3">
      <label className="flex flex-col gap-1.5 text-sm font-medium">
        {t("email")}
        <input
          type="email"
          name="email"
          autoComplete="email"
          defaultValue={state.email}
          required
          className={inputClass}
          placeholder="you@example.com"
        />
      </label>
      {state.error && <FormMessage kind="error" text={t(`errors.${state.error}`)} />}
      {state.notice && <FormMessage kind="notice" text={t(`notices.${state.notice}`)} />}
      <button type="submit" disabled={pending} className={primaryButtonClass}>
        {t("sendResetLink")}
      </button>
    </form>
  );
}

export function ResetForm() {
  const t = useTranslations("auth");
  const [state, action, pending] = useActionState<AuthState, FormData>(updatePassword, {});
  return (
    <form action={action} className="flex flex-col gap-3">
      <label className="flex flex-col gap-1.5 text-sm font-medium">
        {t("newPassword")}
        <input
          type="password"
          name="password"
          autoComplete="new-password"
          required
          minLength={8}
          className={inputClass}
        />
        <span className="text-muted text-xs">{t("passwordHint")}</span>
      </label>
      <label className="flex flex-col gap-1.5 text-sm font-medium">
        {t("confirmPassword")}
        <input
          type="password"
          name="confirm"
          autoComplete="new-password"
          required
          minLength={8}
          className={inputClass}
        />
      </label>
      {state.error && <FormMessage kind="error" text={t(`errors.${state.error}`)} />}
      <button type="submit" disabled={pending} className={primaryButtonClass}>
        {t("savePassword")}
      </button>
    </form>
  );
}
