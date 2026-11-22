import type { ThreadMessage } from "./types";

export type ChatTail = Pick<
  ThreadMessage,
  "senderId" | "createdAt" | "body" | "imageType" | "poll"
>;

export type ChatSummary<M extends ChatTail> = { last: M; unread: number };

/** Верхня межа, щоб лічильник не ріс безкінечно і запит лишався малим. */
export const RECENT_LIMIT = 300;

/**
 * Останнє повідомлення й кількість непрочитаних для кожного чату.
 * `messages` прийшли від нових до старих; непрочитане означає: чуже й пізніше за останнє відкриття чату.
 */
export function summarize<M extends ChatTail>(
  messages: M[],
  chatIdOf: (m: M) => string,
  reads: Record<string, string>,
  meId: string,
): Map<string, ChatSummary<M>> {
  const out = new Map<string, ChatSummary<M>>();
  for (const m of messages) {
    const id = chatIdOf(m);
    const entry = out.get(id) ?? { last: m, unread: 0 };
    if (m.senderId !== meId && m.createdAt > (reads[id] ?? "")) entry.unread += 1;
    out.set(id, entry);
  }
  return out;
}

export const totalUnread = <M extends ChatTail>(summaries: Map<string, ChatSummary<M>>) =>
  [...summaries.values()].reduce((sum, s) => sum + s.unread, 0);
