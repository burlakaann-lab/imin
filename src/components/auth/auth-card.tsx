"use client";

import { useState } from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { signInWithGoogle } from "@/lib/auth/actions";
import { EmailForm } from "./email-form";
import { PhoneForm } from "./phone-form";

type Props = {
  mode: "signin" | "signup";
  next: string;
  error?: string;
  devMode: boolean;
  email?: string;
};

function GoogleLogo() {
  return (
    <svg viewBox="0 0 48 48" className="size-[1.4rem]" aria-hidden>
      <path
        fill="#EA4335"
        d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
      />
      <path
        fill="#4285F4"
        d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
      />
      <path
        fill="#FBBC05"
        d="M10.53 28.59A14.5 14.5 0 0 1 9.5 24c0-1.59.28-3.14.76-4.59l-7.98-6.19A23.99 23.99 0 0 0 0 24c0 3.88.92 7.55 2.56 10.78l7.97-6.19z"
      />
      <path
        fill="#34A853"
        d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
      />
    </svg>
  );
}

export function AuthCard({ mode, next, error, devMode, email }: Props) {
  const t = useTranslations("auth");
  const [method, setMethod] = useState<"email" | "phone">("email");
  // Вхід за телефоном лише в тестовому режимі, поки не підключено SMS (NEXT_PUBLIC_PHONE_AUTH=true).
  const phoneEnabled = devMode || process.env.NEXT_PUBLIC_PHONE_AUTH === "true";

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
          className="flex w-full items-center justify-center gap-3 rounded-full border border-[#dadce0] bg-white px-5 py-3.5 text-base font-semibold text-[#1f1f1f] shadow-[0_1px_2px_rgba(60,64,67,0.25),0_1px_3px_1px_rgba(60,64,67,0.12)] transition hover:bg-[#f8f9fa] hover:shadow-[0_1px_3px_rgba(60,64,67,0.3),0_4px_8px_3px_rgba(60,64,67,0.15)] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4285F4] active:scale-[0.99]"
        >
          <GoogleLogo />
          {t("google")}
        </button>
      </form>

      <div className="text-muted flex items-center gap-3 text-xs uppercase">
        <span className="bg-border h-px flex-1" />
        {t("or")}
        <span className="bg-border h-px flex-1" />
      </div>

      {phoneEnabled && (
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
      )}

      {method === "email" || !phoneEnabled ? (
        <EmailForm mode={mode} next={next} initialEmail={email} />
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
