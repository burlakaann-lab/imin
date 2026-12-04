"use client";

import { useTranslations } from "next-intl";
import { Thread } from "@/components/chat/thread";
import {
  fetchGroupThreadAction,
  markGroupReadAction,
  reactGroupAction,
  sendGroupMessageAction,
  voteGroupPollAction,
} from "@/lib/communities/actions";
import type { ThreadSnapshot } from "@/lib/chat/types";

export function GroupChat({
  communityId,
  meId,
  names,
  photos,
  memberIds,
  initial,
  shareEvents,
}: {
  communityId: string;
  meId: string;
  names: Record<string, string>;
  photos: Record<string, string>;
  memberIds: string[];
  initial: ThreadSnapshot;
  shareEvents: { id: string; title: string; whenLabel: string }[];
}) {
  const t = useTranslations("communities.chat");
  return (
    <Thread
      meId={meId}
      names={names}
      photos={photos}
      participantIds={memberIds}
      initial={initial}
      shareEvents={shareEvents}
      labels={{
        placeholder: t("placeholder"),
        send: t("send"),
        empty: t("empty"),
        failed: t("failed"),
      }}
      imageUrl={(id) => `/api/chat-images/community/${id}`}
      fetchThread={fetchGroupThreadAction.bind(null, communityId)}
      send={sendGroupMessageAction.bind(null, communityId)}
      vote={voteGroupPollAction.bind(null, communityId)}
      react={reactGroupAction.bind(null, communityId)}
      markRead={markGroupReadAction.bind(null, communityId)}
      realtime={{
        messagesTable: "community_messages",
        messagesColumn: "community_id",
        scopeId: communityId,
      }}
    />
  );
}
