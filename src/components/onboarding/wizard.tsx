"use client";

import { useEffect, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useTranslations } from "next-intl";
import { AnimatePresence, motion, useReducedMotion } from "framer-motion";
import { ArrowLeft } from "lucide-react";
import { trackPixel, trackPixelCustom } from "@/components/meta-pixel";
import { saveStepAction } from "@/lib/profile/actions";
import {
  REQUIRED_STEPS,
  STEP_COUNT,
  isStepComplete,
  profileStrength,
  requiredStepsDone,
} from "@/lib/profile/steps";
import type { ProfileData } from "@/lib/profile/types";
import { ProgressRing } from "./progress-ring";
import {
  StepAbout,
  StepActivities,
  StepAvailability,
  StepBasics,
  StepComfort,
  StepDistrict,
  StepFormat,
  StepLanguages,
  StepLookingFor,
  StepMatters,
  StepSituation,
  StepStyle,
  StepTopics,
  type StepProps,
} from "./steps";

const BODIES: Record<number, (props: StepProps) => React.ReactNode> = {
  1: StepBasics,
  2: StepDistrict,
  3: StepLanguages,
  4: StepSituation,
  5: StepLookingFor,
  6: StepActivities,
  7: StepTopics,
  8: StepAvailability,
  9: StepFormat,
  10: StepStyle,
  11: StepMatters,
  12: StepComfort,
  13: StepAbout,
};

/** Що саме відправляємо на сервер для кожного кроку. */
const PAYLOAD: Record<number, (p: ProfileData) => Record<string, unknown>> = {
  1: (p) => ({
    firstName: p.firstName ?? "",
    birthDate: p.birthDate ?? "",
    gender: p.gender,
    referralSource: p.referralSource,
    // «Інше» без тексту й будь-який інший варіант не зберігають зайвого.
    referralOther: p.referralSource === "other" ? (p.referralOther ?? "") : "",
  }),
  2: (p) => ({ districts: p.districts }),
  3: (p) => ({ languages: p.languages }),
  4: (p) => ({ timeInCity: p.timeInCity, reason: p.reason }),
  5: (p) => ({ lookingFor: p.lookingFor }),
  6: (p) => ({ activities: p.activities }),
  7: (p) => ({ topics: p.topics }),
  8: (p) => ({ availability: p.availability, frequency: p.frequency }),
  9: (p) => ({ groupSizes: p.groupSizes, format: p.format }),
  10: (p) => ({
    styleCalm: p.styleCalm,
    styleSocial: p.styleSocial,
    stylePlan: p.stylePlan,
    alcohol: p.alcohol,
    alcoholComfortable: p.alcoholComfortable ?? true,
  }),
  11: (p) => ({ matters: p.matters }),
  12: (p) => ({ womenOnlyGroups: p.womenOnlyGroups }),
  13: (p) => ({ about: p.about ?? "", idealEvening: p.idealEvening ?? "" }),
};

/** Порядок екранів: спершу обовʼязкові кроки, потім необовʼязкові. Так нова людина проходить лише шість екранів. */
const OPTIONAL_STEPS = Array.from({ length: STEP_COUNT }, (_, i) => i + 1).filter(
  (s) => !REQUIRED_STEPS.includes(s),
);
const FLOW: readonly number[] = [...REQUIRED_STEPS, ...OPTIONAL_STEPS];
const LAST_REQUIRED = REQUIRED_STEPS[REQUIRED_STEPS.length - 1];

function canSubmit(step: number, draft: ProfileData) {
  if (step === 12 || step === 13) return true;
  return isStepComplete(step, draft);
}

export function Wizard({ initial, startStep }: { initial: ProfileData; startStep: number }) {
  const t = useTranslations("onboarding");
  const router = useRouter();
  const reduce = useReducedMotion();
  const [draft, setDraft] = useState(initial);
  const [step, setStep] = useState(Math.min(Math.max(startStep, 1), STEP_COUNT));
  const [direction, setDirection] = useState(1);
  const [error, setError] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  // Реєстрація будь-яким способом (пошта, телефон, Google): новий акаунт приходить до анкети з порожнім профілем.
  // Подія одна на браузер, щоб повторний вхід із недописаною анкетою її не дублював.
  useEffect(() => {
    if (isStepComplete(1, initial)) return;
    try {
      if (localStorage.getItem("imin-pixel-reg")) return;
      localStorage.setItem("imin-pixel-reg", "1");
    } catch {
      return;
    }
    trackPixel("CompleteRegistration");
  }, [initial]);

  const required = REQUIRED_STEPS.includes(step);
  const position = FLOW.indexOf(step);
  const previous = FLOW[position - 1];
  const following = FLOW[position + 1];
  // Лічильник: «Крок 3 з 6» для обовʼязкових і окремий відлік для додаткових.
  const counter = required
    ? { step: position + 1, total: REQUIRED_STEPS.length }
    : { step: position + 1 - REQUIRED_STEPS.length, total: OPTIONAL_STEPS.length };
  const Body = BODIES[step];
  const update = (patch: Partial<ProfileData>) => setDraft((d) => ({ ...d, ...patch }));

  function go(to: number) {
    setDirection(to > step ? 1 : -1);
    setError(null);
    setStep(to);
    window.scrollTo({ top: 0 });
  }

  function next() {
    setError(null);
    startTransition(async () => {
      const result = await saveStepAction(step, PAYLOAD[step](draft));
      if (!result.ok) {
        setError(result.error);
        return;
      }
      setDraft(result.profile);
      // Власні події для реклами: профіль уже потрапляє в підбір, і остання кнопка анкети.
      if (!requiredStepsDone(draft) && requiredStepsDone(result.profile))
        trackPixelCustom("ProfileReady");
      if (step === STEP_COUNT) trackPixelCustom("OnboardingComplete");
      // Після останнього обовʼязкового кроку веде в профіль, решту людина дозаповнює пізніше.
      if (step === STEP_COUNT || step === LAST_REQUIRED || following === undefined)
        router.push("/me");
      else go(following);
    });
  }

  return (
    <div className="flex flex-col gap-6">
      <header className="flex items-center gap-4">
        <ProgressRing
          value={profileStrength(draft)}
          label={t("strength", { value: profileStrength(draft) })}
        />
        <div className="min-w-0">
          <p className="text-muted text-xs font-semibold tracking-wide uppercase">
            {t("stepOf", counter)}
            {required ? ` · ${t("requiredBadge")}` : ` · ${t("optionalBadge")}`}
          </p>
          <h1 className="font-display text-2xl leading-tight font-extrabold">
            {t(`steps.${step}.title`)}
          </h1>
        </div>
      </header>

      <AnimatePresence mode="wait" initial={false} custom={direction}>
        <motion.section
          key={step}
          custom={direction}
          initial={reduce ? false : { opacity: 0, x: 24 * direction }}
          animate={{ opacity: 1, x: 0 }}
          exit={reduce ? { opacity: 0 } : { opacity: 0, x: -24 * direction }}
          transition={{ duration: reduce ? 0 : 0.18 }}
          className="flex flex-col gap-5"
        >
          <p className="text-muted text-sm">{t(`steps.${step}.hint`)}</p>
          <Body draft={draft} update={update} />
        </motion.section>
      </AnimatePresence>

      {error && (
        <p
          role="alert"
          className="bg-amber text-amber-ink rounded-xl px-4 py-3 text-sm font-medium"
        >
          {t(`errors.${error}`)}
        </p>
      )}

      <div className="flex items-center gap-3">
        {previous !== undefined && (
          <button
            type="button"
            onClick={() => go(previous)}
            className="border-border bg-surface flex items-center gap-1.5 rounded-xl border px-4 py-3 text-sm font-semibold"
          >
            <ArrowLeft className="size-4" aria-hidden />
            {t("back")}
          </button>
        )}
        <button
          type="button"
          onClick={next}
          disabled={pending || !canSubmit(step, draft)}
          className="bg-primary text-primary-ink flex-1 rounded-xl px-5 py-3 text-base font-semibold disabled:opacity-50"
        >
          {step === STEP_COUNT || step === LAST_REQUIRED ? t("finish") : t("next")}
        </button>
        {!required && following !== undefined && (
          <button
            type="button"
            onClick={() => go(following)}
            className="text-muted px-2 text-sm font-semibold underline"
          >
            {t("skip")}
          </button>
        )}
      </div>

      {requiredStepsDone(draft) && (
        <Link href="/me" className="text-primary text-center text-sm font-semibold underline">
          {t("finishLater")}
        </Link>
      )}
    </div>
  );
}
