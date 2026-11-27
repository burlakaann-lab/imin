import Link from "next/link";
import { redirect } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import { CheckCircle2, Circle, LayoutDashboard, ShieldCheck, Settings } from "lucide-react";
import { ProgressRing } from "@/components/onboarding/progress-ring";
import { getCurrentUser } from "@/lib/auth/session";
import {
  REQUIRED_STEPS,
  STEP_COUNT,
  isStepComplete,
  isVisibleInMatching,
  nextStep,
  profileStrength,
  requiredStepsDone,
} from "@/lib/profile/steps";
import { getStore } from "@/lib/profile/store";
import { ClaimOffer } from "@/components/premium/claim-offer";
import { FOUNDERS } from "@/config/plans";
import { formatWarsaw } from "@/lib/events/time";
import { offerState } from "@/lib/plans/offer";
import { getPlansStore } from "@/lib/plans/store";

export default async function MePage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/me");
  const profile = await (await getStore()).get(user.id);
  const t = await getTranslations("me");
  const pt = await getTranslations("premium");
  const locale = await getLocale();
  const offer = await offerState(await getPlansStore(), user.id, profile);
  const ot = await getTranslations("onboarding");
  const strength = profileStrength(profile);
  const visible = isVisibleInMatching(profile);
  const incomplete = Array.from({ length: STEP_COUNT }, (_, i) => i + 1).some(
    (s) => !isStepComplete(s, profile),
  );

  return (
    <div className="flex flex-col gap-6">
      <header className="flex items-center gap-4">
        {profile.photos[0] ? (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={`/api/photos/${profile.photos[0].id}`}
            alt=""
            className="size-20 rounded-full object-cover"
          />
        ) : (
          <div className="bg-mint text-mint-ink font-display flex size-20 items-center justify-center rounded-full text-3xl font-extrabold">
            {(profile.firstName ?? "?").slice(0, 1).toUpperCase()}
          </div>
        )}
        <div className="min-w-0">
          <h1 className="font-display truncate text-3xl font-extrabold">
            {profile.firstName ?? t("noName")}
          </h1>
          {profile.district && (
            <p className="text-muted text-sm">
              {t("district", { district: ot(`options.district.${profile.district}`) })}
            </p>
          )}
        </div>
      </header>

      {offer.status === "available" && <ClaimOffer months={FOUNDERS.premiumMonths} />}
      {offer.status === "claimed" && offer.until && (
        <p
          data-testid="offer-claimed"
          className="bg-mint text-mint-ink rounded-xl px-4 py-3 text-sm font-semibold"
        >
          {pt("claim.done", { date: formatWarsaw(offer.until, locale) })}
        </p>
      )}

      <section className="bg-surface border-border flex items-center gap-4 rounded-2xl border p-4">
        <ProgressRing value={strength} label={`${t("strength")} ${strength}%`} />
        <div className="text-sm">
          <p className="font-semibold">{t("strength")}</p>
          <p
            className={
              visible
                ? "text-mint-ink bg-mint inline-block rounded-full px-2.5 py-0.5 font-medium"
                : "text-muted"
            }
          >
            {visible ? t("visible") : t("notVisible")}
          </p>
          {!visible && (
            <p className="text-muted mt-1">
              {requiredStepsDone(profile) ? t("needPhoto") : t("needSteps")}
            </p>
          )}
        </div>
      </section>

      {incomplete && (
        <Link
          href={`/onboarding?step=${nextStep(profile)}`}
          className="bg-primary text-primary-ink rounded-xl px-5 py-3 text-center font-semibold"
        >
          {t("continueQuestionnaire")}
        </Link>
      )}

      <section className="flex flex-col gap-2">
        <h2 className="font-display text-lg font-bold">{t("steps")}</h2>
        <ul className="flex flex-col gap-1.5">
          {Array.from({ length: STEP_COUNT }, (_, i) => i + 1).map((step) => {
            const done = isStepComplete(step, profile);
            return (
              <li key={step}>
                <Link
                  href={`/onboarding?step=${step}`}
                  className="bg-surface border-border flex items-center gap-3 rounded-xl border px-4 py-3 text-sm"
                >
                  {done ? (
                    <CheckCircle2 className="text-primary size-5 shrink-0" aria-hidden />
                  ) : (
                    <Circle className="text-muted size-5 shrink-0" aria-hidden />
                  )}
                  <span className="flex-1 font-medium">{ot(`steps.${step}.title`)}</span>
                  <span className="text-muted text-xs">
                    {done
                      ? t("done")
                      : REQUIRED_STEPS.includes(step)
                        ? ot("requiredBadge")
                        : t("todo")}
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </section>

      <nav className="flex flex-col gap-2">
        <Link
          href="/host"
          className="bg-surface border-border flex items-center gap-3 rounded-xl border px-4 py-3 text-sm font-semibold"
        >
          <LayoutDashboard className="size-5" aria-hidden />
          {t("hostDashboard")}
        </Link>
        <Link
          href="/verification"
          className="bg-surface border-border flex items-center gap-3 rounded-xl border px-4 py-3 text-sm font-semibold"
        >
          <ShieldCheck className="size-5" aria-hidden />
          {t("verification")}
        </Link>
        <Link
          href="/settings"
          className="bg-surface border-border flex items-center gap-3 rounded-xl border px-4 py-3 text-sm font-semibold"
        >
          <Settings className="size-5" aria-hidden />
          {t("settings")}
        </Link>
      </nav>
    </div>
  );
}
