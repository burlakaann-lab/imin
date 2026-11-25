import Link from "next/link";
import { getLocale, getTranslations } from "next-intl/server";
import { ArrowRight, CalendarDays, Coffee, MapPin, Sparkles, Users } from "lucide-react";
import { InstallPrompt } from "@/components/install-prompt";
import { getCurrentUser } from "@/lib/auth/session";
import { nowMs } from "@/lib/events/clock";
import { formatWarsaw } from "@/lib/events/time";
import { getEventsStore } from "@/lib/events/store";
import { effectivePlan, founderSpotsLeft } from "@/lib/plans/rules";
import { getPlansStore } from "@/lib/plans/store";

const WEEK = 7 * 24 * 3600_000;

export default async function Home() {
  const t = await getTranslations("home");
  const ot = await getTranslations("onboarding");
  const locale = await getLocale();
  const user = await getCurrentUser();
  let premium = false;
  let left = 200;
  let upcoming: Awaited<ReturnType<Awaited<ReturnType<typeof getEventsStore>>["listEvents"]>> = [];
  if (user) {
    const plans = await getPlansStore();
    premium = effectivePlan(await plans.getAccount(user.id)) === "premium";
    left = founderSpotsLeft(await plans.registeredCount());
    const now = nowMs();
    upcoming = (await (await getEventsStore()).listEvents())
      .filter(
        (e) =>
          e.status === "published" &&
          new Date(e.startsAt).getTime() > now &&
          new Date(e.startsAt).getTime() < now + WEEK,
      )
      .sort((a, b) => a.startsAt.localeCompare(b.startsAt))
      .slice(0, 3);
  }

  return (
    <div className="flex flex-col gap-7">
      {user && <InstallPrompt />}
      <section className="rise bg-primary text-primary-ink relative overflow-hidden rounded-[2rem] px-6 py-8 md:px-10 md:py-12">
        <div
          aria-hidden
          className="absolute -top-10 -right-10 size-48 rounded-full bg-white/15 blur-2xl"
        />
        <div
          aria-hidden
          className="absolute -bottom-16 left-10 size-40 rounded-full bg-white/10 blur-2xl"
        />
        <Users aria-hidden className="absolute top-6 right-6 size-14 rotate-12 text-white/20" />
        <Coffee
          aria-hidden
          className="absolute right-20 bottom-6 size-10 -rotate-12 text-white/20"
        />
        <div className="relative flex flex-col gap-3">
          <p className="w-fit rounded-full bg-white/20 px-3 py-1 text-xs font-semibold backdrop-blur">
            {t("secondary")}
          </p>
          <h1 className="font-display text-4xl leading-[1.02] font-extrabold tracking-tight md:text-6xl">
            {t("headline")}
          </h1>
          <p className="max-w-md text-lg text-white/90">{t("subline")}</p>
          <p className="max-w-md text-sm font-semibold text-white/80">{t("nameMeaning")}</p>
          <Link
            href="/discover"
            className="mt-2 inline-flex w-fit items-center gap-2 rounded-full bg-white px-6 py-3 text-base font-bold text-[#8f2a5f] shadow-lg transition-transform hover:scale-[1.03] active:scale-[0.98]"
          >
            <Sparkles aria-hidden className="size-5" />
            {t("findSomeone")}
          </Link>
        </div>
      </section>

      {!premium && left > 0 && (
        <aside
          className="rise bg-accent-soft text-accent-ink flex items-start gap-3 rounded-2xl px-5 py-4 text-sm font-medium"
          style={{ animationDelay: "0.08s" }}
        >
          <Sparkles aria-hidden className="mt-0.5 size-5 shrink-0" />
          {t("foundersBanner", { left })}
        </aside>
      )}

      <section
        aria-labelledby="events-soon"
        className="rise flex flex-col gap-3"
        style={{ animationDelay: "0.14s" }}
      >
        <div className="flex items-end justify-between">
          <h2 id="events-soon" className="font-display text-2xl font-bold">
            {t("eventsToday")}
          </h2>
          <Link
            href="/events"
            className="text-primary inline-flex items-center gap-1 text-sm font-semibold"
          >
            {t("allEvents")}
            <ArrowRight aria-hidden className="size-4" />
          </Link>
        </div>
        {upcoming.length === 0 ? (
          <p className="border-border text-muted rounded-2xl border border-dashed p-5 text-sm">
            {t("eventsEmpty")}
          </p>
        ) : (
          <ul className="flex flex-col gap-3">
            {upcoming.map((e) => (
              <li key={e.id} className="bg-surface border-border rounded-2xl border">
                <Link href={`/events/${e.id}`} className="flex items-center gap-4 p-4">
                  <span className="bg-accent-soft text-accent-ink flex size-12 shrink-0 items-center justify-center rounded-2xl">
                    <CalendarDays aria-hidden className="size-6" />
                  </span>
                  <span className="min-w-0">
                    <span className="block truncate font-semibold">{e.title}</span>
                    <span className="text-muted flex items-center gap-1 text-sm">
                      {formatWarsaw(e.startsAt, locale)}
                      <MapPin aria-hidden className="ml-1 size-3.5" />
                      {ot(`options.district.${e.district}`)}
                    </span>
                  </span>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <Link
        href="/premium"
        className="rise bg-surface border-border hover:border-primary text-ink flex items-center justify-between rounded-2xl border px-5 py-4 font-semibold shadow-sm transition-colors"
        style={{ animationDelay: "0.2s" }}
      >
        {premium ? t("premiumActive") : t("upgrade")}
        <ArrowRight aria-hidden className="text-primary size-5" />
      </Link>
    </div>
  );
}
