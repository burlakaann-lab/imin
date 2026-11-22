"use client";

import { useTranslations } from "next-intl";
import { ReportBlock } from "@/components/safety/report-block";
import type { ThreadSnapshot } from "@/lib/chat/types";
import {
  fetchThreadAction,
  markRequestReadAction,
  reactRequestAction,
  sendMessageAction,
  voteRequestPollAction,
} from "@/lib/social/actions";
import { Thread } from "./thread";

/** Чат 1-на-1: усе спільне живе в Thread, тут лише підключення до запиту. */
export function ChatView({
  requestId,
  meId,
  otherId,
  otherName,
  myName,
  initial,
}: {
  requestId: string;
  meId: string;
  otherId: string;
  otherName: string;
  myName: string;
  initial: ThreadSnapshot;
}) {
  const t = useTranslations("chat");
  return (
    <Thread
      meId={meId}
      names={{ [meId]: myName, [otherId]: otherName }}
      participantIds={[meId, otherId]}
      initial={initial}
      labels={{
        placeholder: t("placeholder"),
        send: t("send"),
        empty: t("empty"),
        failed: t("failed"),
      }}
      imageUrl={(id) => `/api/chat-images/request/${id}`}
      fetchThread={fetchThreadAction.bind(null, requestId)}
      send={sendMessageAction.bind(null, requestId)}
      vote={voteRequestPollAction.bind(null, requestId)}
      react={reactRequestAction.bind(null, requestId)}
      markRead={markRequestReadAction.bind(null, requestId)}
      realtime={{ messagesTable: "messages", messagesColumn: "request_id", scopeId: requestId }}
      extra={(m) => (
        <ReportBlock targetType="message" targetId={m.id} context={requestId} compact />
      )}
    />
  );
}
