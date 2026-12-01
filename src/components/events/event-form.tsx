"use client";

import { useActionState } from "react";
import Link from "next/link";
import { useTranslations } from "next-intl";
import { ACTIVITIES, DISTRICTS, LANGUAGE_CODES } from "@/config/taxonomy";
import { compressImage } from "@/lib/chat/compress-image";
import { createEventAction, type CreateEventState } from "@/lib/events/actions";

const input = "border-border bg-surface w-full rounded-xl border px-4 py-3 text-base";
const label = "flex flex-col gap-1.5 text-sm font-semibold";

export function EventForm({
  languageNames,
  communities,
  defaultCommunity,
  hostCardVerified,
  deposit,
}: {
  languageNames: Record<string, string>;
  communities: { id: string; name: string }[];
  defaultCommunity: string;
  hostCardVerified: boolean;
  deposit: boolean;
}) {
  const t = useTranslations("events.form");
  const ot = useTranslations("onboarding");
  const [state, action, pending] = useActionState<CreateEventState, FormData>(
    createEventAction,
    {},
  );
  const v = state.values ?? {};

  return (
    <form action={action} className="flex flex-col gap-4">
      <label className={label}>
        {t("title")}
        <input
          name="title"
          required
          minLength={3}
          maxLength={80}
          defaultValue={v.title}
          className={input}
        />
      </label>
      <label className={label}>
        {t("activity")}
        <select name="activity" required defaultValue={v.activity ?? "padel"} className={input}>
          {ACTIVITIES.map((a) => (
            <option key={a} value={a}>
              {ot(`options.activity.${a}`)}
            </option>
          ))}
        </select>
      </label>
      {communities.length > 0 && (
        <label className={label}>
          {t("community")}
          <select name="community" defaultValue={v.community ?? defaultCommunity} className={input}>
            <option value="">{t("noCommunity")}</option>
            {communities.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>
        </label>
      )}
      <label className={label}>
        {t("image")}
        <input
          name="image"
          type="file"
          accept="image/jpeg,image/png,image/webp"
          onChange={async (e) => {
            const input = e.currentTarget;
            const picked = input.files?.[0];
            if (!picked) return;
            const small = await compressImage(picked);
            if (small === picked) return;
            const transfer = new DataTransfer();
            transfer.items.add(small);
            input.files = transfer.files;
          }}
          className={`${input} file:bg-accent-soft file:text-accent-ink file:mr-3 file:rounded-full file:border-0 file:px-3 file:py-1 file:text-sm file:font-semibold`}
        />
        <span className="text-muted text-xs font-normal">{t("imageHint")}</span>
      </label>
      <label className={label}>
        {t("description")}
        <textarea
          name="description"
          maxLength={1000}
          defaultValue={v.description}
          className={`${input} min-h-24`}
        />
      </label>
      <div className="grid grid-cols-2 gap-3">
        <label className={label}>
          {t("district")}
          <select
            name="district"
            required
            defaultValue={v.district ?? "srodmiescie"}
            className={input}
          >
            {DISTRICTS.map((d) => (
              <option key={d} value={d}>
                {ot(`options.district.${d}`)}
              </option>
            ))}
          </select>
        </label>
        <label className={label}>
          {t("language")}
          <select name="language" required defaultValue={v.language ?? "en"} className={input}>
            {LANGUAGE_CODES.map((c) => (
              <option key={c} value={c}>
                {languageNames[c] ?? c}
              </option>
            ))}
          </select>
        </label>
      </div>
      <label className={label}>
        {t("venueName")}
        <input
          name="venueName"
          required
          maxLength={80}
          defaultValue={v.venueName}
          className={input}
        />
      </label>
      <label className={label}>
        {t("venueAddress")}
        <input
          name="venueAddress"
          required
          maxLength={160}
          defaultValue={v.venueAddress}
          className={input}
        />
      </label>
      <label className={label}>
        {t("startsLocal")}
        <input
          name="startsLocal"
          type="datetime-local"
          required
          defaultValue={v.startsLocal}
          className={input}
        />
      </label>
      <div className="grid grid-cols-2 gap-3">
        <label className={label}>
          {t("duration")}
          <input
            name="durationMin"
            type="number"
            min={15}
            max={720}
            step={15}
            required
            defaultValue={v.durationMin ?? "90"}
            className={input}
          />
        </label>
        <label className={label}>
          {t("capacity")}
          <input
            name="capacity"
            type="number"
            min={2}
            max={100}
            required
            defaultValue={v.capacity ?? "6"}
            className={input}
          />
        </label>
      </div>
      <label className={label}>
        {t("price")}
        <input
          name="pricePln"
          type="number"
          min={0}
          max={1000}
          step="0.01"
          inputMode="decimal"
          defaultValue={v.pricePln}
          className={input}
        />
        <span className="text-muted text-xs font-normal">
          {t(deposit ? "priceHint" : "priceHintFree")}
        </span>
        {!hostCardVerified && (
          <span className="text-muted text-xs font-normal">
            {t("priceCardHint")}{" "}
            <Link href="/host/verify" className="text-primary font-semibold underline">
              {t("verifyCardLink")}
            </Link>
          </span>
        )}
      </label>
      {state.error && (
        <p
          role="alert"
          className="bg-amber text-amber-ink rounded-xl px-4 py-3 text-sm font-medium"
        >
          {t(`errors.${state.error}`)}{" "}
          {state.error === "hostCardRequired" && (
            <Link href="/host/verify" className="font-semibold underline">
              {t("verifyCardLink")}
            </Link>
          )}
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
