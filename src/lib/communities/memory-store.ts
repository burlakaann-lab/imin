import type { CommunitiesStore } from "./store";
import { SEED_COMMUNITIES } from "./seeds";
import type { Community, CommunityMessage, Member } from "./types";

export type CommunitiesData = {
  communities: Community[];
  members: Member[];
  messages: CommunityMessage[];
  names: Record<string, string>;
};

export const seededCommunitiesData = (): CommunitiesData => ({
  communities: SEED_COMMUNITIES.map((c) => ({ ...c })),
  members: [],
  messages: [],
  names: {},
});

export function memoryCommunitiesStore(
  data: CommunitiesData,
  onChange: () => Promise<void> | void = () => {},
): CommunitiesStore {
  return {
    async list() {
      return data.communities;
    },
    async get(id) {
      return data.communities.find((c) => c.id === id) ?? null;
    },
    async create(community, adminId) {
      data.communities.push(community);
      data.members.push({
        communityId: community.id,
        userId: adminId,
        role: "admin",
        joinedAt: community.createdAt,
      });
      await onChange();
    },
    async remove(id) {
      data.communities = data.communities.filter((c) => c.id !== id);
      data.members = data.members.filter((m) => m.communityId !== id);
      data.messages = data.messages.filter((m) => m.communityId !== id);
      await onChange();
    },
    async members(communityId) {
      return data.members.filter((m) => m.communityId === communityId);
    },
    async userMemberships(userId) {
      return data.members.filter((m) => m.userId === userId);
    },
    async memberCounts() {
      const counts: Record<string, number> = {};
      for (const m of data.members) counts[m.communityId] = (counts[m.communityId] ?? 0) + 1;
      return counts;
    },
    async addMember(member) {
      if (
        data.members.some((m) => m.communityId === member.communityId && m.userId === member.userId)
      )
        return "duplicate";
      data.members.push(member);
      await onChange();
      return "ok";
    },
    async removeMember(communityId, userId) {
      data.members = data.members.filter(
        (m) => !(m.communityId === communityId && m.userId === userId),
      );
      await onChange();
    },
    async messages(communityId) {
      return data.messages.filter((m) => m.communityId === communityId);
    },
    async recentMessages(communityIds, limit) {
      const ids = new Set(communityIds);
      return data.messages
        .filter((m) => ids.has(m.communityId))
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
        .slice(0, limit);
    },
    async getMessage(id) {
      return data.messages.find((m) => m.id === id) ?? null;
    },
    async addMessage(message) {
      data.messages.push(message);
      await onChange();
    },
    async firstPhotos() {
      return {};
    },
    async firstNames(ids) {
      return Object.fromEntries(ids.map((id) => [id, data.names[id] ?? "?"]));
    },
  };
}
