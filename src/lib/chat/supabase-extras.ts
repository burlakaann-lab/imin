import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import type { ChatExtrasStore } from "./extras-store";

const BUCKET = "chat-images";
const fail = (context: string, error: { message: string } | null) => {
  if (error) throw new Error(`${context}: ${error.message}`);
};

export function supabaseChatExtras(): ChatExtrasStore {
  const db = () => createSupabaseAdminClient();
  return {
    async reads(scope, scopeId) {
      const { data, error } = await db()
        .from("chat_reads")
        .select("user_id, read_at")
        .eq("scope", scope)
        .eq("scope_id", scopeId);
      fail("chat reads", error);
      return Object.fromEntries(
        (data ?? []).map((r) => [r.user_id as string, new Date(r.read_at as string).toISOString()]),
      );
    },
    async readsOfUser(scope, userId) {
      const { data, error } = await db()
        .from("chat_reads")
        .select("scope_id, read_at")
        .eq("scope", scope)
        .eq("user_id", userId);
      fail("chat reads of user", error);
      return Object.fromEntries(
        (data ?? []).map((r) => [
          r.scope_id as string,
          new Date(r.read_at as string).toISOString(),
        ]),
      );
    },
    async markRead(scope, scopeId, userId, at) {
      const { error } = await db()
        .from("chat_reads")
        .upsert({ scope, scope_id: scopeId, user_id: userId, read_at: at });
      fail("mark read", error);
    },
    async votes(messageIds) {
      if (!messageIds.length) return {};
      const { data, error } = await db()
        .from("poll_votes")
        .select("message_id, user_id, option")
        .in("message_id", messageIds);
      fail("poll votes", error);
      const out: Record<string, Record<string, number>> = {};
      for (const v of data ?? []) {
        const m = (out[v.message_id as string] ??= {});
        m[v.user_id as string] = v.option as number;
      }
      return out;
    },
    async setVote(messageId, userId, option) {
      const { error } = await db()
        .from("poll_votes")
        .upsert({ message_id: messageId, user_id: userId, option });
      fail("poll vote", error);
    },
    async reactions(messageIds) {
      if (!messageIds.length) return {};
      const { data, error } = await db()
        .from("message_reactions")
        .select("message_id, user_id, emoji")
        .in("message_id", messageIds);
      fail("reactions", error);
      const out: Record<string, Record<string, string[]>> = {};
      for (const r of data ?? []) {
        const byEmoji = (out[r.message_id as string] ??= {});
        (byEmoji[r.emoji as string] ??= []).push(r.user_id as string);
      }
      return out;
    },
    async toggleReaction(messageId, userId, emoji) {
      const admin = db();
      const { data } = await admin
        .from("message_reactions")
        .select("message_id")
        .eq("message_id", messageId)
        .eq("user_id", userId)
        .eq("emoji", emoji)
        .maybeSingle();
      const { error } = data
        ? await admin
            .from("message_reactions")
            .delete()
            .eq("message_id", messageId)
            .eq("user_id", userId)
            .eq("emoji", emoji)
        : await admin
            .from("message_reactions")
            .insert({ message_id: messageId, user_id: userId, emoji });
      fail("toggle reaction", error);
    },
    async saveImage(messageId, image) {
      const { error } = await db()
        .storage.from(BUCKET)
        .upload(messageId, image.bytes, { contentType: image.contentType, upsert: true });
      fail("chat image", error);
    },
    async readImage(messageId, contentType) {
      const file = await db().storage.from(BUCKET).download(messageId);
      if (file.error || !file.data) return null;
      return { bytes: new Uint8Array(await file.data.arrayBuffer()), contentType };
    },
  };
}
