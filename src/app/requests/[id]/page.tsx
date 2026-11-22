import { MeetupReminder } from "@/components/safety/meetup-reminder";
import Link from "next/link";
import { notFound } from "next/navigation";
import { getTranslations } from "next-intl/server";
import { ArrowLeft } from "lucide-react";
import { ReportBlock, UnblockButton } from "@/components/safety/report-block";
import { eitherBlocked } from "@/lib/safety/rules";
import { getSafetyStore } from "@/lib/safety/store";
import { ChatView } from "@/components/chat/chat-view";
import { requireOnboarded } from "@/lib/profile/guard";
import { otherParty } from "@/lib/social/rules";
import { getSocialStore } from "@/lib/social/store";
import { fetchThreadAction } from "@/lib/social/actions";

export default async function ChatPage(props: PageProps<"/requests/[id]">) {
  const { user, profile } = await requireOnboarded();
  const { id } = await props.params;
  const social = await getSocialStore();
  const request = await social.getRequest(user.id, id);
  if (!request || request.status !== "accepted") notFound();
  const t = await getTranslations("chat");
  const initialThread = async (requestId: string) => {
    const result = await fetchThreadAction(requestId);
    return result.ok
      ? {
          messages: result.messages,
          reads: result.reads,
          votes: result.votes,
          reactions: result.reactions,
        }
      : { messages: [], reads: {}, votes: {}, reactions: {} };
  };
  const otherId = otherParty(request, user.id);
  const other = await social.profileOf(otherId);
  const blocks = await (await getSafetyStore()).blocksOf(user.id);
  const blocked = eitherBlocked(blocks, user.id, otherId);
  const iBlocked = blocks.some((b) => b.blockerId === user.id && b.blockedId === otherId);

  return (
    <div className="flex flex-col gap-4">
      <header className="flex items-center gap-3">
        <Link
          href="/requests"
          aria-label={t("back")}
          className="border-border rounded-full border p-2"
        >
          <ArrowLeft className="size-5" aria-hidden />
        </Link>
        <h1 className="font-display text-2xl font-extrabold">{other?.firstName ?? "?"}</h1>
      </header>
      {blocked ? (
        <div className="bg-surface border-border flex flex-col gap-3 rounded-2xl border p-4">
          <p>{iBlocked ? t("blockedByMe") : t("blockedChat")}</p>
          {iBlocked && <UnblockButton userId={otherId} />}
        </div>
      ) : (
        <>
          <MeetupReminder />
          <ChatView
            requestId={id}
            meId={user.id}
            otherId={otherId}
            otherName={other?.firstName ?? "?"}
            myName={profile.firstName ?? "?"}
            initial={await initialThread(id)}
          />
          <ReportBlock targetType="user" targetId={otherId} blockUserId={otherId} context={id} />
        </>
      )}
    </div>
  );
}
