"use client";

import { useActionState } from "react";
import { useTranslations } from "next-intl";
import { ACTIVITIES, LANGUAGE_CODES } from "@/config/taxonomy";
import { createCommunityAction, type CreateCommunityState } from "@/lib/communities/actions";

const input = "border-border bg-surface w-full rounded-xl border px-4 py-3 text-base";
const label = "flex flex-col gap-1.5 text-sm font-semibold";

export function CommunityForm({ languageNames }: { languageNames: Record<string, string> }) {
  const t = useTranslations("communities.form");
  const ot = useTranslations("onboarding");
  const [state, action, pending] = useActionState<CreateCommunityState, FormData>(
    createCommunityAction,
    {},
  );
  const v = state.values ?? {};
  return (
    <form action={action} className="flex flex-col gap-4">
      <label className={label}>
        {t("name")}
        <input
          name="name"
          required
          minLength={3}
          maxLength={60}
          defaultValue={v.name}
          className={input}
        />
      </label>
      <label className={label}>
        {t("description")}
        <textarea
          name="description"
          required
          minLength={10}
          maxLength={500}
          defaultValue={v.description}
          className={`${input} min-h-28`}
        />
      </label>
      <div className="grid grid-cols-2 gap-3">
        <label className={label}>
          {t("activity")}
          <select name="activity" defaultValue={v.activity ?? ""} className={input}>
            <option value="">{t("anyActivity")}</option>
            {ACTIVITIES.map((a) => (
              <option key={a} value={a}>
                {ot(`options.activity.${a}`)}
              </option>
            ))}
          </select>
        </label>
        <label className={label}>
          {t("language")}
          <select name="language" defaultValue={v.language ?? "en"} className={input}>
            {LANGUAGE_CODES.map((c) => (
              <option key={c} value={c}>
                {languageNames[c] ?? c}
              </option>
            ))}
          </select>
        </label>
      </div>
      {state.error && (
        <p
          role="alert"
          className="bg-amber text-amber-ink rounded-xl px-4 py-3 text-sm font-medium"
        >
          {t(`errors.${state.error}`)}
        </p>
      )}
      <button
        disabled={pending}
        className="bg-primary text-primary-ink rounded-xl px-5 py-3 text-base font-semibold disabled:opacity-50"
      >
        {t("submit")}
      </button>
    </form>
  );
}
