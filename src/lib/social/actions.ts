"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { randomUUID } from "node:crypto";
import { getCurrentUser } from "@/lib/auth/session";
import { getChatExtrasStore } from "@/lib/chat/extras-store";
import { INTRO_PREFIX, isReaction, parseOutgoing, previewOf } from "@/lib/chat/rules";
import type { Poll, ThreadMessage, ThreadResult } from "@/lib/chat/types";
import { MAX_PHOTO_BYTES, sniffImageType } from "@/lib/profile/image";
import { requireActive } from "@/lib/safety/guard";
import { sharesCommunity } from "@/lib/communities/service";
import { getCommunitiesStore } from "@/lib/communities/store";
import { isEligible } from "@/lib/matching/engine";
import { eitherBlocked, messageRateExceeded } from "@/lib/safety/rules";
import { getSafetyStore } from "@/lib/safety/store";
import { notify } from "@/lib/notifications";
import { getNotificationsStore } from "@/lib/notifications/store";
import { getPlan } from "@/lib/plans";
import { requiredStepsDone } from "@/lib/profile/steps";
import { getStore } from "@/lib/profile/store";
import { INTRO_MAX, MESSAGE_MAX, canSendRequest } from "./rules";
import { getSocialStore } from "./store";
import { isVerified } from "./verified";

export type SendRequestResult =
  | { ok: true; requestId: string }
  | {
      ok: false;
      error:
        "empty" | "tooLong" | "notVerified" | "notAllowed" | "limit" | "exists" | "self" | "failed";
    };

async function me() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  await requireActive(user);
  return user;
}

export async function sendRequestAction(
  targetId: string,
  rawMessage: string,
): Promise<SendRequestResult> {
  const user = await me();
  const message = rawMessage.trim();
  if (!message) return { ok: false, error: "empty" };
  if (message.length > INTRO_MAX) return { ok: false, error: "tooLong" };
  if (!isVerified(user)) return { ok: false, error: "notVerified" };

  const social = await getSocialStore();
  const [mine, theirs, plan, requests] = await Promise.all([
    (await getStore()).get(user.id),
    social.profileOf(targetId),
    getPlan(user.id),
    social.requestsOf(user.id),
  ]);
  const safety = await getSafetyStore();
  const shared = await sharesCommunity({ store: await getCommunitiesStore() }, user.id, targetId);
  if (
    !requiredStepsDone(mine) ||
    !theirs ||
    !isEligible(mine, theirs, { sharedCommunity: shared }) ||
    eitherBlocked(await safety.blocksOf(user.id), user.id, targetId) ||
    (await safety.isSuspended(targetId))
  )
    return { ok: false, error: "notAllowed" };

  const check = canSendRequest(requests, user.id, targetId, plan);
  if (check !== "ok") return { ok: false, error: check };

  try {
    const request = await social.createRequest(user.id, targetId, message);
    await notify({
      userId: targetId,
      type: "request_received",
      params: { name: mine.firstName ?? "", message: message.slice(0, 120) },
      url: "/requests",
      dedupeKey: `request:${request.id}`,
    });
    revalidatePath("/requests");
    return { ok: true, requestId: request.id };
  } catch (e) {
    // Тригер і унікальний індекс у базі теж стережуть ліміт і дублікати.
    const text = e instanceof Error ? e.message : "";
    if (text.includes("limit")) return { ok: false, error: "limit" };
    if (text.includes("duplicate") || text.includes("requests_one_open_pair"))
      return { ok: false, error: "exists" };
    return { ok: false, error: "failed" };
  }
}

export async function answerRequestAction(
  requestId: string,
  status: "accepted" | "declined" | "cancelled",
) {
  const user = await me();
  try {
    const social = await getSocialStore();
    const request = (await social.requestsOf(user.id)).find((r) => r.id === requestId);
    await social.setRequestStatus(user.id, requestId, status);
    // Скасований чи відхилений запит зникає й зі сповіщень, а прийнятий там вже прочитаний.
    if (request) {
      const notifications = await getNotificationsStore();
      if (status === "accepted")
        await notifications.markReadByUrl(user.id, "/requests", new Date().toISOString());
      else await notifications.deleteByDedupe(request.toId, `request:${requestId}`);
    }
    if (status === "accepted") {
      if (request) {
        const mine = await (await getStore()).get(user.id);
        await notify({
          userId: request.fromId,
          type: "request_accepted",
          params: { name: mine.firstName ?? "" },
          url: `/requests/${requestId}`,
          dedupeKey: `accepted:${requestId}`,
        });
      }
    }
  } catch {
    // Прострочений чи вже закритий запит: сторінка просто перемалюється з актуальним станом.
  }
  revalidatePath("/requests");
  if (status === "accepted") redirect(`/requests/${requestId}`);
}

/** Відкритий чат, у якому людина бере участь, і друга сторона. */
async function openChat(userId: string, requestId: string) {
  const social = await getSocialStore();
  const request = (await social.requestsOf(userId)).find((r) => r.id === requestId);
  if (!request || request.status !== "accepted") return null;
  return { social, request, other: request.fromId === userId ? request.toId : request.fromId };
}

async function threadOf(userId: string, requestId: string): Promise<ThreadResult> {
  const chat = await openChat(userId, requestId);
  if (!chat) return { ok: false };
  const extras = await getChatExtrasStore();
  // Вступне повідомлення із запиту стає першим у чаті. У базі воно лишається в запиті.
  const intro: ThreadMessage = {
    id: `${INTRO_PREFIX}${requestId}`,
    senderId: chat.request.fromId,
    body: chat.request.message,
    createdAt: chat.request.createdAt,
  };
  const messages = [intro, ...(await chat.social.messages(userId, requestId))];
  const [reads, votes, reactions] = await Promise.all([
    extras.reads("request", requestId),
    extras.votes(messages.filter((m) => m.poll).map((m) => m.id)),
    extras.reactions(messages.filter((m) => m !== intro).map((m) => m.id)),
  ]);
  return { ok: true, messages, reads, votes, reactions };
}

export async function fetchThreadAction(requestId: string): Promise<ThreadResult> {
  const user = await me();
  try {
    return await threadOf(user.id, requestId);
  } catch {
    return { ok: false };
  }
}

export async function markRequestReadAction(requestId: string): Promise<void> {
  const user = await me();
  if (!(await openChat(user.id, requestId))) return;
  const now = new Date().toISOString();
  await (await getChatExtrasStore()).markRead("request", requestId, user.id, now);
  // Людина вже у чаті, тож сповіщення про нього більше не «нові».
  await (
    await getNotificationsStore()
  )
    .markReadByUrl(user.id, `/requests/${requestId}`, now)
    .catch(() => {});
}

/** Текст, фото, відповідь на повідомлення чи опитування приходять однією формою. */
export async function sendMessageAction(
  requestId: string,
  formData: FormData,
): Promise<ThreadResult> {
  const user = await me();
  if (!isVerified(user)) return { ok: false };
  try {
    const chat = await openChat(user.id, requestId);
    if (!chat) return { ok: false };
    const { social, other } = chat;
    const safety = await getSafetyStore();
    if (eitherBlocked(await safety.blocksOf(user.id), user.id, other)) return { ok: false };

    const file = formData.get("image");
    let image = null;
    if (file instanceof File && file.size > 0) {
      if (file.size > MAX_PHOTO_BYTES) return { ok: false };
      const bytes = new Uint8Array(await file.arrayBuffer());
      const contentType = sniffImageType(bytes);
      if (!contentType) return { ok: false };
      image = { bytes, contentType };
    }
    let poll: Poll | null = null;
    const rawPoll = formData.get("poll");
    if (typeof rawPoll === "string" && rawPoll) poll = JSON.parse(rawPoll) as Poll;

    const history = await social.messages(user.id, requestId);
    const parsed = parseOutgoing(
      {
        body: String(formData.get("body") ?? "").slice(0, MESSAGE_MAX + 1),
        replyTo: String(formData.get("replyTo") ?? "") || null,
        poll,
        image,
      },
      history,
    );
    if (!parsed.ok) return { ok: false };
    const sent = history.filter((m) => m.senderId === user.id).map((m) => m.createdAt);
    if (messageRateExceeded(sent)) return { ok: false };

    const id = randomUUID();
    if (parsed.image) await (await getChatExtrasStore()).saveImage(id, parsed.image);
    const message = await social.addMessage(user.id, requestId, parsed.body, {
      id,
      imageType: parsed.image?.contentType ?? null,
      replyTo: parsed.replyTo,
      poll: parsed.poll,
    });
    const mine = await (await getStore()).get(user.id);
    // Одне непрочитане сповіщення на чат, щоб кожне повідомлення не дублювало push.
    await notify({
      userId: other,
      type: "chat_message",
      params: { name: mine.firstName ?? "", message: previewOf(message).slice(0, 120) },
      url: `/requests/${requestId}`,
      dedupeKey: `chat:${requestId}:${user.id}`,
      coalesceWhileUnread: true,
    });
    return await threadOf(user.id, requestId);
  } catch {
    return { ok: false };
  }
}

export async function voteRequestPollAction(
  requestId: string,
  messageId: string,
  option: number,
): Promise<ThreadResult> {
  const user = await me();
  try {
    const chat = await openChat(user.id, requestId);
    const message = chat ? await chat.social.messageById(messageId) : null;
    if (
      !chat ||
      !message ||
      message.requestId !== requestId ||
      !message.poll ||
      !Number.isInteger(option) ||
      option < 0 ||
      option >= message.poll.options.length
    )
      return { ok: false };
    await (await getChatExtrasStore()).setVote(messageId, user.id, option);
    return await threadOf(user.id, requestId);
  } catch {
    return { ok: false };
  }
}

export async function reactRequestAction(
  requestId: string,
  messageId: string,
  emoji: string,
): Promise<ThreadResult> {
  const user = await me();
  try {
    const chat = await openChat(user.id, requestId);
    const message = chat ? await chat.social.messageById(messageId) : null;
    if (!chat || !message || message.requestId !== requestId || !isReaction(emoji))
      return { ok: false };
    await (await getChatExtrasStore()).toggleReaction(messageId, user.id, emoji);
    return await threadOf(user.id, requestId);
  } catch {
    return { ok: false };
  }
}
