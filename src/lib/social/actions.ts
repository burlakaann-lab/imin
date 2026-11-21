"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { getCurrentUser } from "@/lib/auth/session";
import { requireActive } from "@/lib/safety/guard";
import { isEligible } from "@/lib/matching/engine";
import { eitherBlocked, messageRateExceeded } from "@/lib/safety/rules";
import { getSafetyStore } from "@/lib/safety/store";
import { notify } from "@/lib/notifications";
import { getPlan } from "@/lib/plans";
import { requiredStepsDone } from "@/lib/profile/steps";
import { getStore } from "@/lib/profile/store";
import { INTRO_MAX, MESSAGE_MAX, canSendRequest } from "./rules";
import { getSocialStore } from "./store";
import type { ChatMessage } from "./types";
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
  if (
    !requiredStepsDone(mine) ||
    !theirs ||
    !isEligible(mine, theirs) ||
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
    await social.setRequestStatus(user.id, requestId, status);
    if (status === "accepted") {
      const request = (await social.requestsOf(user.id)).find((r) => r.id === requestId);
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

export type MessagesResult = { ok: true; messages: ChatMessage[] } | { ok: false };

export async function fetchMessagesAction(requestId: string): Promise<MessagesResult> {
  const user = await me();
  try {
    return { ok: true, messages: await (await getSocialStore()).messages(user.id, requestId) };
  } catch {
    return { ok: false };
  }
}

export async function sendMessageAction(
  requestId: string,
  rawBody: string,
): Promise<MessagesResult> {
  const user = await me();
  const body = rawBody.trim();
  if (!body || body.length > MESSAGE_MAX || !isVerified(user)) return { ok: false };
  try {
    const social = await getSocialStore();
    const request = (await social.requestsOf(user.id)).find((r) => r.id === requestId);
    if (!request) return { ok: false };
    const other = request.fromId === user.id ? request.toId : request.fromId;
    const safety = await getSafetyStore();
    if (eitherBlocked(await safety.blocksOf(user.id), user.id, other)) return { ok: false };
    const sent = (await social.messages(user.id, requestId))
      .filter((m) => m.senderId === user.id)
      .map((m) => m.createdAt);
    if (messageRateExceeded(sent)) return { ok: false };
    await social.addMessage(user.id, requestId, body);
    const mine = await (await getStore()).get(user.id);
    // Одне непрочитане сповіщення на чат, щоб кожне повідомлення не дублювало push.
    await notify({
      userId: other,
      type: "chat_message",
      params: { name: mine.firstName ?? "", message: body.slice(0, 120) },
      url: `/requests/${requestId}`,
      dedupeKey: `chat:${requestId}:${user.id}`,
      coalesceWhileUnread: true,
    });
    return { ok: true, messages: await social.messages(user.id, requestId) };
  } catch {
    return { ok: false };
  }
}
