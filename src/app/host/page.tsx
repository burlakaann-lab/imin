import Link from "next/link";
import { getLocale, getTranslations } from "next-intl/server";
import { BadgeCheck, Plus } from "lucide-react";
import { formatPln } from "@/lib/events/format";
import { nowMs } from "@/lib/events/clock";
import { ratingSummary } from "@/lib/events/reviews";
import { hostStats } from "@/lib/events/host-stats";
import { getEventsStore } from "@/lib/events/store";
import { formatWarsaw } from "@/lib/events/time";
import { requireOnboarded } from "@/lib/profile/guard";
import { isVerified } from "@/lib/social/verified";

const percent = (v: number | null) => (v === null ? "–" : `${Math.round(v * 100)}%`);

/** Кабінет організатора: лише для верифікованих. Показує продажі, відвідуваність і найближчі події. */
export default async function HostDashboard() {
  const { user, profile } = await requireOnboarded();
  const t = await getTranslations("host");
  const locale = await getLocale();

  if (!isVerified(user)) {
    return (
      <div className="flex flex-col gap-4">
        <h1 className="font-display text-3xl font-extrabold">{t("title")}</h1>
        <p className="bg-amber text-amber-ink rounded-xl px-4 py-3 text-sm">
          {t("needVerified")}{" "}
          <Link href="/verification" className="font-semibold underline">
            {t("verifyCta")}
          </Link>
        </p>
      </div>
    );
  }

  const store = await getEventsStore();
  const events = (await store.listEvents()).filter((e) => e.hostId === user.id);
  const [attendees, ledger, reviews, card] = await Promise.all([
    store.listAttendeesForEvents(events.map((e) => e.id)),
    store.ledgerForHost(user.id),
    store.reviewsForHost(user.id),
    store.getCard(user.id),
  ]);
  const rating = ratingSummary(reviews);
  const authors = await store.firstNames([...new Set(reviews.slice(0, 5).map((r) => r.authorId))]);
  const { stats, upcoming } = hostStats(events, attendees, ledger, nowMs());

  const tiles = [
    { label: t("tickets"), value: String(stats.ticketsSold), hint: t("last30") },
    { label: t("revenue"), value: `${formatPln(stats.netGrosze)} zł`, hint: t("afterFee") },
    {
      label: t("attendance"),
      value: percent(stats.attendanceRate),
      hint: t("noShow", { value: percent(stats.noShowRate) }),
    },
    { label: t("repeat"), value: percent(stats.repeatRate), hint: t("repeatHint") },
    {
      label: t("rating"),
      value: rating.average === null ? "–" : `★ ${rating.average}`,
      hint: t("reviewsCount", { count: rating.count }),
    },
  ];

  return (
    <div className="flex flex-col gap-6">
      <header className="flex items-start justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl font-extrabold">{t("title")}</h1>
          <p className="text-muted flex items-center gap-1.5 text-sm">
            {profile.firstName}
            <span className="bg-mint text-mint-ink inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-bold">
              <BadgeCheck className="size-3.5" aria-hidden />
              {t("verified")}
            </span>
          </p>
        </div>
        <Link
          href="/events/new"
          className="bg-primary text-primary-ink flex shrink-0 items-center gap-1.5 rounded-xl px-4 py-2.5 text-sm font-semibold"
        >
          <Plus className="size-4" aria-hidden />
          {t("create")}
        </Link>
      </header>

      {card?.verifiedAt ? (
        <p className="bg-mint text-mint-ink rounded-xl px-4 py-3 text-sm font-medium">
          {t("cardVerified", { brand: card.brand, last4: card.last4 })}
        </p>
      ) : (
        <p className="bg-amber text-amber-ink rounded-xl px-4 py-3 text-sm">
          {t("cardNeeded")}{" "}
          <Link href="/host/verify" className="font-semibold underline">
            {t("cardCta")}
          </Link>
        </p>
      )}

      <ul className="grid grid-cols-2 gap-3">
        {tiles.map((x) => (
          <li key={x.label} className="bg-surface border-border rounded-2xl border p-4">
            <p className="text-muted text-sm font-medium">{x.label}</p>
            <p className="font-display mt-1 text-3xl font-extrabold">{x.value}</p>
            <p className="text-mint-ink bg-mint mt-1 inline-block rounded-full px-2 py-0.5 text-xs font-semibold">
              {x.hint}
            </p>
          </li>
        ))}
      </ul>

      <section className="flex flex-col gap-3">
        <h2 className="font-display text-xl font-bold">{t("upcoming")}</h2>
        {upcoming.length === 0 ? (
          <p className="bg-surface border-border text-muted rounded-2xl border p-4 text-sm">
            {t("none")}
          </p>
        ) : (
          <ul className="flex flex-col gap-2">
            {upcoming.map(({ event, sold, netGrosze, state }) => (
              <li key={event.id}>
                <Link
                  href={`/events/${event.id}`}
                  className="bg-surface border-border flex flex-col gap-2 rounded-2xl border p-4"
                >
                  <div className="flex items-start justify-between gap-3">
                    <div className="min-w-0">
                      <p className="truncate font-semibold">{event.title}</p>
                      <p className="text-muted text-sm">{formatWarsaw(event.startsAt, locale)}</p>
                    </div>
                    <span
                      className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-bold ${
                        state === "soldOut"
                          ? "bg-ink text-bg"
                          : state === "low"
                            ? "bg-accent-soft text-accent-ink"
                            : "bg-mint text-mint-ink"
                      }`}
                    >
                      {t(`state.${state}`)}
                    </span>
                  </div>
                  <div className="flex items-center gap-3">
                    <div
                      className="bg-border h-2 flex-1 overflow-hidden rounded-full"
                      role="img"
                      aria-label={t("soldOf", { sold, capacity: event.capacity })}
                    >
                      <div
                        className="bg-primary h-full"
                        style={{ width: `${Math.min(100, (sold / event.capacity) * 100)}%` }}
                      />
                    </div>
                    <span className="text-sm font-semibold">
                      {sold}/{event.capacity}
                    </span>
                    <span className="text-muted text-sm">{formatPln(netGrosze)} zł</span>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section className="flex flex-col gap-3">
        <h2 className="font-display text-xl font-bold">{t("reviews")}</h2>
        {reviews.length === 0 ? (
          <p className="text-muted text-sm">{t("noReviews")}</p>
        ) : (
          <ul className="flex flex-col gap-2">
            {reviews.slice(0, 5).map((r) => (
              <li key={r.id} className="bg-surface border-border rounded-2xl border p-4 text-sm">
                <p className="font-semibold">
                  {"★".repeat(r.rating)}
                  <span className="text-muted font-normal"> · {authors[r.authorId] ?? "?"}</span>
                </p>
                {r.comment && <p className="mt-1 break-words">{r.comment}</p>}
              </li>
            ))}
          </ul>
        )}
      </section>

      <p className="text-muted text-xs">{t("note")}</p>
    </div>
  );
}
