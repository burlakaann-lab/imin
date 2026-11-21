"use client";

import { useState } from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { signInWithGoogle } from "@/lib/auth/actions";
import { EmailForm } from "./email-form";
import { PhoneForm } from "./phone-form";

type Props = { mode: "signin" | "signup"; next: string; error?: string; devMode: boolean };

export function AuthCard({ mode, next, error, devMode }: Props) {
  const t = useTranslations("auth");
  const [method, setMethod] = useState<"email" | "phone">("email");

  return (
    <div className="bg-surface border-border mx-auto flex w-full max-w-md flex-col gap-5 rounded-3xl border p-6">
      <h1 className="font-display text-3xl font-extrabold">
        {mode === "signin" ? t("titleSignIn") : t("titleSignUp")}
      </h1>
      {devMode && (
        <p className="bg-mint text-mint-ink rounded-xl px-4 py-3 text-xs font-medium">
          {t("devNote")}
        </p>
      )}
      {error && (
        <p
          role="alert"
          className="bg-amber text-amber-ink rounded-xl px-4 py-3 text-sm font-medium"
        >
          {t(`errors.${error}`)}
        </p>
      )}

      <form action={signInWithGoogle}>
        <input type="hidden" name="next" value={next} />
        <button
          type="submit"
          className="border-border text-ink w-full rounded-xl border px-5 py-3 text-base font-semibold"
        >
          {t("google")}
        </button>
      </form>

      <div className="text-muted flex items-center gap-3 text-xs uppercase">
        <span className="bg-border h-px flex-1" />
        {t("or")}
        <span className="bg-border h-px flex-1" />
      </div>

      <div role="tablist" className="bg-bg grid grid-cols-2 gap-1 rounded-xl p-1">
        {(["email", "phone"] as const).map((item) => (
          <button
            key={item}
            role="tab"
            type="button"
            aria-selected={method === item}
            onClick={() => setMethod(item)}
            className={`rounded-lg px-3 py-2 text-sm font-semibold ${
              method === item ? "bg-surface text-ink" : "text-muted"
            }`}
          >
            {t(`tabs.${item}`)}
          </button>
        ))}
      </div>

      {method === "email" ? (
        <EmailForm mode={mode} next={next} />
      ) : (
        <PhoneForm mode="login" next={next} />
      )}

      <p className="text-muted text-center text-sm">
        {mode === "signin" ? t("noAccount") : t("haveAccount")}{" "}
        <Link
          href={mode === "signin" ? "/signup" : "/login"}
          className="text-primary font-semibold underline"
        >
          {mode === "signin" ? t("signUp") : t("signIn")}
        </Link>
      </p>
    </div>
  );
}
