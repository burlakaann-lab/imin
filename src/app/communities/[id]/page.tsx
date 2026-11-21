import { ReportBlock } from "@/components/safety/report-block";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import { ArrowLeft, Users } from "lucide-react";
import { EventCard } from "@/components/events/event-card";
import { GroupChat } from "@/components/communities/group-chat";
import { JoinButton } from "@/components/communities/join-button";
import { leaveCommunityAction, removeMemberAction } from "@/lib/communities/actions";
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
  const community = await store.get(id);
  if (!community) notFound();

  const t = await getTranslations("communities");
  const ot = await getTranslations("onboarding");
  const locale = await getLocale();
  const members = await store.members(id);
  const member = isMember(members, user.id);
  const counts = await store.memberCounts();
  const names = member ? await store.firstNames(members.map((m) => m.userId)) : {};
  const messages = member ? await store.messages(id) : [];

  const eventsStore = await getEventsStore();
  const now = nowMs();
  const events = (await eventsStore.listEvents())
    .filter(
      (e) =>
        e.communityId === id && e.status === "published" && new Date(e.startsAt).getTime() > now,
    )
    .sort((a, b) => a.startsAt.localeCompare(b.startsAt));
  const attendees = new Map(
    await Promise.all(
      events.map(async (e) => [e.id, await eventsStore.listAttendees(e.id)] as const),
    ),
  );
  const languageName =
    new Intl.DisplayNames([locale], { type: "language" }).of(community.language) ??
    community.language;

  return (
    <div className="flex flex-col gap-6">
      <Link
        href="/communities"
        className="text-muted flex items-center gap-1.5 text-sm font-medium"
      >
        <ArrowLeft className="size-4" aria-hidden />
        {t("back")}
      </Link>

      <header className="flex flex-col gap-2">
        <h1 className="font-display text-3xl leading-tight font-extrabold">{community.name}</h1>
        <p className="text-muted flex items-center gap-1.5 text-sm">
          <Users className="size-4" aria-hidden />
          {t("members", { count: counts[id] ?? 0 })} · {languageName}
          {community.activity ? ` · ${ot(`options.activity.${community.activity}`)}` : ""}
        </p>
        <p>{community.description}</p>
      </header>

      {community.createdBy !== user.id && <ReportBlock targetType="community" targetId={id} />}

      {!member && <JoinButton communityId={id} />}
      {member && canLeave(members, user.id) && (
        <form action={leaveCommunityAction.bind(null, id)}>
          <button className="border-border rounded-xl border px-4 py-2.5 text-sm font-semibold">
            {t("leave")}
          </button>
        </form>
      )}

      {member && (
        <>
          <section className="flex flex-col gap-2">
            <h2 className="font-display text-lg font-bold">{t("chat.title")}</h2>
            <GroupChat communityId={id} meId={user.id} names={names} initial={messages} />
          </section>

          <section className="flex flex-col gap-2">
            <div className="flex items-center justify-between gap-3">
              <h2 className="font-display text-lg font-bold">{t("events")}</h2>
              <Link
                href={`/events/new?community=${id}`}
                className="text-primary text-sm font-semibold underline"
              >
                {t("createEvent")}
              </Link>
            </div>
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
          </section>

          <section className="flex flex-col gap-2">
            <h2 className="font-display text-lg font-bold">{t("membersTitle")}</h2>
            <ul className="flex flex-col gap-2">
              {members.map((m) => (
                <li
                  key={m.userId}
                  className="bg-surface border-border flex items-center justify-between gap-3 rounded-xl border px-4 py-2.5"
                >
                  <span className="font-medium">
                    {names[m.userId]}
                    {m.role === "admin" && (
                      <span className="text-muted ml-2 text-xs font-semibold">{t("admin")}</span>
                    )}
                  </span>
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
            {isAdmin(members, user.id) && <p className="text-muted text-xs">{t("adminHint")}</p>}
          </section>
        </>
      )}
    </div>
  );
}
