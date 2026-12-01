import { hiddenDemoIds } from "@/lib/demo";
import { loadProfile } from "@/lib/profile/supabase-store";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import type { SocialStore } from "./store";
import type { ChatMessage, ChatRequest } from "./types";

type RequestRow = {
  id: string;
  from_id: string;
  to_id: string;
  message: string;
  status: ChatRequest["status"];
  created_at: string;
};
type MessageRow = {
  id: string;
  request_id: string;
  sender_id: string;
  body: string;
  created_at: string;
  image_type?: string | null;
  reply_to?: string | null;
  poll?: ChatMessage["poll"];
};

const toRequest = (r: RequestRow): ChatRequest => ({
  id: r.id,
  fromId: r.from_id,
  toId: r.to_id,
  message: r.message,
  status: r.status,
  createdAt: r.created_at,
});
const toMessage = (m: MessageRow): ChatMessage => ({
  id: m.id,
  requestId: m.request_id,
  senderId: m.sender_id,
  body: m.body,
  createdAt: m.created_at,
  imageType: m.image_type ?? null,
  replyTo: m.reply_to ?? null,
  poll: m.poll ?? null,
});

function fail(context: string, error: { message: string } | null) {
  if (error) throw new Error(`${context}: ${error.message}`);
}

export function supabaseSocialStore(): SocialStore {
  return {
    async candidates(viewerId) {
      // Чужі профілі закриті RLS, тому читаємо через service role. Віддаємо лише тих, хто заповнив анкету.
      const admin = createSupabaseAdminClient();
      const { data, error } = await admin
        .from("profiles")
        .select("id")
        .neq("id", viewerId)
        .not("first_name", "is", null)
        .not("district", "is", null)
        .limit(500);
      fail("candidates", error);
      const hidden = await hiddenDemoIds();
      return Promise.all(
        (data ?? [])
          .filter(({ id }) => !hidden.has(id as string))
          .map(async ({ id }) => ({
            id: id as string,
            profile: await loadProfile(admin, id as string),
          })),
      );
    },
    async profileOf(id) {
      const admin = createSupabaseAdminClient();
      const { data } = await admin.from("profiles").select("id").eq("id", id).maybeSingle();
      return data ? loadProfile(admin, id) : null;
    },
    async requestsOf(userId) {
      const supabase = await createSupabaseServerClient();
      const { data, error } = await supabase
        .from("requests")
        .select("*")
        .or(`from_id.eq.${userId},to_id.eq.${userId}`)
        .order("created_at", { ascending: false });
      fail("requests", error);
      return (data as RequestRow[]).map(toRequest);
    },
    async getRequest(userId, requestId) {
      const supabase = await createSupabaseServerClient();
      const { data } = await supabase
        .from("requests")
        .select("*")
        .eq("id", requestId)
        .maybeSingle();
      const row = data as RequestRow | null;
      return row && (row.from_id === userId || row.to_id === userId) ? toRequest(row) : null;
    },
    async createRequest(fromId, toId, message) {
      const supabase = await createSupabaseServerClient();
      const { data, error } = await supabase
        .from("requests")
        .insert({ from_id: fromId, to_id: toId, message })
        .select("*")
        .single();
      fail("create request", error);
      return toRequest(data as RequestRow);
    },
    async setRequestStatus(_userId, requestId, status) {
      const supabase = await createSupabaseServerClient();
      const { error } = await supabase.from("requests").update({ status }).eq("id", requestId);
      fail("update request", error);
    },
    async messages(_userId, requestId) {
      const supabase = await createSupabaseServerClient();
      const { data, error } = await supabase
        .from("messages")
        .select("*")
        .eq("request_id", requestId)
        .order("created_at");
      fail("messages", error);
      return (data as MessageRow[]).map(toMessage);
    },
    async recentMessages(_userId, requestIds, limit) {
      if (!requestIds.length) return [];
      const supabase = await createSupabaseServerClient();
      const { data, error } = await supabase
        .from("messages")
        .select("*")
        .in("request_id", requestIds)
        .order("created_at", { ascending: false })
        .limit(limit);
      fail("recent messages", error);
      return (data as MessageRow[]).map(toMessage);
    },
    async messageById(id) {
      const { data } = await createSupabaseAdminClient()
        .from("messages")
        .select("*")
        .eq("id", id)
        .maybeSingle();
      return data ? toMessage(data as MessageRow) : null;
    },
    async addMessage(userId, requestId, body, extras) {
      const supabase = await createSupabaseServerClient();
      const { data, error } = await supabase
        .from("messages")
        .insert({
          ...(extras?.id ? { id: extras.id } : {}),
          request_id: requestId,
          sender_id: userId,
          body,
          image_type: extras?.imageType ?? null,
          reply_to: extras?.replyTo ?? null,
          poll: extras?.poll ?? null,
        })
        .select("*")
        .single();
      fail("send message", error);
      return toMessage(data as MessageRow);
    },
    async photoOwner(photoId) {
      const admin = createSupabaseAdminClient();
      const { data } = await admin
        .from("photos")
        .select("profile_id")
        .eq("id", photoId)
        .maybeSingle();
      return (data?.profile_id as string | undefined) ?? null;
    },
  };
}
