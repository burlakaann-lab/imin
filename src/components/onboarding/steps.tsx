"use client";

import { useMemo, useRef, useState, useTransition } from "react";
import { useLocale, useTranslations } from "next-intl";
import { Plus, X } from "lucide-react";
import {
  ABOUT_MAX,
  ACTIVITY_GROUPS,
  ALCOHOL,
  DAYS,
  DISTRICTS,
  FORMATS,
  FREQUENCIES,
  GENDERS,
  GROUP_SIZES,
  LANGUAGE_CODES,
  LANGUAGE_LEVELS,
  LOOKING_FOR,
  MATTERS,
  MAX_MATTERS,
  MAX_DISTRICTS,
  MAX_PHOTOS,
  MAX_TOPICS,
  MIN_AGE,
  REASONS,
  REFERRAL_OTHER_MAX,
  REFERRAL_SOURCES,
  SKILL_LEVELS,
  SLOTS,
  POPULAR_ACTIVITIES,
  type Topic,
  POPULAR_TOPICS,
  SPORT_ACTIVITIES,
  TIME_IN_CITY,
  TOPICS,
  type Activity,
  type ActivityGroup,
} from "@/config/taxonomy";
import { ACTIVITY_EMOJI, GROUP_EMOJI, TOPIC_EMOJI } from "@/config/emoji";
import { PhotoCropper } from "@/components/photo-cropper";
import { deletePhotoAction, uploadPhotoAction } from "@/lib/profile/actions";
import { STYLE_VALUES, styleChoiceOf } from "@/lib/profile/style";
import type { ProfileData } from "@/lib/profile/types";
import { Chip, MultiChoice, Section, SingleChoice, fieldLabel, inputBase } from "./controls";

export type StepProps = { draft: ProfileData; update: (patch: Partial<ProfileData>) => void };

/** Найпізніша дата народження для 18+ у форматі YYYY-MM-DD. */
function latestBirthDate() {
  const d = new Date();
  d.setFullYear(d.getFullYear() - MIN_AGE);
  return d.toISOString().slice(0, 10);
}

function PhotoUploader({ draft, update }: StepProps) {
  const t = useTranslations("onboarding");
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();
  const [picked, setPicked] = useState<File | null>(null);
  const input = useRef<HTMLInputElement>(null);

  function upload(file: File) {
    setPicked(null);
    startTransition(async () => {
      const form = new FormData();
      form.set("photo", file);
      const result = await uploadPhotoAction(form);
      if (result.ok) update({ photos: result.photos });
      else setError(result.error);
    });
  }

  function remove(id: string) {
    setError(null);
    startTransition(async () => {
      const result = await deletePhotoAction(id);
      if (result.ok) update({ photos: result.photos });
      else setError(result.error);
    });
  }

  return (
    <Section title={t("fields.photos")}>
      <p className="text-muted text-xs">{t("fields.photosHint", { max: MAX_PHOTOS })}</p>
      <p
        className={`rounded-xl px-3 py-2 text-sm font-medium ${
          draft.photos.length === 0 ? "bg-amber text-amber-ink" : "bg-mint text-mint-ink"
        }`}
      >
        {t(draft.photos.length === 0 ? "fields.photoRequired" : "fields.photoOk")}
      </p>
      <div className="flex flex-wrap gap-3">
        {draft.photos.map((photo) => (
          <div key={photo.id} className="relative size-24 overflow-hidden rounded-2xl">
            {/* eslint-disable-next-line @next/next/no-img-element */}
            <img src={`/api/photos/${photo.id}`} alt="" className="size-full object-cover" />
            <button
              type="button"
              onClick={() => remove(photo.id)}
              aria-label={t("fields.removePhoto")}
              className="bg-ink/70 text-bg absolute top-1 right-1 rounded-full p-1"
            >
              <X className="size-3.5" aria-hidden />
            </button>
          </div>
        ))}
        {draft.photos.length < MAX_PHOTOS && (
          <button
            type="button"
            disabled={pending}
            onClick={() => input.current?.click()}
            className="border-border text-muted flex size-24 flex-col items-center justify-center gap-1 rounded-2xl border border-dashed text-xs disabled:opacity-50"
          >
            <Plus className="size-5" aria-hidden />
            {t("fields.addPhoto")}
          </button>
        )}
      </div>
      <input
        ref={input}
        type="file"
        accept="image/jpeg,image/png,image/webp"
        className="sr-only"
        aria-label={t("fields.addPhoto")}
        data-testid="photo-input"
        onChange={(event) => {
          const file = event.target.files?.[0];
          if (file) {
            setError(null);
            setPicked(file);
          }
          event.target.value = "";
        }}
      />
      {picked && (
        <PhotoCropper
          file={picked}
          onDone={upload}
          onCancel={() => setPicked(null)}
          onInvalid={() => {
            setPicked(null);
            setError("invalidImage");
          }}
        />
      )}
      {error && (
        <p role="alert" className="bg-amber text-amber-ink rounded-xl px-3 py-2 text-sm">
          {t(`errors.${error}`)}
        </p>
      )}
    </Section>
  );
}

export function StepBasics(props: StepProps) {
  const { draft, update } = props;
  const t = useTranslations("onboarding");
  return (
    <div className="flex flex-col gap-5">
      <label className="flex flex-col gap-1.5">
        <span className={fieldLabel}>{t("fields.firstName")}</span>
        <input
          className={inputBase}
          value={draft.firstName ?? ""}
          maxLength={40}
          autoComplete="given-name"
          onChange={(e) => update({ firstName: e.target.value })}
        />
      </label>
      <label className="flex flex-col gap-1.5">
        <span className={fieldLabel}>{t("fields.birthDate")}</span>
        <input
          type="date"
          className={inputBase}
          value={draft.birthDate ?? ""}
          max={latestBirthDate()}
          autoComplete="bday"
          onChange={(e) => update({ birthDate: e.target.value || null })}
        />
        <span className="text-muted text-xs">{t("fields.birthDateHint", { age: MIN_AGE })}</span>
      </label>
      <Section title={t("fields.gender")}>
        <SingleChoice
          options={GENDERS}
          value={draft.gender}
          onChange={(gender) => update({ gender })}
          label={(o) => t(`options.gender.${o}`)}
          allowClear
        />
      </Section>
      <PhotoUploader {...props} />
      <Section title={t("fields.referral")}>
        <SingleChoice
          options={REFERRAL_SOURCES}
          value={draft.referralSource}
          onChange={(referralSource) => update({ referralSource })}
          label={(o) => t(`options.referral.${o}`)}
          allowClear
        />
        {draft.referralSource === "other" && (
          <input
            className={inputBase}
            value={draft.referralOther ?? ""}
            maxLength={REFERRAL_OTHER_MAX}
            aria-label={t("fields.referralOther")}
            placeholder={t("fields.referralOther")}
            onChange={(e) => update({ referralOther: e.target.value })}
          />
        )}
      </Section>
    </div>
  );
}

export function StepDistrict({ draft, update }: StepProps) {
  const t = useTranslations("onboarding");
  return (
    <div className="flex flex-col gap-5">
      <Section title={t("fields.city")}>
        <div className="flex flex-wrap gap-2">
          <Chip selected onClick={() => {}}>
            {t("options.city.warsaw")}
          </Chip>
          <Chip selected={false} disabled onClick={() => {}}>
            {t("fields.comingSoon")}
          </Chip>
        </div>
      </Section>
      <Section title={t("fields.district")}>
        <MultiChoice
          options={DISTRICTS}
          value={draft.districts}
          onChange={(districts) => update({ districts, district: districts[0] ?? null })}
          label={(o) => t(`options.district.${o}`)}
          max={MAX_DISTRICTS}
        />
        <p className="text-muted text-xs">{t("fields.districtHint", { max: MAX_DISTRICTS })}</p>
      </Section>
    </div>
  );
}

export function StepLanguages({ draft, update }: StepProps) {
  const t = useTranslations("onboarding");
  const locale = useLocale();
  const [query, setQuery] = useState("");

  const names = useMemo(() => {
    const local = new Intl.DisplayNames([locale], { type: "language" });
    return LANGUAGE_CODES.map((code) => {
      let own = "";
      try {
        own = new Intl.DisplayNames([code], { type: "language" }).of(code) ?? "";
      } catch {
        own = "";
      }
      return { code, name: local.of(code) ?? code, own };
    });
  }, [locale]);

  const nameOf = (code: string) => names.find((n) => n.code === code)?.name ?? code;
  const chosen = new Set(draft.languages.map((l) => l.code));
  const q = query.trim().toLowerCase();
  const matches = names
    .filter((n) => !chosen.has(n.code))
    .filter(
      (n) =>
        !q || n.name.toLowerCase().includes(q) || n.own.toLowerCase().includes(q) || n.code === q,
    )
    .slice(0, 12);

  return (
    <div className="flex flex-col gap-5">
      {draft.languages.length > 0 && (
        <ul className="flex flex-col gap-2">
          {draft.languages.map((lang) => (
            <li
              key={lang.code}
              className="bg-surface border-border flex items-center justify-between gap-3 rounded-xl border px-4 py-2"
            >
              <span className="font-medium">{nameOf(lang.code)}</span>
              <span className="flex items-center gap-2">
                <select
                  aria-label={t("fields.languageLevel", { language: nameOf(lang.code) })}
                  value={lang.level}
                  onChange={(e) =>
                    update({
                      languages: draft.languages.map((l) =>
                        l.code === lang.code
                          ? { ...l, level: e.target.value as typeof lang.level }
                          : l,
                      ),
                    })
                  }
                  className="border-border bg-bg rounded-lg border px-2 py-1 text-sm"
                >
                  {LANGUAGE_LEVELS.map((level) => (
                    <option key={level} value={level}>
                      {t(`options.languageLevel.${level}`)}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  aria-label={t("fields.removeLanguage", { language: nameOf(lang.code) })}
                  onClick={() =>
                    update({ languages: draft.languages.filter((l) => l.code !== lang.code) })
                  }
                >
                  <X className="text-muted size-4" aria-hidden />
                </button>
              </span>
            </li>
          ))}
        </ul>
      )}
      <Section title={t("fields.addLanguage")}>
        <input
          className={inputBase}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          placeholder={t("fields.searchLanguage")}
          aria-label={t("fields.searchLanguage")}
        />
        <div className="flex flex-wrap gap-2">
          {matches.map((n) => (
            <Chip
              key={n.code}
              selected={false}
              onClick={() => {
                update({ languages: [...draft.languages, { code: n.code, level: "fluent" }] });
                setQuery("");
              }}
            >
              {n.name}
              {n.own && n.own.toLowerCase() !== n.name.toLowerCase() ? ` · ${n.own}` : ""}
            </Chip>
          ))}
          {matches.length === 0 && (
            <p className="text-muted text-sm">{t("fields.noLanguageFound")}</p>
          )}
        </div>
      </Section>
    </div>
  );
}

export function StepSituation({ draft, update }: StepProps) {
  const t = useTranslations("onboarding");
  return (
    <div className="flex flex-col gap-5">
      <Section title={t("fields.timeInCity")}>
        <SingleChoice
          options={TIME_IN_CITY}
          value={draft.timeInCity}
          onChange={(timeInCity) => update({ timeInCity })}
          label={(o) => t(`options.timeInCity.${o}`)}
        />
      </Section>
      <Section title={t("fields.reason")}>
        <SingleChoice
          options={REASONS}
          value={draft.reason}
          onChange={(reason) => update({ reason })}
          label={(o) => t(`options.reason.${o}`)}
        />
      </Section>
    </div>
  );
}

export function StepLookingFor({ draft, update }: StepProps) {
  const t = useTranslations("onboarding");
  return (
    <MultiChoice
      options={LOOKING_FOR}
      value={draft.lookingFor}
      onChange={(lookingFor) => update({ lookingFor })}
      label={(o) => t(`options.lookingFor.${o}`)}
    />
  );
}

function SearchField({ value, onChange }: { value: string; onChange: (v: string) => void }) {
  const t = useTranslations("onboarding");
  return (
    <input
      type="search"
      value={value}
      onChange={(e) => onChange(e.target.value)}
      aria-label={t("fields.tagSearch")}
      placeholder={t("fields.tagSearch")}
      className={inputBase}
    />
  );
}

const matches = (label: string, query: string) =>
  label.toLocaleLowerCase().includes(query.trim().toLocaleLowerCase());

export function StepActivities({ draft, update }: StepProps) {
  const t = useTranslations("onboarding");
  const selected = new Map(draft.activities.map((a) => [a.key, a.level]));
  const [query, setQuery] = useState("");
  const searching = query.trim() !== "";

  function toggle(key: Activity) {
    update({
      activities: selected.has(key)
        ? draft.activities.filter((a) => a.key !== key)
        : [...draft.activities, { key, level: SPORT_ACTIVITIES.includes(key) ? "beginner" : null }],
    });
  }

  // Без пошуку: популярні й уже вибрані. З пошуком: усе, що підходить.
  const shown = (key: Activity) =>
    searching
      ? matches(t(`options.activity.${key}`), query)
      : POPULAR_ACTIVITIES.includes(key) || selected.has(key);
  const groups = (Object.keys(ACTIVITY_GROUPS) as ActivityGroup[])
    .map((group) => ({ group, keys: ACTIVITY_GROUPS[group].filter(shown) }))
    .filter((g) => g.keys.length > 0);

  return (
    <div className="flex flex-col gap-5">
      <SearchField value={query} onChange={setQuery} />
      {groups.map(({ group, keys }) => (
        <Section key={group} title={`${GROUP_EMOJI[group]} ${t(`options.activityGroup.${group}`)}`}>
          <div className="flex flex-wrap gap-2">
            {keys.map((key) => (
              <Chip
                key={key}
                emoji={ACTIVITY_EMOJI[key]}
                selected={selected.has(key)}
                onClick={() => toggle(key)}
              >
                {t(`options.activity.${key}`)}
              </Chip>
            ))}
          </div>
        </Section>
      ))}
      {searching && groups.length === 0 && (
        <p className="text-muted text-sm">{t("fields.tagNoResults")}</p>
      )}
      {!searching && <p className="text-muted text-xs">{t("fields.tagSearchHint")}</p>}
      {draft.activities.some((a) => SPORT_ACTIVITIES.includes(a.key)) && (
        <Section title={t("fields.skillLevel")}>
          <ul className="flex flex-col gap-3">
            {draft.activities
              .filter((a) => SPORT_ACTIVITIES.includes(a.key))
              .map((a) => (
                <li key={a.key} className="flex flex-wrap items-center gap-2">
                  <span className="w-24 text-sm font-medium">{t(`options.activity.${a.key}`)}</span>
                  <SingleChoice
                    options={SKILL_LEVELS}
                    value={a.level}
                    onChange={(level) =>
                      update({
                        activities: draft.activities.map((x) =>
                          x.key === a.key ? { ...x, level } : x,
                        ),
                      })
                    }
                    label={(o) => t(`options.skill.${o}`)}
                  />
                </li>
              ))}
          </ul>
        </Section>
      )}
    </div>
  );
}

export function StepTopics({ draft, update }: StepProps) {
  const t = useTranslations("onboarding");
  const [query, setQuery] = useState("");
  const searching = query.trim() !== "";
  const full = draft.topics.length >= MAX_TOPICS;
  const keys = TOPICS.filter((key) =>
    searching
      ? matches(t(`options.topic.${key}`), query)
      : POPULAR_TOPICS.includes(key) || draft.topics.includes(key),
  );
  const toggle = (key: Topic) =>
    update({
      topics: draft.topics.includes(key)
        ? draft.topics.filter((x) => x !== key)
        : [...draft.topics, key],
    });

  return (
    <div className="flex flex-col gap-3">
      <SearchField value={query} onChange={setQuery} />
      <div className="flex flex-wrap gap-2">
        {keys.map((key) => {
          const on = draft.topics.includes(key);
          return (
            <Chip
              key={key}
              emoji={TOPIC_EMOJI[key]}
              selected={on}
              disabled={!on && full}
              onClick={() => toggle(key)}
            >
              {t(`options.topic.${key}`)}
            </Chip>
          );
        })}
      </div>
      {searching && keys.length === 0 && (
        <p className="text-muted text-sm">{t("fields.tagNoResults")}</p>
      )}
      <p className="text-muted text-xs">
        {t("fields.topicsCount", { count: draft.topics.length, max: MAX_TOPICS })}
        {!searching && ` · ${t("fields.tagSearchHint")}`}
      </p>
    </div>
  );
}

export function StepAvailability({ draft, update }: StepProps) {
  const t = useTranslations("onboarding");
  const has = (day: string, slot: string) =>
    draft.availability.some((a) => a.day === day && a.slot === slot);
  const toggle = (day: (typeof DAYS)[number], slot: (typeof SLOTS)[number]) =>
    update({
      availability: has(day, slot)
        ? draft.availability.filter((a) => !(a.day === day && a.slot === slot))
        : [...draft.availability, { day, slot }],
    });

  return (
    <div className="flex flex-col gap-5">
      <Section title={t("fields.availability")}>
        <div
          role="group"
          aria-label={t("fields.availability")}
          className="grid grid-cols-[auto_repeat(3,1fr)] items-center gap-2"
        >
          <span />
          {SLOTS.map((slot) => (
            <span key={slot} className="text-muted text-center text-xs font-semibold">
              {t(`options.slot.${slot}`)}
            </span>
          ))}
          {DAYS.map((day) => (
            <div key={day} className="contents">
              <span className="pr-2 text-sm font-medium">{t(`options.day.${day}`)}</span>
              {SLOTS.map((slot) => (
                <button
                  key={slot}
                  type="button"
                  aria-pressed={has(day, slot)}
                  aria-label={`${t(`options.day.${day}`)}, ${t(`options.slot.${slot}`)}`}
                  onClick={() => toggle(day, slot)}
                  className={`h-12 rounded-xl border text-lg transition-colors ${
                    has(day, slot)
                      ? "border-primary bg-primary text-primary-ink"
                      : "border-border bg-surface"
                  }`}
                >
                  {has(day, slot) ? "✓" : ""}
                </button>
              ))}
            </div>
          ))}
        </div>
      </Section>
      <Section title={t("fields.frequency")}>
        <SingleChoice
          options={FREQUENCIES}
          value={draft.frequency}
          onChange={(frequency) => update({ frequency })}
          label={(o) => t(`options.frequency.${o}`)}
        />
      </Section>
    </div>
  );
}

export function StepFormat({ draft, update }: StepProps) {
  const t = useTranslations("onboarding");
  return (
    <div className="flex flex-col gap-5">
      <Section title={t("fields.groupSize")}>
        <MultiChoice
          options={GROUP_SIZES}
          value={draft.groupSizes}
          onChange={(groupSizes) => update({ groupSizes })}
          label={(o) => t(`options.groupSize.${o}`)}
        />
      </Section>
      <Section title={t("fields.format")}>
        <SingleChoice
          options={FORMATS}
          value={draft.format}
          onChange={(format) => update({ format })}
          label={(o) => t(`options.format.${o}`)}
        />
        <p className="text-muted text-xs">{t("fields.formatHint")}</p>
      </Section>
    </div>
  );
}

const STYLE_QUESTIONS = [
  { key: "styleCalm", id: "calm" },
  { key: "styleSocial", id: "social" },
  { key: "stylePlan", id: "plan" },
] as const;

export function StepStyle({ draft, update }: StepProps) {
  const t = useTranslations("onboarding");
  return (
    <div className="flex flex-col gap-7">
      {STYLE_QUESTIONS.map(({ key, id }) => {
        const chosen = styleChoiceOf(draft[key]);
        return (
          <fieldset key={id} className="flex flex-col gap-2.5">
            <legend className={`${fieldLabel} mb-1`}>{t(`style.${id}.question`)}</legend>
            {STYLE_VALUES.map((value, index) => (
              <button
                key={value}
                type="button"
                aria-pressed={chosen === index}
                onClick={() => update({ [key]: value })}
                className={`rounded-2xl border px-4 py-3 text-left text-base font-medium transition-colors ${
                  chosen === index ? "border-primary bg-accent-soft" : "border-border bg-surface"
                }`}
              >
                {t(`style.${id}.options.${index}`)}
              </button>
            ))}
          </fieldset>
        );
      })}
      <Section title={t("fields.alcohol")}>
        <SingleChoice
          options={ALCOHOL}
          value={draft.alcohol}
          onChange={(alcohol) => update({ alcohol })}
          label={(o) => t(`options.alcohol.${o}`)}
        />
      </Section>
      <label className="flex items-start gap-3 text-sm">
        <input
          type="checkbox"
          className="mt-1 size-5 shrink-0"
          checked={draft.alcoholComfortable ?? true}
          onChange={(e) => update({ alcoholComfortable: e.target.checked })}
        />
        <span>{t("fields.alcoholComfortable")}</span>
      </label>
    </div>
  );
}

export function StepMatters({ draft, update }: StepProps) {
  const t = useTranslations("onboarding");
  return (
    <MultiChoice
      options={MATTERS}
      value={draft.matters}
      onChange={(matters) => update({ matters })}
      label={(o) => t(`options.matters.${o}`)}
      max={MAX_MATTERS}
    />
  );
}

export function StepComfort({ draft, update }: StepProps) {
  const t = useTranslations("onboarding");
  return (
    <div className="flex flex-col gap-4">
      <label className="bg-surface border-border flex items-start gap-3 rounded-xl border p-4 text-sm">
        <input type="checkbox" checked disabled className="mt-1 size-5 shrink-0" />
        <span>
          <strong>{t("fields.publicOnly")}</strong>
          <br />
          <span className="text-muted">{t("fields.publicOnlyHint")}</span>
        </span>
      </label>
      {draft.gender === "woman" && (
        <label className="flex items-start gap-3 text-sm">
          <input
            type="checkbox"
            className="mt-1 size-5 shrink-0"
            checked={draft.womenOnlyGroups}
            onChange={(e) => update({ womenOnlyGroups: e.target.checked })}
          />
          <span>{t("fields.womenOnly")}</span>
        </label>
      )}
    </div>
  );
}

export function StepAbout({ draft, update }: StepProps) {
  const t = useTranslations("onboarding");
  return (
    <div className="flex flex-col gap-5">
      <label className="flex flex-col gap-1.5">
        <span className={fieldLabel}>{t("fields.about")}</span>
        <textarea
          className={`${inputBase} min-h-24`}
          value={draft.about ?? ""}
          maxLength={ABOUT_MAX}
          placeholder={t("fields.aboutPlaceholder")}
          onChange={(e) => update({ about: e.target.value })}
        />
      </label>
      <label className="flex flex-col gap-1.5">
        <span className={fieldLabel}>{t("fields.idealEvening")}</span>
        <textarea
          className={`${inputBase} min-h-24`}
          value={draft.idealEvening ?? ""}
          maxLength={ABOUT_MAX}
          placeholder={t("fields.idealEveningPlaceholder")}
          onChange={(e) => update({ idealEvening: e.target.value })}
        />
      </label>
    </div>
  );
}
