"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { trackPixel } from "@/components/meta-pixel";
import { ArrowLeft, Check, ShieldCheck, Sparkles } from "lucide-react";
import {
  BLOCKER_PRIORITY,
  EVENINGS_PER_MONTH,
  INSIGHT_AFTER,
  QUIZ,
  type QuizQuestion,
} from "@/config/quiz";

type Step =
  | { kind: "intro" }
  | { kind: "question"; question: QuizQuestion; index: number }
  | { kind: "insight"; key: "survey" | "plan" }
  | { kind: "mirror" }
  | { kind: "offer" };

const STEPS: Step[] = [
  { kind: "intro" },
  ...QUIZ.flatMap((question, index): Step[] => {
    const insight = INSIGHT_AFTER[question.id];
    return [
      { kind: "question", question, index },
      ...(insight ? [{ kind: "insight", key: insight } as Step] : []),
    ];
  }),
  { kind: "mirror" },
  { kind: "offer" },
];

type Answers = Record<string, string[]>;

const SESSION_KEY = "imin-quiz-session";

/** Надсилає крок квізу один раз на сесію вкладки. Мітки беремо з адреси, куди прийшла людина. */
function sendQuizStep(step: string) {
  try {
    // Свої пристрої: один раз відкрити /start?internal=1, і візити більше не рахуються (?internal=0 вмикає облік).
    const flag = new URLSearchParams(window.location.search).get("internal");
    if (flag === "1") localStorage.setItem("imin-internal", "1");
    if (flag === "0") localStorage.removeItem("imin-internal");
    if (localStorage.getItem("imin-internal")) return;
    let session = sessionStorage.getItem(SESSION_KEY);
    if (!session) {
      session = crypto.randomUUID();
      sessionStorage.setItem(SESSION_KEY, session);
    }
    const sent = `${SESSION_KEY}:${step}`;
    if (sessionStorage.getItem(sent)) return;
    sessionStorage.setItem(sent, "1");
    const params = new URLSearchParams(window.location.search);
    void fetch("/api/quiz-event", {
      method: "POST",
      headers: { "content-type": "application/json" },
      keepalive: true,
      body: JSON.stringify({
        session,
        step,
        source: params.get("utm_source"),
        campaign: params.get("utm_campaign"),
        adset: params.get("utm_term"),
        ad: params.get("utm_content"),
      }),
    }).catch(() => undefined);
  } catch {
    // Без sessionStorage статистику просто не збираємо.
  }
}

export function QuizFunnel({
  spotsLeft,
  limit,
  monthPrice,
  months,
  signedIn,
}: {
  spotsLeft: number;
  limit: number;
  monthPrice: number;
  months: number;
  signedIn: boolean;
}) {
  const t = useTranslations("quiz");
  const [position, setPosition] = useState(0);
  const [answers, setAnswers] = useState<Answers>({});
  const step = STEPS[position];

  // Анонімна статистика воронки: на якому кроці квізу люди відвалюються. Особистих даних тут немає.
  const stepKey =
    step.kind === "question" ? `q:${step.question.id}` : step.kind === "insight" ? null : step.kind;
  useEffect(() => {
    if (!stepKey) return;
    sendQuizStep(stepKey);
  }, [stepKey]);

  const go = (delta: number) =>
    setPosition((p) => Math.max(0, Math.min(STEPS.length - 1, p + delta)));
  const pick = (question: QuizQuestion, option: string) => {
    if (question.type === "single") {
      setAnswers((a) => ({ ...a, [question.id]: [option] }));
      // Одиночний вибір переходить далі сам, щоб квіз проходився одним пальцем.
      setTimeout(() => go(1), 180);
      return;
    }
    setAnswers((a) => {
      const current = a[question.id] ?? [];
      return {
        ...a,
        [question.id]: current.includes(option)
          ? current.filter((x) => x !== option)
          : [...current, option],
      };
    });
  };

  const total = QUIZ.length;
  // На картках-фактах лишається номер останнього питання, а повна шкала лише в підсумку.
  const lastQuestion = STEPS.slice(0, position + 1)
    .reverse()
    .find((x): x is Extract<Step, { kind: "question" }> => x.kind === "question");
  const progress =
    step.kind === "mirror" || step.kind === "offer"
      ? total
      : lastQuestion
        ? lastQuestion.index + 1
        : 0;

  const card = "bg-surface border-border rounded-2xl border p-5";
  const primary =
    "bg-primary text-primary-ink w-full rounded-xl px-5 py-3.5 text-center text-base font-semibold disabled:opacity-50";

  return (
    <div className="flex flex-col gap-5">
      {step.kind !== "intro" && step.kind !== "offer" && (
        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => go(-1)}
            aria-label={t("back")}
            className="border-border rounded-full border p-2"
          >
            <ArrowLeft className="size-4" aria-hidden />
          </button>
          <div
            className="bg-border h-2 flex-1 overflow-hidden rounded-full"
            role="progressbar"
            aria-valuemin={0}
            aria-valuemax={total}
            aria-valuenow={progress}
            aria-label={t("progress", { current: progress, total })}
          >
            <div
              className="bg-primary h-full transition-all"
              style={{ width: `${(progress / total) * 100}%` }}
            />
          </div>
          <span className="text-muted text-xs font-semibold">
            {progress}/{total}
          </span>
        </div>
      )}

      {step.kind === "intro" && (
        <section className="flex flex-col gap-4 py-4 md:gap-6 md:py-10 [&>button]:md:w-72">
          <p className="bg-accent-soft text-accent-ink w-fit rounded-full px-3 py-1 text-xs font-bold">
            {t("intro.badge")}
          </p>
          <h1 className="font-display text-4xl leading-tight font-extrabold md:text-6xl">
            {t("intro.title")}
          </h1>
          <p className="text-muted text-lg md:max-w-xl md:text-xl">{t("intro.text")}</p>
          <button type="button" onClick={() => go(1)} className={primary}>
            {t("intro.start")}
          </button>
          <p className="text-muted text-center text-xs">{t("intro.time")}</p>
        </section>
      )}

      {step.kind === "question" && (
        <section className="flex flex-col gap-4 md:gap-6">
          <h1 className="font-display text-2xl leading-snug font-extrabold md:text-4xl">
            {t(`q.${step.question.id}.title`)}
          </h1>
          {step.question.type === "multi" && (
            <p className="text-muted -mt-2 text-sm">{t("multiHint")}</p>
          )}
          <ul className="flex flex-col gap-2.5 md:grid md:grid-cols-2 md:gap-3">
            {step.question.options.map((option) => {
              const chosen = (answers[step.question.id] ?? []).includes(option);
              return (
                <li key={option}>
                  <button
                    type="button"
                    aria-pressed={chosen}
                    onClick={() => pick(step.question, option)}
                    className={`flex w-full items-center justify-between gap-3 rounded-2xl border px-4 py-3.5 text-left text-base font-medium transition-colors ${
                      chosen ? "border-primary bg-accent-soft" : "border-border bg-surface"
                    }`}
                  >
                    {t(`q.${step.question.id}.options.${option}`)}
                    {chosen && <Check className="text-primary size-5 shrink-0" aria-hidden />}
                  </button>
                </li>
              );
            })}
          </ul>
          {step.question.type === "multi" && (
            <button
              type="button"
              disabled={(answers[step.question.id] ?? []).length === 0}
              onClick={() => go(1)}
              className={primary}
            >
              {t("next")}
            </button>
          )}
        </section>
      )}

      {step.kind === "insight" && (
        <section className={`${card} flex flex-col gap-3`}>
          <Sparkles className="text-primary size-7" aria-hidden />
          <h1 className="font-display text-2xl font-extrabold">{t(`insight.${step.key}.title`)}</h1>
          <p className="text-lg">{t(`insight.${step.key}.text`)}</p>
          <p className="text-muted text-xs">{t(`insight.${step.key}.source`)}</p>
          <button type="button" onClick={() => go(1)} className={primary}>
            {t("next")}
          </button>
        </section>
      )}

      {step.kind === "mirror" && (
        <Mirror answers={answers} onNext={() => go(1)} primary={primary} card={card} />
      )}

      {step.kind === "offer" && (
        <section className="flex flex-col gap-4">
          {spotsLeft > 0 && (
            <p className="bg-accent-soft text-accent-ink w-fit rounded-full px-3 py-1 text-xs font-bold">
              {t("offer.spots", { left: spotsLeft, limit })}
            </p>
          )}
          <h1 className="font-display text-3xl leading-tight font-extrabold md:text-5xl">
            {spotsLeft > 0 ? t("offer.title", { months }) : t("offer.titleSoldOut")}
          </h1>
          {spotsLeft > 0 ? (
            <div
              className="flex items-end gap-3"
              aria-label={t("offer.priceLabel", { old: monthPrice * months, months })}
            >
              <span className="text-muted text-2xl font-bold line-through" data-testid="old-price">
                {monthPrice * months} zł
              </span>
              <span className="font-display text-5xl font-extrabold" data-testid="new-price">
                0 zł
              </span>
              <span className="text-muted pb-1 text-sm">{t("offer.forMonths", { months })}</span>
            </div>
          ) : (
            <p className="text-muted">{t("offer.soldOutText", { price: monthPrice })}</p>
          )}
          <ul className="flex flex-col gap-2.5 md:grid md:grid-cols-2 md:gap-x-6">
            {(["events", "requests", "matches", "filters"] as const).map((perk) => (
              <li key={perk} className="flex items-start gap-2.5">
                <Check className="text-primary mt-0.5 size-5 shrink-0" aria-hidden />
                {t(`offer.perks.${perk}`)}
              </li>
            ))}
          </ul>
          {spotsLeft > 0 && (
            <p className="bg-mint text-mint-ink flex items-start gap-2 rounded-xl px-3 py-2 text-sm font-medium">
              <ShieldCheck className="mt-0.5 size-4 shrink-0" aria-hidden />
              {t("offer.noCard", { months })}
            </p>
          )}
          <Link
            href="/start/go"
            onClick={() => {
              trackPixel("Lead");
              sendQuizStep("cta");
            }}
            className={primary}
          >
            {signedIn
              ? t("offer.ctaSignedIn")
              : spotsLeft > 0
                ? t("offer.cta", { months })
                : t("offer.ctaSignUp")}
          </Link>
          <p className="text-muted text-xs">{t("offer.fine", { months })}</p>
          {!signedIn && (
            <p className="text-center text-sm">
              <Link href="/login" className="text-primary font-semibold underline">
                {t("offer.login")}
              </Link>
            </p>
          )}
        </section>
      )}
    </div>
  );
}

/** Підсумок у дзеркалі: що людина сказала про себе й чим Imin закриває її біль. */
function Mirror({
  answers,
  onNext,
  primary,
  card,
}: {
  answers: Answers;
  onNext: () => void;
  primary: string;
  card: string;
}) {
  const t = useTranslations("quiz");
  const wanted = answers.wanted?.[0] ?? "never";
  const evenings = (EVENINGS_PER_MONTH[wanted] ?? 0) * 12;
  const blockers = BLOCKER_PRIORITY.filter((b) => (answers.blockers ?? []).includes(b)).slice(0, 3);
  const interests = answers.interests ?? [];
  return (
    <section className="flex flex-col gap-4">
      <h1 className="font-display text-2xl font-extrabold md:text-4xl">{t("mirror.title")}</h1>
      <div className={card}>
        <p className="font-display text-4xl font-extrabold" data-testid="mirror-evenings">
          {evenings > 0 ? t("mirror.evenings", { count: evenings }) : t("mirror.none")}
        </p>
        <p className="text-muted mt-1 text-sm">
          {evenings > 0 ? t("mirror.eveningsText") : t("mirror.noneText")}
        </p>
      </div>
      {blockers.length > 0 && (
        <div className={`${card} flex flex-col gap-3`}>
          <p className="font-semibold">{t("mirror.solves")}</p>
          <ul className="flex flex-col gap-3">
            {blockers.map((b) => (
              <li key={b} className="text-sm">
                <span className="text-muted block line-through">{t(`mirror.pain.${b}`)}</span>
                <span className="font-medium">{t(`mirror.fix.${b}`)}</span>
              </li>
            ))}
          </ul>
        </div>
      )}
      {interests.length > 0 && (
        <div className={card}>
          <p className="mb-2 font-semibold">{t("mirror.interests")}</p>
          <ul className="flex flex-wrap gap-2">
            {interests.map((i) => (
              <li
                key={i}
                className="bg-accent-soft text-accent-ink rounded-full px-3 py-1 text-sm font-semibold"
              >
                {t(`q.interests.options.${i}`)}
              </li>
            ))}
          </ul>
        </div>
      )}
      <p className="text-lg font-semibold">{t("mirror.question")}</p>
      <button type="button" onClick={onNext} className={primary}>
        {t("mirror.cta")}
      </button>
    </section>
  );
}
