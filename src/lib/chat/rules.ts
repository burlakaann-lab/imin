import { splitEventLink } from "./event-link";
import { sniffImageType } from "@/lib/profile/image";
import type { ChatImage, Poll, ThreadMessage, ThreadSnapshot } from "./types";

export const MESSAGE_MAX = 1000;
export const POLL_QUESTION_MAX = 200;
export const POLL_OPTION_MAX = 80;
export const POLL_MIN_OPTIONS = 2;
export const POLL_MAX_OPTIONS = 6;

/** Реакції, які можна поставити. Інші сервер відхиляє. */
export const REACTIONS = ["👍", "❤️", "😂", "😮", "🙏", "🔥"] as const;
export const isReaction = (emoji: string) => (REACTIONS as readonly string[]).includes(emoji);

export type OutgoingInput = {
  body: string;
  replyTo?: string | null;
  poll?: Poll | null;
  image?: ChatImage | null;
};

export type ParsedOutgoing =
  | { ok: true; body: string; replyTo: string | null; poll: Poll | null; image: ChatImage | null }
  | { ok: false };

/** Перевіряє вихідне повідомлення: текст, фото або опитування, і відповідь на наявне повідомлення. */
export function parseOutgoing(
  input: OutgoingInput,
  existing: Pick<ThreadMessage, "id">[],
): ParsedOutgoing {
  const body = input.body.trim();
  if (body.length > MESSAGE_MAX) return { ok: false };
  const replyTo = input.replyTo || null;
  if (replyTo && !existing.some((m) => m.id === replyTo)) return { ok: false };

  if (input.poll) {
    const question = input.poll.question.trim();
    const options = input.poll.options.map((o) => o.trim()).filter(Boolean);
    if (
      question.length < 3 ||
      question.length > POLL_QUESTION_MAX ||
      options.length < POLL_MIN_OPTIONS ||
      options.length > POLL_MAX_OPTIONS ||
      options.some((o) => o.length > POLL_OPTION_MAX) ||
      new Set(options.map((o) => o.toLowerCase())).size !== options.length
    )
      return { ok: false };
    return { ok: true, body: question, replyTo, poll: { question, options }, image: null };
  }

  if (input.image) {
    if (!sniffImageType(input.image.bytes)) return { ok: false };
    return { ok: true, body, replyTo, poll: null, image: input.image };
  }
  if (!body) return { ok: false };
  return { ok: true, body, replyTo, poll: null, image: null };
}

/** Хто з інших прочитав повідомлення: ті, хто відкривав чат після його надсилання. */
export function readers(
  snapshot: Pick<ThreadSnapshot, "reads">,
  message: Pick<ThreadMessage, "senderId" | "createdAt">,
  participantIds: string[],
): string[] {
  return participantIds.filter(
    (id) =>
      id !== message.senderId &&
      snapshot.reads[id] !== undefined &&
      snapshot.reads[id] >= message.createdAt,
  );
}

/** Короткий текст для сповіщень і цитат. */
export function previewOf(m: Pick<ThreadMessage, "body" | "imageType" | "poll">): string {
  if (m.poll) return `📊 ${m.poll.question}`;
  if (m.imageType) return m.body ? `📷 ${m.body}` : "📷";
  const { text, eventId } = splitEventLink(m.body);
  return eventId ? `📅 ${text}`.trim() : m.body;
}

/** Початок id вступного повідомлення з запиту: його не можна цитувати чи ставити реакції. */
export const INTRO_PREFIX = "intro:";
