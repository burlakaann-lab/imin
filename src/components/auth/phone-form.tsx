"use client";

import { useActionState } from "react";
import { useTranslations } from "next-intl";
import {
  linkPhoneRequest,
  linkPhoneVerify,
  requestPhoneCode,
  verifyPhoneCode,
} from "@/lib/auth/actions";
import type { AuthState } from "@/lib/auth/types";
import { ConsentCheckbox } from "./email-form";
import { FormMessage, inputClass, primaryButtonClass } from "./field";

/** Двокроковий вхід за SMS-кодом. mode="link" прив'язує телефон до наявного акаунта. */
export function PhoneForm({ mode, next }: { mode: "login" | "link"; next: string }) {
  const t = useTranslations("auth");
  const [requested, requestAction, requesting] = useActionState<AuthState, FormData>(
    mode === "login" ? requestPhoneCode : linkPhoneRequest,
    {},
  );
  const [verified, verifyAction, verifying] = useActionState<AuthState, FormData>(
    mode === "login" ? verifyPhoneCode : linkPhoneVerify,
    {},
  );
  const awaitingCode = requested.step === "code" || verified.step === "code";
  const phone = verified.phone ?? requested.phone ?? "";
  const error = verified.error ?? requested.error;

  if (awaitingCode) {
    return (
      <form action={verifyAction} className="flex flex-col gap-3">
        <input type="hidden" name="phone" value={phone} />
        <input type="hidden" name="next" value={next} />
        <p className="text-muted text-sm">{t("codeSent", { phone })}</p>
        <label className="flex flex-col gap-1.5 text-sm font-medium">
          {t("code")}
          <input
            name="code"
            inputMode="numeric"
            autoComplete="one-time-code"
            pattern="\d{6}"
            maxLength={6}
            required
            className={inputClass}
          />
        </label>
        {verified.error && <FormMessage kind="error" text={t(`errors.${verified.error}`)} />}
        <button type="submit" disabled={verifying} className={primaryButtonClass}>
          {t("verify")}
        </button>
      </form>
    );
  }

  return (
    <form action={requestAction} className="flex flex-col gap-3">
      <label className="flex flex-col gap-1.5 text-sm font-medium">
        {t("phone")}
        <input
          type="tel"
          name="phone"
          autoComplete="tel"
          defaultValue={requested.phone}
          required
          className={inputClass}
          placeholder="+48 600 000 000"
        />
      </label>
      {mode === "login" && <ConsentCheckbox />}
      {error && <FormMessage kind="error" text={t(`errors.${error}`)} />}
      <button type="submit" disabled={requesting} className={primaryButtonClass}>
        {t("sendCode")}
      </button>
    </form>
  );
}
