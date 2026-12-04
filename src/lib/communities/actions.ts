"use server";

import { redirect } from "next/navigation";
import { getLocale } from "next-intl/server";
import { revalidatePath } from "next/cache";
import { getCurrentUser } from "@/lib/auth/session";
import { getChatExtrasStore } from "@/lib/chat/extras-store";
import { MESSAGE_MAX } from "@/lib/chat/rules";
import type { Poll, ThreadResult } from "@/lib/chat/types";
import { MAX_PHOTO_BYTES, sniffImageType } from "@/lib/profile/image";
import { requireActive } from "@/lib/safety/guard";
import { isVerified } from "@/lib/social/verified";
import {
  createCommunity,
  joinCommunity,
  leaveCommunity,
  markThreadRead,
  postRichMessage,
  reactToMessage,
  readThread,
  removeMember,
  votePoll,
} from "./service";
import { withEventPreviews } from "./event-previews";
import { getCommunitiesStore } from "./store";

async function me() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  await requireActive(user);
  return user;
}

const deps = async () => ({ store: await getCommunitiesStore() });

export type CreateCommunityState = {
  error?: "invalid" | "notVerified" | "failed";
  values?: Record<string, string>;
};

export async function createCommunityAction(
  _prev: CreateCommunityState,
  formData: FormData,
): Promise<CreateCommunityState> {
  const user = await me();
  const values = Object.fromEntries(
    [...formData.entries()].filter(([, v]) => typeof v === "string"),
  ) as Record<string, string>;
  if (!isVerified(user)) return { error: "notVerified", values };
  let id: string;
  try {
    const result = await createCommunity(await deps(), { userId: user.id, input: values });
    if (!result.ok) return { error: "invalid", values };
    id = result.id;
  } catch {
    return { error: "failed", values };
  }
  revalidatePath("/communities");
  redirect(`/communities/${id}`);
}

export async function joinCommunityAction(
  communityId: string,
): Promise<{ ok: boolean; error?: "notVerified" }> {
  const user = await me();
  if (!isVerified(user)) return { ok: false, error: "notVerified" };
  const result = await joinCommunity(await deps(), { userId: user.id, communityId });
  revalidatePath(`/communities/${communityId}`);
  revalidatePath("/communities");
  return { ok: result.ok };
}

export async function leaveCommunityAction(communityId: string) {
  const user = await me();
  await leaveCommunity(await deps(), { userId: user.id, communityId });
  revalidatePath(`/communities/${communityId}`);
  revalidatePath("/communities");
}

export async function removeMemberAction(communityId: string, targetId: string) {
  const user = await me();
  await removeMember(await deps(), { actorId: user.id, communityId, targetId });
  revalidatePath(`/communities/${communityId}`);
}

const threadDeps = async () => ({
  store: await getCommunitiesStore(),
  extras: await getChatExtrasStore(),
});

async function snapshot(userId: string, communityId: string): Promise<ThreadResult> {
  const result = await readThread(await threadDeps(), { userId, communityId });
  return result
    ? { ok: true, ...(await withEventPreviews(result, await getLocale())) }
    : { ok: false };
}

export async function fetchGroupThreadAction(communityId: string): Promise<ThreadResult> {
  const user = await me();
  return snapshot(user.id, communityId);
}

export async function markGroupReadAction(communityId: string): Promise<void> {
  const user = await me();
  await markThreadRead(await threadDeps(), { userId: user.id, communityId });
}

/** Текст, фото, відповідь на повідомлення чи опитування приходять однією формою. */
export async function sendGroupMessageAction(
  communityId: string,
  formData: FormData,
): Promise<ThreadResult> {
  const user = await me();
  if (!isVerified(user)) return { ok: false };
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
  if (typeof rawPoll === "string" && rawPoll) {
    try {
      poll = JSON.parse(rawPoll) as Poll;
    } catch {
      return { ok: false };
    }
  }
  const body = String(formData.get("body") ?? "").slice(0, MESSAGE_MAX + 1);
  const posted = await postRichMessage(await threadDeps(), {
    userId: user.id,
    communityId,
    input: { body, replyTo: String(formData.get("replyTo") ?? "") || null, poll, image },
  });
  if (!posted.ok) return { ok: false };
  return snapshot(user.id, communityId);
}

export async function voteGroupPollAction(
  communityId: string,
  messageId: string,
  option: number,
): Promise<ThreadResult> {
  const user = await me();
  const voted = await votePoll(await threadDeps(), {
    userId: user.id,
    communityId,
    messageId,
    option,
  });
  if (!voted.ok) return { ok: false };
  return snapshot(user.id, communityId);
}

export async function reactGroupAction(
  communityId: string,
  messageId: string,
  emoji: string,
): Promise<ThreadResult> {
  const user = await me();
  const done = await reactToMessage(await threadDeps(), {
    userId: user.id,
    communityId,
    messageId,
    emoji,
  });
  if (!done.ok) return { ok: false };
  return snapshot(user.id, communityId);
}
