"use client";

import { useActionState } from "react";
import { useTranslations } from "next-intl";
import { deleteAccountAction, type DeleteState } from "@/lib/account/actions";

export function DeleteAccountForm() {
  const t = useTranslations("account");
  const [state, action, pending] = useActionState<DeleteState, FormData>(deleteAccountAction, {});
  return (
    <form action={action} className="flex flex-col gap-2">
      <label className="flex flex-col gap-1 text-sm">
        {t("deleteConfirm")}
        <input
          name="confirm"
          autoComplete="off"
          className="border-border bg-bg rounded-xl border px-3 py-2 text-base"
        />
      </label>
      {state.error && (
        <p role="alert" className="bg-amber text-amber-ink rounded-xl px-3 py-2 text-sm">
          {t(`errors.${state.error}`)}
        </p>
      )}
      <button
        disabled={pending}
        className="rounded-xl bg-red-700 px-4 py-2.5 text-sm font-semibold text-white disabled:opacity-50"
      >
        {t("deleteButton")}
      </button>
    </form>
  );
}
