import { randomUUID } from "node:crypto";
import {
  canLeave,
  canRemoveMember,
  COMMUNITY_MESSAGE_MAX,
  communityInputSchema,
  isMember,
} from "./rules";
import type { CommunitiesStore } from "./store";
import type { Community, CommunityMessage } from "./types";

type Deps = { store: CommunitiesStore; now?: () => Date };
const nowIso = (d: Deps) => (d.now ? d.now() : new Date()).toISOString();

export async function createCommunity(d: Deps, args: { userId: string; input: unknown }) {
  const parsed = communityInputSchema.safeParse(args.input);
  if (!parsed.success) return { ok: false as const, error: "invalid" as const };
  const community: Community = {
    id: randomUUID(),
    ...parsed.data,
    activity: parsed.data.activity as Community["activity"],
    createdBy: args.userId,
    isSeed: false,
    createdAt: nowIso(d),
  };
  await d.store.create(community, args.userId);
  return { ok: true as const, id: community.id };
}

export async function joinCommunity(d: Deps, args: { userId: string; communityId: string }) {
  if (!(await d.store.get(args.communityId))) return { ok: false as const };
  const result = await d.store.addMember({
    communityId: args.communityId,
    userId: args.userId,
    role: "member",
    joinedAt: nowIso(d),
  });
  return { ok: result === "ok" };
}

export async function leaveCommunity(d: Deps, args: { userId: string; communityId: string }) {
  const members = await d.store.members(args.communityId);
  if (!canLeave(members, args.userId)) return { ok: false as const };
  await d.store.removeMember(args.communityId, args.userId);
  return { ok: true as const };
}

export async function removeMember(
  d: Deps,
  args: { actorId: string; communityId: string; targetId: string },
) {
  const members = await d.store.members(args.communityId);
  if (!canRemoveMember(members, args.actorId, args.targetId)) return { ok: false as const };
  await d.store.removeMember(args.communityId, args.targetId);
  return { ok: true as const };
}

/** Писати й читати груповий чат можуть лише учасники. */
export async function postMessage(
  d: Deps,
  args: { userId: string; communityId: string; body: string },
) {
  const body = args.body.trim();
  if (!body || body.length > COMMUNITY_MESSAGE_MAX) return { ok: false as const };
  if (!isMember(await d.store.members(args.communityId), args.userId))
    return { ok: false as const };
  const message: CommunityMessage = {
    id: randomUUID(),
    communityId: args.communityId,
    senderId: args.userId,
    body,
    createdAt: nowIso(d),
  };
  await d.store.addMessage(message);
  return { ok: true as const };
}

export async function readMessages(d: Deps, args: { userId: string; communityId: string }) {
  if (!isMember(await d.store.members(args.communityId), args.userId)) return null;
  return d.store.messages(args.communityId);
}
