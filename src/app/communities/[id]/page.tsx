import { ReportBlock } from "@/components/safety/report-block";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import { ArrowLeft, Users } from "lucide-react";
import { EventCard } from "@/components/events/event-card";
import { Avatar } from "@/components/requests/avatar";
import { CommunityTabs } from "@/components/communities/community-tabs";
import { GroupChat } from "@/components/communities/group-chat";
import { JoinButton } from "@/components/communities/join-button";
import { getChatExtrasStore } from "@/lib/chat/extras-store";
import { leaveCommunityAction, removeMemberAction } from "@/lib/communities/actions";
import { withEventPreviews } from "@/lib/communities/event-previews";
import { readThread } from "@/lib/communities/service";
import { canLeave, canRemoveMember, isAdmin, isMember } from "@/lib/communities/rules";
import { getCommunitiesStore } from "@/lib/communities/store";
import { nowMs } from "@/lib/events/clock";
import { spotsLeft } from "@/lib/events/rules";
import { getEventsStore } from "@/lib/events/store";
import { formatWarsaw } from "@/lib/events/time";
import { requireOnboarded } from "@/lib/profile/guard";

export default async function CommunityPage(props: PageProps<"/communities/[id]">) {
  const { user } = await requireOnboarded();
  const { id } = await props.params;
  const store = await getCommunitiesStore();
  const eventsStore = await getEventsStore();
  const extras = await getChatExtrasStore();

  // Незалежні запити йдуть разом: кожен окремий похід у базу коштує десятки мілісекунд.
  const [community, members, communityEvents] = await Promise.all([
    store.get(id),
    store.members(id),
    eventsStore.listEventsByCommunity(id),
  ]);
  if (!community) notFound();
  const member = isMember(members, user.id);

  const locale = await getLocale();
  const [t, ot, names, photos, thread] = await Promise.all([
    getTranslations("communities"),
    getTranslations("onboarding"),
    member
      ? store.firstNames(members.map((m) => m.userId))
      : Promise.resolve<Record<string, string>>({}),
    member
      ? store.firstPhotos(members.map((m) => m.userId))
      : Promise.resolve<Record<string, string>>({}),
    member
      ? readThread({ store, extras }, { userId: user.id, communityId: id, members }).then((snap) =>
          snap ? withEventPreviews(snap, locale) : null,
        )
      : Promise.resolve(null),
  ]);

  const now = nowMs();
  const events = communityEvents
    .filter((e) => e.status === "published" && new Date(e.startsAt).getTime() > now)
    .sort((a, b) => a.startsAt.localeCompare(b.startsAt));
  const allAttendees = member
    ? await eventsStore.listAttendeesForEvents(events.map((e) => e.id))
    : [];
  const attendees = new Map(
    events.map((e) => [e.id, allAttendees.filter((a) => a.eventId === e.id)] as const),
  );
  const languageName =
    new Intl.DisplayNames([locale], { type: "language" }).of(community.language) ??
    community.language;

  const membersPanel = (
    <>
      <ul className="flex flex-col gap-2">
        {members.map((m) => (
          <li
            key={m.userId}
            className="border-border flex items-center justify-between gap-3 rounded-xl border px-3 py-2"
          >
            <Link
              href={m.userId === user.id ? "/me" : `/people/${m.userId}`}
              className="flex min-w-0 items-center gap-3 font-medium underline-offset-2 hover:underline"
            >
              <Avatar
                name={names[m.userId] ?? "?"}
                photoId={photos[m.userId] ?? null}
                size="size-10"
              />
              <span>
                {names[m.userId]}
                {m.userId === user.id && (
                  <span className="text-muted ml-2 text-xs font-semibold">{t("you")}</span>
                )}
                {m.role === "admin" && (
                  <span className="text-muted ml-2 text-xs font-semibold">{t("admin")}</span>
                )}
              </span>
            </Link>
            {canRemoveMember(members, user.id, m.userId) && (
              <form action={removeMemberAction.bind(null, id, m.userId)}>
                <button className="border-border rounded-lg border px-3 py-1 text-sm font-semibold">
                  {t("remove")}
                </button>
              </form>
            )}
          </li>
        ))}
      </ul>
      <p className="text-muted text-xs">{t("tapForProfile")}</p>
      {isAdmin(members, user.id) && <p className="text-muted text-xs">{t("adminHint")}</p>}
    </>
  );

  const meetupsPanel = (
    <>
      <Link
        href={`/events/new?community=${id}`}
        className="bg-primary text-primary-ink rounded-xl px-4 py-2.5 text-center text-sm font-semibold"
      >
        {t("createEvent")}
      </Link>
      {events.length === 0 ? (
        <p className="text-muted text-sm">{t("noEvents")}</p>
      ) : (
        <ul className="flex flex-col gap-3">
          {events.map((e) => (
            <EventCard
              key={e.id}
              event={e}
              whenLabel={formatWarsaw(e.startsAt, locale)}
              spotsLeft={spotsLeft(e, attendees.get(e.id) ?? [])}
            />
          ))}
        </ul>
      )}
    </>
  );

  const aboutPanel = (
    <>
      <p>{community.description}</p>
      <p className="text-muted text-sm">
        {languageName}
        {community.activity ? ` · ${ot(`options.activity.${community.activity}`)}` : ""}
      </p>
      {canLeave(members, user.id) && (
        <form action={leaveCommunityAction.bind(null, id)}>
          <button className="border-border rounded-xl border px-4 py-2.5 text-sm font-semibold">
            {t("leave")}
          </button>
        </form>
      )}
      {community.createdBy !== user.id && <ReportBlock targetType="community" targetId={id} />}
    </>
  );

  return (
    <div className="flex flex-col gap-3">
      <header className="flex flex-col gap-1">
        <div className="flex items-center gap-2">
          <Link
            href="/communities"
            aria-label={t("back")}
            title={t("back")}
            className="text-muted -ml-1 shrink-0 rounded-full p-1"
          >
            <ArrowLeft className="size-5" aria-hidden />
          </Link>
          <h1 className="font-display line-clamp-2 min-w-0 text-xl leading-tight font-extrabold">
            {community.name}
          </h1>
        </div>
        {!member && (
          <p className="text-muted flex items-center gap-1.5 text-sm">
            <Users className="size-4" aria-hidden />
            {t("members", { count: members.length })} · {languageName}
            {community.activity ? ` · ${ot(`options.activity.${community.activity}`)}` : ""}
          </p>
        )}
      </header>

      {!member && (
        <>
          <p>{community.description}</p>
          <JoinButton communityId={id} />
        </>
      )}

      {member && (
        <>
          <CommunityTabs
            tabs={[
              {
                key: "members",
                label: `👥 ${t("members", { count: members.length })}`,
                panel: membersPanel,
              },
              {
                key: "meetups",
                label: `📅 ${t("meetupsTab", { count: events.length })}`,
                panel: meetupsPanel,
              },
              { key: "about", label: `ℹ️ ${t("aboutTab")}`, panel: aboutPanel },
            ]}
          />
          <h2 className="sr-only">{t("chat.title")}</h2>
          <GroupChat
            communityId={id}
            meId={user.id}
            names={names}
            photos={photos}
            memberIds={members.map((m) => m.userId)}
            initial={thread ?? { messages: [], reads: {}, votes: {}, reactions: {} }}
            shareEvents={events.map((e) => ({
              id: e.id,
              title: e.title,
              whenLabel: formatWarsaw(e.startsAt, locale),
            }))}
          />
        </>
      )}
    </div>
  );
}
