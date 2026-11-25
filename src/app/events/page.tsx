import Link from "next/link";
import { getLocale, getTranslations } from "next-intl/server";
import { Plus } from "lucide-react";
import { EventCard } from "@/components/events/event-card";
import { ACTIVITIES, DISTRICTS, LANGUAGE_CODES } from "@/config/taxonomy";
import { formatWarsaw } from "@/lib/events/time";
import { isFree, spotsLeft } from "@/lib/events/rules";
import { getEventsStore } from "@/lib/events/store";
import { isWhenFilter, matchesWhen, WHEN_FILTERS } from "@/lib/events/when";
import { nowMs } from "@/lib/events/clock";
import { getCurrentUser } from "@/lib/auth/session";
import { requireOnboarded } from "@/lib/profile/guard";

const select = "border-border bg-surface rounded-xl border px-3 py-2 text-sm";

export default async function EventsPage(props: PageProps<"/events">) {
  // Гості бачать лише платні події. Безкоштовні потребують акаунта (застава, спільноти).
  const signedIn = Boolean(await getCurrentUser());
  const profile = signedIn ? (await requireOnboarded()).profile : null;
  const params = await props.searchParams;
  const pick = (k: string) => (typeof params[k] === "string" ? (params[k] as string) : "");
  const activity = pick("activity");
  const district = pick("district");
  const price = pick("price");
  const language = pick("language");
  const when = isWhenFilter(pick("when")) ? (pick("when") as (typeof WHEN_FILTERS)[number]) : "";
  const view = signedIn && pick("view") === "mine" ? "mine" : "all";
  // Для тих, хто увійшов, спершу події за його інтересами.
  const sort = pick("sort") === "soon" || !signedIn ? "soon" : "forYou";

  const t = await getTranslations("events");
  const ot = await getTranslations("onboarding");
  const locale = await getLocale();
  const languageNames = new Intl.DisplayNames([locale], { type: "language" });
  const store = await getEventsStore();
  const now = nowMs();
  const all = (await store.listEvents()).filter(
    (e) =>
      e.status === "published" && new Date(e.startsAt).getTime() > now && (signedIn || !isFree(e)),
  );

  const mine = new Set((profile?.activities ?? []).map((a) => a.key));
  const user = signedIn ? await getCurrentUser() : null;
  const myAttendance = new Map(
    user
      ? (await store.listUserAttendees(user.id))
          .filter((a) => a.status === "joined" || a.status === "attended")
          .map((a) => [a.eventId, a.status] as const)
      : [],
  );
  const mineList = view === "mine" ? await myEvents() : [];
  async function myEvents() {
    const published = (await store.listEvents()).filter((e) => e.status === "published");
    return published
      .filter((e) => myAttendance.has(e.id) || e.hostId === user?.id)
      .sort((a, b) => a.startsAt.localeCompare(b.startsAt));
  }
  const upcomingMine = mineList.filter((e) => new Date(e.startsAt).getTime() > now);
  const pastMine = mineList.filter((e) => new Date(e.startsAt).getTime() <= now).reverse();
  const badgeOf = (e: (typeof all)[number]) =>
    e.hostId === user?.id ? "hosting" : myAttendance.has(e.id) ? "joined" : undefined;
  const events = all
    .filter((e) => !activity || e.activity === activity)
    .filter((e) => !district || e.district === district)
    .filter((e) => !language || e.language === language)
    .filter((e) => !when || matchesWhen(e.startsAt, when, now))
    .filter((e) => !price || (price === "free" ? isFree(e) : !isFree(e)))
    .sort((a, b) =>
      sort === "forYou"
        ? Number(mine.has(b.activity)) - Number(mine.has(a.activity)) ||
          a.startsAt.localeCompare(b.startsAt)
        : a.startsAt.localeCompare(b.startsAt),
    );

  const shown = view === "mine" ? mineList : events;
  const shownAttendees = await store.listAttendeesForEvents(shown.map((e) => e.id));
  const renderCard = (e: (typeof all)[number]) => (
    <EventCard
      key={e.id}
      event={e}
      whenLabel={formatWarsaw(e.startsAt, locale)}
      spotsLeft={spotsLeft(
        e,
        shownAttendees.filter((a) => a.eventId === e.id),
      )}
      match={view === "all" && mine.has(e.activity)}
      badge={badgeOf(e)}
    />
  );

  return (
    <div className="flex flex-col gap-5">
      <header className="flex items-start justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl font-extrabold">{t("title")}</h1>
          <p className="text-muted">{t("subtitle")}</p>
        </div>
        <Link
          href="/events/new"
          className="bg-primary text-primary-ink flex shrink-0 items-center gap-1.5 rounded-xl px-4 py-2.5 text-sm font-semibold"
        >
          <Plus className="size-4" aria-hidden />
          {t("create")}
        </Link>
      </header>

      {!signedIn && (
        <p className="bg-accent-soft text-accent-ink flex flex-wrap items-center gap-x-3 gap-y-1 rounded-2xl px-4 py-3 text-sm font-medium">
          {t("public.note")}
          <Link href="/signup?next=/events" className="font-bold underline">
            {t("public.signUp")}
          </Link>
          <Link href="/login?next=/events" className="font-bold underline">
            {t("public.logIn")}
          </Link>
        </p>
      )}

      <nav
        aria-label={t("when.label")}
        className="border-border flex gap-5 overflow-x-auto border-b"
      >
        {(["", ...WHEN_FILTERS] as const).map((w) => {
          const q = new URLSearchParams(
            Object.entries({ activity, district, price, language, sort, when: w }).filter(
              ([, v]) => v,
            ),
          ).toString();
          const active = w === when && view === "all";
          return (
            <Link
              key={w || "all"}
              href={q ? `/events?${q}` : "/events"}
              aria-current={active ? "page" : undefined}
              className={`-mb-px border-b-2 pb-2 text-sm font-semibold ${
                active ? "border-ink text-ink" : "text-muted border-transparent"
              }`}
            >
              {t(w ? `when.${w}` : "when.all")}
            </Link>
          );
        })}
        {signedIn && (
          <Link
            href="/events?view=mine"
            aria-current={view === "mine" ? "page" : undefined}
            className={`-mb-px border-b-2 pb-2 text-sm font-semibold whitespace-nowrap ${
              view === "mine" ? "border-ink text-ink" : "text-muted border-transparent"
            }`}
          >
            {t("mine.tab")}
          </Link>
        )}
      </nav>

      {view === "all" && (
        <form method="get" className="flex flex-wrap gap-2" aria-label={t("title")}>
          {when && <input type="hidden" name="when" value={when} />}
          <select
            name="activity"
            defaultValue={activity}
            className={select}
            aria-label={t("filters.activity")}
          >
            <option value="">
              {t("filters.activity")}: {t("filters.any")}
            </option>
            {ACTIVITIES.map((a) => (
              <option key={a} value={a}>
                {ot(`options.activity.${a}`)}
              </option>
            ))}
          </select>
          <select
            name="district"
            defaultValue={district}
            className={select}
            aria-label={t("filters.district")}
          >
            <option value="">
              {t("filters.district")}: {t("filters.any")}
            </option>
            {DISTRICTS.map((d) => (
              <option key={d} value={d}>
                {ot(`options.district.${d}`)}
              </option>
            ))}
          </select>
          <select
            name="language"
            defaultValue={language}
            className={select}
            aria-label={t("filters.language")}
          >
            <option value="">
              {t("filters.language")}: {t("filters.any")}
            </option>
            {LANGUAGE_CODES.map((c) => (
              <option key={c} value={c}>
                {languageNames.of(c) ?? c}
              </option>
            ))}
          </select>
          <select
            name="price"
            defaultValue={price}
            className={select}
            aria-label={t("filters.price")}
          >
            <option value="">
              {t("filters.price")}: {t("filters.any")}
            </option>
            <option value="free">{t("filters.free")}</option>
            <option value="paid">{t("filters.paid")}</option>
          </select>
          <select name="sort" defaultValue={sort} className={select} aria-label={t("sort.soon")}>
            <option value="soon">{t("sort.soon")}</option>
            <option value="forYou">{t("sort.forYou")}</option>
          </select>
          <button className="bg-ink text-bg rounded-xl px-4 py-2 text-sm font-semibold">OK</button>
        </form>
      )}

      {view === "mine" ? (
        mineList.length === 0 ? (
          <div className="bg-surface border-border rounded-2xl border p-6 text-center">
            <p className="font-semibold">{t("mine.empty")}</p>
            <p className="text-muted mt-1 text-sm">{t("mine.emptyHint")}</p>
          </div>
        ) : (
          <>
            <ul className="flex flex-col gap-3">{upcomingMine.map(renderCard)}</ul>
            {pastMine.length > 0 && (
              <>
                <h2 className="font-display text-lg font-bold">{t("mine.past")}</h2>
                <ul className="flex flex-col gap-3">{pastMine.map(renderCard)}</ul>
              </>
            )}
          </>
        )
      ) : events.length === 0 ? (
        <div className="bg-surface border-border rounded-2xl border p-6 text-center">
          <p className="font-semibold">{t("empty")}</p>
          <p className="text-muted mt-1 text-sm">{t("emptyHint")}</p>
        </div>
      ) : (
        <ul className="flex flex-col gap-3">{events.map(renderCard)}</ul>
      )}
    </div>
  );
}
