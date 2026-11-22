import { cache } from "react";
import { getChatExtrasStore } from "@/lib/chat/extras-store";
import { getCommunitiesStore } from "@/lib/communities/store";
import { effectiveStatus } from "@/lib/social/rules";
import { getSocialStore } from "@/lib/social/store";
import type { ChatMessage, ChatRequest } from "@/lib/social/types";
import { RECENT_LIMIT, summarize, totalUnread, type ChatSummary } from "./unread";

/** Останнє повідомлення й непрочитані для кожного прийнятого чату 1-на-1. */
export async function requestChatSummaries(
  userId: string,
  accepted: ChatRequest[],
): Promise<Map<string, ChatSummary<ChatMessage>>> {
  if (!accepted.length) return new Map();
  const [messages, reads] = await Promise.all([
    (await getSocialStore()).recentMessages(
      userId,
      accepted.map((r) => r.id),
      RECENT_LIMIT,
    ),
    (await getChatExtrasStore()).readsOfUser("request", userId),
  ]);
  return summarize(messages, (m) => m.requestId, reads, userId);
}

export type NavBadges = { requests: number; communities: number };

/** Цифри на значках навігації: нові запити плюс непрочитані повідомлення. */
export const getNavBadges = cache(async (userId: string): Promise<NavBadges> => {
  const now = new Date();
  const [requests, communities] = await Promise.all([
    (async () => {
      const all = await (await getSocialStore()).requestsOf(userId);
      const pending = all.filter(
        (r) => r.toId === userId && effectiveStatus(r, now) === "pending",
      ).length;
      const summaries = await requestChatSummaries(
        userId,
        all.filter((r) => r.status === "accepted"),
      );
      return pending + totalUnread(summaries);
    })(),
    (async () => {
      const store = await getCommunitiesStore();
      const ids = (await store.userMemberships(userId)).map((m) => m.communityId);
      if (!ids.length) return 0;
      const [messages, reads] = await Promise.all([
        store.recentMessages(ids, RECENT_LIMIT),
        (await getChatExtrasStore()).readsOfUser("community", userId),
      ]);
      return totalUnread(summarize(messages, (m) => m.communityId, reads, userId));
    })(),
  ]);
  return { requests, communities };
});
