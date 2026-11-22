import { MeetupReminder } from "@/components/safety/meetup-reminder";
import { ReportBlock } from "@/components/safety/report-block";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import { ArrowLeft, CalendarDays, Clock, Languages, MapPin, Users } from "lucide-react";
import { ACTIVITY_EMOJI } from "@/config/emoji";
import { AttendeePanel, JoinPanel } from "@/components/events/join-panel";
import { cancelEventAction, markAttendanceAction } from "@/lib/events/actions";
import { endsAtMs } from "@/lib/events/deposit";
import { formatPln } from "@/lib/events/format";
import { canSeeVenue, checkinOpen, isFree, isLiveAttendee, spotsLeft } from "@/lib/events/rules";
import { getEventsStore } from "@/lib/events/store";
import { formatWarsaw } from "@/lib/events/time";
import { nowMs } from "@/lib/events/clock";
import { getCurrentUser } from "@/lib/auth/session";
import { requireOnboarded } from "@/lib/profile/guard";

export default async function EventPage(props: PageProps<"/events/[id]">) {
  const { id } = await props.params;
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
  const started = new Date(event.startsAt).getTime() <= nowMs();
  const visibleVenue = canSeeVenue(event, uid, attendees);
  const languageName =
    new Intl.DisplayNames([locale], { type: "language" }).of(event.language) ?? event.language;
  const hostName = (await store.firstNames([event.hostId]))[event.hostId];
  const names = isHost ? await store.firstNames(attendees.map((a) => a.userId)) : {};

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
        <li className="text-muted pl-6 text-sm">
          {t("detail.host")}: {hostName}
        </li>
      </ul>

      {event.description && <p className="whitespace-pre-wrap">{event.description}</p>}

      <p className="bg-surface border-border text-muted rounded-xl border px-4 py-3 text-sm">
        {free ? t("notes.deposit") : t("notes.paid")}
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
        />
      )}
      {signedIn && !isHost && started && !mine && (
        <p className="text-muted text-sm">{t("detail.ended")}</p>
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
