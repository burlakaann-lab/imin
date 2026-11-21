"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { getCurrentUser } from "@/lib/auth/session";
import { requireActive } from "@/lib/safety/guard";
import { isVerified } from "@/lib/social/verified";
import {
  createCommunity,
  joinCommunity,
  leaveCommunity,
  postMessage,
  readMessages,
  removeMember,
} from "./service";
import { getCommunitiesStore } from "./store";
import type { CommunityMessage } from "./types";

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

export type GroupMessagesResult = { ok: true; messages: CommunityMessage[] } | { ok: false };

export async function fetchGroupMessagesAction(communityId: string): Promise<GroupMessagesResult> {
  const user = await me();
  const messages = await readMessages(await deps(), { userId: user.id, communityId });
  return messages ? { ok: true, messages } : { ok: false };
}

export async function sendGroupMessageAction(
  communityId: string,
  body: string,
): Promise<GroupMessagesResult> {
  const user = await me();
  if (!isVerified(user)) return { ok: false };
  const d = await deps();
  const posted = await postMessage(d, { userId: user.id, communityId, body });
  if (!posted.ok) return { ok: false };
  const messages = await readMessages(d, { userId: user.id, communityId });
  return messages ? { ok: true, messages } : { ok: false };
}
