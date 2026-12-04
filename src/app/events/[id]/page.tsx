import { depositEnabled } from "@/config/plans";
import { InviteButton } from "@/components/events/invite-button";
import { MeetupReminder } from "@/components/safety/meetup-reminder";
import { ReportBlock } from "@/components/safety/report-block";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import {
  ArrowLeft,
  CalendarDays,
  CalendarPlus,
  Clock,
  Languages,
  MapPin,
  Users,
} from "lucide-react";
import { ACTIVITY_EMOJI } from "@/config/emoji";
import { AttendeePanel, JoinPanel } from "@/components/events/join-panel";
import {
  cancelEventAction,
  markAttendanceAction,
  updateCapacityAction,
} from "@/lib/events/actions";
import { endsAtMs } from "@/lib/events/deposit";
import { formatPln } from "@/lib/events/format";
import { canSeeVenue, checkinOpen, isFree, isLiveAttendee, spotsLeft } from "@/lib/events/rules";
import { getEventsStore } from "@/lib/events/store";
import { formatWarsaw } from "@/lib/events/time";
import { nowMs } from "@/lib/events/clock";
import { getCurrentUser } from "@/lib/auth/session";
import { ReviewForm } from "@/components/events/review-form";
import { canReview, ratingSummary } from "@/lib/events/reviews";
import { getSocialStore } from "@/lib/social/store";
import { BadgeCheck, ShieldCheck } from "lucide-react";
import { requireOnboarded } from "@/lib/profile/guard";

export default async function EventPage(props: PageProps<"/events/[id]">) {
  const { id } = await props.params;
  const sp = await props.searchParams;
  const signedIn = Boolean(await getCurrentUser());
  const user = signedIn ? (await requireOnboarded()).user : null;
  const uid = user?.id ?? "";
  const store = await getEventsStore();
  const event = await store.getEvent(id);
  if (!event || (event.status === "cancelled" && event.hostId !== uid)) notFound();
  // Гість бачить лише платні події. Решта потребує входу.
  if (!signedIn && isFree(event)) redirect(`/login?next=/events/${id}`);

  const t = await getTranslations("events");
  const ot = await getTranslations("onboarding");
  const locale = await getLocale();
  const attendees = await store.listAttendees(id);
  const isHost = event.hostId === uid;
  const mine = attendees.find((a) => a.userId === uid && a.status !== "cancelled");
  const free = isFree(event);
  const deposit = depositEnabled();
  const started = new Date(event.startsAt).getTime() <= nowMs();
  const visibleVenue = canSeeVenue(event, uid, attendees);
  const languageName =
    new Intl.DisplayNames([locale], { type: "language" }).of(event.language) ?? event.language;
  const hostName = (await store.firstNames([event.hostId]))[event.hostId];
  const [hostReviews, hostCard] = await Promise.all([
    store.reviewsForHost(event.hostId),
    store.getCard(event.hostId),
  ]);
  const rating = ratingSummary(hostReviews);
  // Платні події веде лише організатор із підтвердженою карткою; для безкоштовних достатньо контактів.
  const hostVerified = free || Boolean(hostCard?.verifiedAt);
  const myAttendee = attendees.find((a) => a.userId === uid);
  const iReviewed = hostReviews.some((r) => r.eventId === id && r.authorId === uid);
  const reviewable =
    signedIn &&
    canReview(
      event,
      myAttendee,
      uid,
      hostReviews.filter((r) => r.eventId === id),
    );
  const names = isHost ? await store.firstNames(attendees.map((a) => a.userId)) : {};

  // Склад групи: лише цифри за статтю, без імен. Видно всім, щоб жінка бачила, з ким піде.
  const live = attendees.filter(isLiveAttendee);
  const social = await getSocialStore();
  const genders = await Promise.all(
    live.map(async (a) => (await social.profileOf(a.userId))?.gender),
  );
  const women = genders.filter((g) => g === "woman").length;
  const men = genders.filter((g) => g === "man").length;
  const others = live.length - women - men;
  const left = spotsLeft(event, attendees);

  const row = "text-muted flex items-center gap-2 text-sm";
  const ledger = isHost ? (await store.ledgerForHost(uid)).filter((l) => l.eventId === id) : [];
  const sum = (key: "grossGrosze" | "commissionGrosze" | "hostNetGrosze") =>
    ledger.filter((l) => l.kind !== "deposit_captured").reduce((s, l) => s + l[key], 0);

  return (
    <div className="flex flex-col gap-5">
      <Link href="/events" className="text-muted flex items-center gap-1.5 text-sm font-medium">
        <ArrowLeft className="size-4" aria-hidden />
        {t("detail.back")}
      </Link>

      {event.status === "cancelled" && (
        <p
          role="status"
          className="bg-amber text-amber-ink rounded-xl px-4 py-3 text-sm font-medium"
        >
          {t("detail.cancelledBanner")}
        </p>
      )}

      {event.imageType && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={`/api/event-images/${event.id}`}
          alt=""
          className="aspect-[16/9] w-full rounded-2xl object-cover"
        />
      )}

      <header className="flex flex-col gap-2">
        <p className="text-muted text-sm font-semibold">
          <span aria-hidden>{ACTIVITY_EMOJI[event.activity]} </span>
          {ot(`options.activity.${event.activity}`)}
        </p>
        <h1 className="font-display text-3xl leading-tight font-extrabold">{event.title}</h1>
        <span
          className={`w-fit rounded-full px-3 py-1 text-sm font-bold ${free ? "bg-mint text-mint-ink" : "bg-amber text-amber-ink"}`}
        >
          {free ? t("card.free") : t("card.price", { price: formatPln(event.priceGrosze) })}
        </span>
        {event.description && <p className="whitespace-pre-wrap">{event.description}</p>}
        {event.status === "published" && <InviteButton title={event.title} />}
      </header>

      {signedIn && !isHost && <MeetupReminder />}
      {signedIn && !isHost && <ReportBlock targetType="event" targetId={id} />}

      <ul className="flex flex-col gap-1.5">
        <li className={row}>
          <CalendarDays className="size-4" aria-hidden />
          {formatWarsaw(event.startsAt, locale)} · <Clock className="size-4" aria-hidden />
          {t("card.minutes", { min: event.durationMin })}
        </li>
        <li className={row}>
          <MapPin className="size-4" aria-hidden />
          {ot(`options.district.${event.district}`)}
          {visibleVenue ? ` · ${event.venueName}, ${event.venueAddress}` : ""}
        </li>
        {!visibleVenue && <li className="text-muted pl-6 text-xs">{t("detail.venueHidden")}</li>}
        <li className={row}>
          <Languages className="size-4" aria-hidden />
          {languageName}
        </li>
        <li className={row}>
          <Users className="size-4" aria-hidden />
          {t("card.spotsLeft", { count: spotsLeft(event, attendees) })}
        </li>
        <li className="text-muted flex items-center gap-1.5 pl-6 text-sm">
          {t("detail.host")}: {hostName}
          {hostVerified && (
            <span className="bg-mint text-mint-ink inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-bold">
              <BadgeCheck className="size-3.5" aria-hidden />
              {t("detail.verifiedHost")}
            </span>
          )}
          <span data-testid="host-rating">
            {rating.average === null
              ? t("detail.noReviews")
              : t("detail.hostRating", { average: rating.average, count: rating.count })}
          </span>
        </li>
      </ul>

      <section className="bg-surface border-border flex flex-col gap-3 rounded-2xl border p-4">
        <div className="flex items-baseline justify-between gap-2">
          <h2 className="font-display text-lg font-bold">{t("detail.whoIsGoing")}</h2>
          <span className="text-muted text-sm">
            {t("detail.goingOf", { going: live.length, capacity: event.capacity })}
          </span>
        </div>
        <div
          className="flex h-2 gap-1 overflow-hidden rounded-full"
          role="img"
          aria-label={t("detail.composition", { women, men, others, left })}
        >
          {women > 0 && <span className="bg-primary" style={{ flexGrow: women }} />}
          {men > 0 && <span className="bg-ink" style={{ flexGrow: men }} />}
          {others > 0 && <span className="bg-muted" style={{ flexGrow: others }} />}
          {left > 0 && <span className="bg-border" style={{ flexGrow: left }} />}
        </div>
        <p className="text-muted text-sm" data-testid="composition">
          {t("detail.composition", { women, men, others, left })}
        </p>
        <p className="text-mint-ink bg-mint flex items-start gap-2 rounded-xl px-3 py-2 text-sm">
          <ShieldCheck className="mt-0.5 size-4 shrink-0" aria-hidden />
          {t("detail.compositionNote")}
        </p>
      </section>

      {reviewable && <ReviewForm eventId={id} />}
      {iReviewed && (
        <p role="status" className="bg-mint text-mint-ink rounded-xl px-4 py-3 text-sm font-medium">
          {t("review.thanks")}
        </p>
      )}

      <p className="bg-surface border-border text-muted rounded-xl border px-4 py-3 text-sm">
        {free ? (deposit ? t("notes.deposit") : t("notes.free")) : t("notes.paid")}
      </p>

      {!signedIn && event.status === "published" && !started && (
        <div className="bg-surface border-border flex flex-col gap-3 rounded-2xl border p-4">
          <p className="font-semibold">{t("public.joinNeedsAccount")}</p>
          <Link
            href={`/signup?next=/events/${id}`}
            className="bg-primary text-primary-ink rounded-xl px-4 py-2.5 text-center text-sm font-semibold"
          >
            {t("public.signUp")}
          </Link>
          <Link
            href={`/login?next=/events/${id}`}
            className="text-primary text-center text-sm font-semibold underline"
          >
            {t("public.logIn")}
          </Link>
        </div>
      )}
      {signedIn && !isHost && event.status === "published" && !mine && !started && (
        <JoinPanel
          eventId={id}
          paid={!free}
          priceLabel={formatPln(event.priceGrosze)}
          hasCard={Boolean(await store.getCard(uid))}
          deposit={deposit}
        />
      )}
      {signedIn && !isHost && started && !mine && (
        <p className="text-muted text-sm">{t("detail.ended")}</p>
      )}
      {(mine || isHost) && event.status === "published" && !started && (
        <a
          href={`/api/events/${id}/calendar`}
          className="border-border flex items-center justify-center gap-2 rounded-xl border px-4 py-2.5 text-sm font-semibold"
        >
          <CalendarPlus className="size-4" aria-hidden />
          {t("detail.addToCalendar")}
        </a>
      )}
      {mine && (
        <AttendeePanel
          eventId={id}
          attendeeId={mine.id}
          status={mine.status}
          depositState={mine.depositState}
          paid={!free}
          checkinOpen={checkinOpen(event)}
        />
      )}

      {isHost && (
        <section className="flex flex-col gap-4">
          <div className="bg-surface border-border flex flex-col gap-2 rounded-2xl border p-4">
            <h2 className="font-display text-lg font-bold">{t("host.code")}</h2>
            <p className="font-mono text-3xl font-bold tracking-[0.3em]" data-testid="checkin-code">
              {event.checkinCode}
            </p>
            <p className="text-muted text-sm">{t("host.codeHint")}</p>
          </div>

          {event.status === "published" && (
            <form
              action={updateCapacityAction.bind(null, id)}
              className="bg-surface border-border flex flex-col gap-2 rounded-2xl border p-4"
            >
              <label htmlFor="capacity" className="font-display text-lg font-bold">
                {t("host.capacity")}
              </label>
              <div className="flex items-center gap-2">
                <input
                  id="capacity"
                  name="capacity"
                  type="number"
                  inputMode="numeric"
                  min={Math.max(2, attendees.filter(isLiveAttendee).length)}
                  max={100}
                  defaultValue={event.capacity}
                  className="border-border bg-bg w-24 rounded-xl border px-3 py-2"
                />
                <button className="bg-primary text-primary-ink rounded-xl px-4 py-2 text-sm font-semibold">
                  {t("host.capacitySave")}
                </button>
              </div>
              {sp.capacitySaved && (
                <p className="text-sm" role="status">
                  {t("host.capacitySaved")}
                </p>
              )}
              {sp.capacityError && (
                <p className="text-sm text-red-600" role="alert">
                  {sp.capacityError === "belowTaken"
                    ? t("host.capacityBelowTaken")
                    : t("host.capacityInvalid")}
                </p>
              )}
            </form>
          )}

          <div className="flex flex-col gap-2">
            <h2 className="font-display text-lg font-bold">{t("host.attendees")}</h2>
            {!checkinOpen(event) && event.status === "published" && (
              <p className="text-muted text-sm">{t("host.locked")}</p>
            )}
            {attendees.filter(isLiveAttendee).length === 0 && (
              <p className="text-muted text-sm">{t("host.none")}</p>
            )}
            <ul className="flex flex-col gap-2">
              {attendees.filter(isLiveAttendee).map((a) => (
                <li
                  key={a.id}
                  className="bg-surface border-border flex flex-wrap items-center gap-3 rounded-xl border px-4 py-3"
                >
                  <span className="min-w-0 flex-1 font-medium">
                    {names[a.userId]}{" "}
                    <span className="text-muted text-sm font-normal">
                      · {t(`status.${a.status}`)}
                    </span>
                  </span>
                  {a.status === "joined" && checkinOpen(event) && (
                    <span className="flex gap-2">
                      <form action={markAttendanceAction.bind(null, a.id, id, true)}>
                        <button className="bg-primary text-primary-ink rounded-lg px-3 py-1.5 text-sm font-semibold">
                          {t("host.present")}
                        </button>
                      </form>
                      <form action={markAttendanceAction.bind(null, a.id, id, false)}>
                        <button className="border-border rounded-lg border px-3 py-1.5 text-sm font-semibold">
                          {t("host.absent")}
                        </button>
                      </form>
                    </span>
                  )}
                </li>
              ))}
            </ul>
          </div>

          {!free && (
            <div className="bg-surface border-border flex flex-col gap-1 rounded-2xl border p-4 text-sm">
              <h2 className="font-display text-lg font-bold">{t("host.earnings")}</h2>
              <p>
                {t("host.gross")}: {formatPln(sum("grossGrosze"))} zł
              </p>
              <p>
                {t("host.commission")}: {formatPln(sum("commissionGrosze"))} zł
              </p>
              <p className="font-semibold">
                {t("host.net")}: {formatPln(sum("hostNetGrosze"))} zł
              </p>
              <p className="text-muted">{t("host.payoutsSoon")}</p>
            </div>
          )}

          {event.status === "published" &&
            nowMs() < endsAtMs(event.startsAt, event.durationMin) && (
              <form action={cancelEventAction.bind(null, id)} className="flex flex-col gap-1">
                <button className="border-border rounded-xl border px-4 py-2.5 text-sm font-semibold">
                  {t("host.cancelEvent")}
                </button>
                <p className="text-muted text-xs">{t("host.cancelEventHint")}</p>
              </form>
            )}
        </section>
      )}
    </div>
  );
}
