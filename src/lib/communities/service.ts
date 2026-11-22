import { randomUUID } from "node:crypto";
import { isReaction, parseOutgoing, type OutgoingInput } from "@/lib/chat/rules";
import type { ChatExtrasStore } from "@/lib/chat/extras-store";
import type { ThreadSnapshot } from "@/lib/chat/types";
import {
  canLeave,
  canRemoveMember,
  COMMUNITY_MESSAGE_MAX,
  communityInputSchema,
  isMember,
} from "./rules";
import type { CommunitiesStore } from "./store";
import type { Community, CommunityMessage, Member } from "./types";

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

/** Повідомлення разом із фото, відповіддю чи опитуванням. Фото кладемо до запису, щоб рядок завжди мав файл. */
export async function postRichMessage(
  d: Deps & { extras: ChatExtrasStore },
  args: { userId: string; communityId: string; input: OutgoingInput },
) {
  if (!isMember(await d.store.members(args.communityId), args.userId))
    return { ok: false as const };
  const parsed = parseOutgoing(args.input, await d.store.messages(args.communityId));
  if (!parsed.ok) return { ok: false as const };
  const id = randomUUID();
  if (parsed.image) await d.extras.saveImage(id, parsed.image);
  await d.store.addMessage({
    id,
    communityId: args.communityId,
    senderId: args.userId,
    body: parsed.body,
    createdAt: nowIso(d),
    imageType: parsed.image?.contentType ?? null,
    replyTo: parsed.replyTo,
    poll: parsed.poll,
  });
  return { ok: true as const, id, body: parsed.body };
}

export async function readThread(
  d: Deps & { extras: ChatExtrasStore },
  args: { userId: string; communityId: string; members?: Member[] },
): Promise<ThreadSnapshot | null> {
  const members = args.members ?? (await d.store.members(args.communityId));
  if (!isMember(members, args.userId)) return null;
  const [messages, reads] = await Promise.all([
    d.store.messages(args.communityId),
    d.extras.reads("community", args.communityId),
  ]);
  const [votes, reactions] = await Promise.all([
    d.extras.votes(messages.filter((m) => m.poll).map((m) => m.id)),
    d.extras.reactions(messages.map((m) => m.id)),
  ]);
  return { messages, reads, votes, reactions };
}

export async function markThreadRead(
  d: Deps & { extras: ChatExtrasStore },
  args: { userId: string; communityId: string },
) {
  if (!isMember(await d.store.members(args.communityId), args.userId)) return;
  await d.extras.markRead("community", args.communityId, args.userId, nowIso(d));
}

export async function votePoll(
  d: Deps & { extras: ChatExtrasStore },
  args: { userId: string; communityId: string; messageId: string; option: number },
) {
  if (!isMember(await d.store.members(args.communityId), args.userId))
    return { ok: false as const };
  const message = await d.store.getMessage(args.messageId);
  if (!message || message.communityId !== args.communityId || !message.poll)
    return { ok: false as const };
  if (
    !Number.isInteger(args.option) ||
    args.option < 0 ||
    args.option >= message.poll.options.length
  )
    return { ok: false as const };
  await d.extras.setVote(args.messageId, args.userId, args.option);
  return { ok: true as const };
}

/** Чи є в двох людей спільна спільнота. Лише тоді вони бачать профілі одне одного. */
export async function sharesCommunity(d: Deps, a: string, b: string) {
  const [mine, theirs] = await Promise.all([
    d.store.userMemberships(a),
    d.store.userMemberships(b),
  ]);
  const ids = new Set(mine.map((m) => m.communityId));
  return theirs.some((m) => ids.has(m.communityId));
}

export async function reactToMessage(
  d: Deps & { extras: ChatExtrasStore },
  args: { userId: string; communityId: string; messageId: string; emoji: string },
) {
  if (!isReaction(args.emoji)) return { ok: false as const };
  if (!isMember(await d.store.members(args.communityId), args.userId))
    return { ok: false as const };
  const message = await d.store.getMessage(args.messageId);
  if (!message || message.communityId !== args.communityId) return { ok: false as const };
  await d.extras.toggleReaction(args.messageId, args.userId, args.emoji);
  return { ok: true as const };
}
