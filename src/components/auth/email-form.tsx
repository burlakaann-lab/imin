"use client";

import Link from "next/link";
import { useActionState } from "react";
import { useTranslations } from "next-intl";
import { signInWithEmail, signUpWithEmail } from "@/lib/auth/actions";
import type { AuthState } from "@/lib/auth/types";
import { FormMessage, inputClass, primaryButtonClass } from "./field";

export function EmailForm({
  mode,
  next,
  initialEmail,
}: {
  mode: "signin" | "signup";
  next: string;
  initialEmail?: string;
}) {
  const t = useTranslations("auth");
  const [state, action, pending] = useActionState<AuthState, FormData>(
    mode === "signin" ? signInWithEmail : signUpWithEmail,
    {},
  );

  return (
    <form action={action} className="flex flex-col gap-3">
      <input type="hidden" name="next" value={next} />
      <label className="flex flex-col gap-1.5 text-sm font-medium">
        {t("email")}
        <input
          type="email"
          name="email"
          autoComplete="email"
          defaultValue={state.email ?? initialEmail}
          required
          className={inputClass}
          placeholder="you@example.com"
        />
      </label>
      <label className="flex flex-col gap-1.5 text-sm font-medium">
        {t("password")}
        <input
          type="password"
          name="password"
          autoComplete={mode === "signin" ? "current-password" : "new-password"}
          required
          minLength={8}
          className={inputClass}
        />
        {mode === "signup" && <span className="text-muted text-xs">{t("passwordHint")}</span>}
      </label>
      {mode === "signup" && <ConsentCheckbox />}
      {state.error && <FormMessage kind="error" text={t(`errors.${state.error}`)} />}
      {state.notice && <FormMessage kind="notice" text={t(`notices.${state.notice}`)} />}
      <button type="submit" disabled={pending} className={primaryButtonClass}>
        {mode === "signin" ? t("signIn") : t("signUp")}
      </button>
      {mode === "signin" && (
        <Link
          href="/forgot-password"
          className="text-primary text-center text-sm font-semibold underline"
        >
          {t("forgot")}
        </Link>
      )}
    </form>
  );
}

export function ConsentCheckbox() {
  const t = useTranslations("auth");
  return (
    <label className="flex items-start gap-3 text-sm">
      <input type="checkbox" name="consent" required className="mt-1 size-5 shrink-0" />
      <span>
        {t("consent")}{" "}
        <a href="/terms" target="_blank" className="font-semibold underline">
          {t("termsLink")}
        </a>
        {" · "}
        <a href="/privacy" target="_blank" className="font-semibold underline">
          {t("privacyLink")}
        </a>
      </span>
    </label>
  );
}
