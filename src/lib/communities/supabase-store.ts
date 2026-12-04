import { hiddenDemoIds } from "@/lib/demo";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import type { CommunitiesStore } from "./store";
import type { Community, CommunityMessage, Member } from "./types";

// Як і в подіях: читаємо й пишемо через service role, а права перевіряє сервіс.
// RLS у базі лишається другою лінією захисту для прямих запитів із браузера.

type Row = Record<string, unknown>;
const fail = (context: string, error: { message: string } | null) => {
  if (error) throw new Error(`${context}: ${error.message}`);
};

const toCommunity = (r: Row): Community => ({
  id: r.id as string,
  name: r.name as string,
  description: r.description as string,
  activity: (r.activity as Community["activity"]) ?? null,
  language: r.language as string,
  createdBy: (r.created_by as string) ?? null,
  isSeed: r.is_seed as boolean,
  isPinned: r.is_pinned === true,
  createdAt: new Date(r.created_at as string).toISOString(),
});
const toMember = (r: Row): Member => ({
  communityId: r.community_id as string,
  userId: r.user_id as string,
  role: r.role as Member["role"],
  joinedAt: new Date(r.joined_at as string).toISOString(),
});

const toMessage = (r: Row): CommunityMessage => ({
  id: r.id as string,
  communityId: r.community_id as string,
  senderId: r.sender_id as string,
  body: r.body as string,
  createdAt: new Date(r.created_at as string).toISOString(),
  imageType: (r.image_type as string) ?? null,
  replyTo: (r.reply_to as string) ?? null,
  poll: (r.poll as CommunityMessage["poll"]) ?? null,
});

export function supabaseCommunitiesStore(): CommunitiesStore {
  const db = () => createSupabaseAdminClient();
  return {
    async list() {
      const { data, error } = await db().from("communities").select("*").order("created_at");
      fail("communities", error);
      return (data ?? []).map(toCommunity);
    },
    async get(id) {
      const { data } = await db().from("communities").select("*").eq("id", id).maybeSingle();
      return data ? toCommunity(data) : null;
    },
    async create(c, adminId) {
      const admin = db();
      const { data: city } = await admin
        .from("cities")
        .select("id")
        .eq("slug", "warsaw")
        .maybeSingle();
      const ins = await admin.from("communities").insert({
        id: c.id,
        city_id: city?.id ?? null,
        name: c.name,
        description: c.description,
        activity: c.activity,
        language: c.language,
        created_by: c.createdBy,
        is_seed: c.isSeed,
      });
      fail("create community", ins.error);
      const m = await admin
        .from("community_members")
        .insert({ community_id: c.id, user_id: adminId, role: "admin" });
      fail("create admin", m.error);
    },
    async remove(id) {
      const { error } = await db().from("communities").delete().eq("id", id);
      fail("remove community", error);
    },
    async members(communityId) {
      const { data, error } = await db()
        .from("community_members")
        .select("*")
        .eq("community_id", communityId);
      fail("members", error);
      const hidden = await hiddenDemoIds();
      return (data ?? []).filter((r) => !hidden.has(r.user_id as string)).map(toMember);
    },
    async userMemberships(userId) {
      const { data, error } = await db()
        .from("community_members")
        .select("*")
        .eq("user_id", userId);
      fail("memberships", error);
      return (data ?? []).map(toMember);
    },
    async memberCounts() {
      const { data, error } = await db().from("community_members").select("community_id, user_id");
      fail("counts", error);
      const hidden = await hiddenDemoIds();
      const counts: Record<string, number> = {};
      for (const r of (data ?? []).filter((r) => !hidden.has(r.user_id as string)))
        counts[r.community_id as string] = (counts[r.community_id as string] ?? 0) + 1;
      return counts;
    },
    async addMember(m) {
      const { error } = await db()
        .from("community_members")
        .insert({ community_id: m.communityId, user_id: m.userId, role: m.role });
      if (!error) return "ok";
      if (error.message.includes("duplicate")) return "duplicate";
      throw new Error(`add member: ${error.message}`);
    },
    async removeMember(communityId, userId) {
      const { error } = await db()
        .from("community_members")
        .delete()
        .eq("community_id", communityId)
        .eq("user_id", userId);
      fail("remove member", error);
    },
    async messages(communityId) {
      const { data, error } = await db()
        .from("community_messages")
        .select("*")
        .eq("community_id", communityId)
        .order("created_at");
      fail("messages", error);
      const hidden = await hiddenDemoIds();
      return (data ?? []).filter((r) => !hidden.has(r.sender_id as string)).map(toMessage);
    },
    async recentMessages(communityIds, limit) {
      if (!communityIds.length) return [];
      const { data, error } = await db()
        .from("community_messages")
        .select("*")
        .in("community_id", communityIds)
        .order("created_at", { ascending: false })
        .limit(limit);
      fail("recent messages", error);
      const hidden = await hiddenDemoIds();
      return (data ?? []).filter((r) => !hidden.has(r.sender_id as string)).map(toMessage);
    },
    async getMessage(id) {
      const { data } = await db().from("community_messages").select("*").eq("id", id).maybeSingle();
      return data ? toMessage(data) : null;
    },
    async addMessage(m) {
      const { error } = await db()
        .from("community_messages")
        .insert({
          id: m.id,
          community_id: m.communityId,
          sender_id: m.senderId,
          body: m.body,
          image_type: m.imageType ?? null,
          reply_to: m.replyTo ?? null,
          poll: m.poll ?? null,
        });
      fail("add message", error);
    },
    async firstPhotos(ids) {
      if (!ids.length) return {};
      const { data } = await db()
        .from("photos")
        .select("id, profile_id")
        .in("profile_id", ids)
        .eq("position", 0);
      return Object.fromEntries((data ?? []).map((p) => [p.profile_id as string, p.id as string]));
    },
    async firstNames(ids) {
      if (!ids.length) return {};
      const { data } = await db().from("profiles").select("id, first_name").in("id", ids);
      return Object.fromEntries(
        (data ?? []).map((p) => [p.id as string, (p.first_name as string) ?? "?"]),
      );
    },
  };
}
