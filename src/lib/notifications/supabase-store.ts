import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import type { NotificationsStore } from "./store";
import { DEFAULT_PREFS, type Notification, type NotificationPrefs } from "./types";

// Сповіщення створює лише сервер (service role). Користувач через RLS читає й позначає свої.

const fail = (context: string, error: { message: string } | null) => {
  if (error) throw new Error(`${context}: ${error.message}`);
};
const iso = (v: unknown) => (v ? new Date(v as string).toISOString() : null);

const toNotification = (r: Record<string, unknown>): Notification => ({
  id: r.id as string,
  userId: r.user_id as string,
  type: r.type as Notification["type"],
  params: (r.params as Notification["params"]) ?? {},
  url: r.url as string,
  createdAt: iso(r.created_at)!,
  readAt: iso(r.read_at),
  deliverAfter: iso(r.deliver_after)!,
  pushSentAt: iso(r.push_sent_at),
  dedupeKey: (r.dedupe_key as string) ?? null,
});

export function supabaseNotificationsStore(): NotificationsStore {
  const db = () => createSupabaseAdminClient();
  return {
    async insert(n) {
      const { error } = await db().from("notifications").insert({
        id: n.id,
        user_id: n.userId,
        type: n.type,
        params: n.params,
        url: n.url,
        created_at: n.createdAt,
        deliver_after: n.deliverAfter,
        dedupe_key: n.dedupeKey,
      });
      fail("insert notification", error);
    },
    async listRecent(limit) {
      const { data, error } = await db()
        .from("notifications")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(limit);
      fail("recent notifications", error);
      return (data ?? []).map(toNotification);
    },
    async listForUser(userId, limit) {
      const { data, error } = await db()
        .from("notifications")
        .select("*")
        .eq("user_id", userId)
        .order("created_at", { ascending: false })
        .limit(limit);
      fail("list notifications", error);
      return (data ?? []).map(toNotification);
    },
    async unreadCount(userId) {
      const { count, error } = await db()
        .from("notifications")
        .select("id", { count: "exact", head: true })
        .eq("user_id", userId)
        .is("read_at", null);
      fail("unread count", error);
      return count ?? 0;
    },
    async markRead(userId, id, now) {
      const { data, error } = await db()
        .from("notifications")
        .update({ read_at: now })
        .eq("id", id)
        .eq("user_id", userId)
        .is("read_at", null)
        .select("*");
      fail("mark read", error);
      if (data && data.length > 0) return toNotification(data[0]);
      const { data: existing } = await db()
        .from("notifications")
        .select("*")
        .eq("id", id)
        .eq("user_id", userId)
        .maybeSingle();
      return existing ? toNotification(existing) : null;
    },
    async markAllRead(userId, now) {
      const { error } = await db()
        .from("notifications")
        .update({ read_at: now })
        .eq("user_id", userId)
        .is("read_at", null);
      fail("mark all read", error);
    },
    async reopen(id, patch) {
      const { data, error } = await db()
        .from("notifications")
        .update({
          params: patch.params,
          created_at: patch.createdAt,
          deliver_after: patch.deliverAfter,
          read_at: null,
          push_sent_at: null,
        })
        .eq("id", id)
        .select("*")
        .single();
      fail("reopen notification", error);
      return toNotification(data!);
    },
    async findByDedupe(userId, key) {
      const { data } = await db()
        .from("notifications")
        .select("*")
        .eq("user_id", userId)
        .eq("dedupe_key", key)
        .maybeSingle();
      return data ? toNotification(data) : null;
    },
    async deleteByDedupe(userId, key) {
      const { error } = await db()
        .from("notifications")
        .delete()
        .eq("user_id", userId)
        .eq("dedupe_key", key);
      if (error) throw new Error(`delete notification: ${error.message}`);
    },
    async markReadByUrl(userId, url, now) {
      const { error } = await db()
        .from("notifications")
        .update({ read_at: now })
        .eq("user_id", userId)
        .eq("url", url)
        .is("read_at", null);
      if (error) throw new Error(`mark read by url: ${error.message}`);
    },
    async listDue(now, limit) {
      const { data, error } = await db()
        .from("notifications")
        .select("*")
        .is("push_sent_at", null)
        .lte("deliver_after", now)
        .order("deliver_after")
        .limit(limit);
      fail("list due", error);
      return (data ?? []).map(toNotification);
    },
    async markPushSent(id, now) {
      const { error } = await db().from("notifications").update({ push_sent_at: now }).eq("id", id);
      fail("mark push sent", error);
    },
    async getPrefs(userId): Promise<NotificationPrefs> {
      const { data } = await db()
        .from("notification_prefs")
        .select("*")
        .eq("user_id", userId)
        .maybeSingle();
      if (!data) return { ...DEFAULT_PREFS, types: {} };
      return {
        types: (data.types as NotificationPrefs["types"]) ?? {},
        pushEnabled: data.push_enabled as boolean,
        emailEnabled: (data.email_enabled as boolean | undefined) ?? true,
        quietEnabled: data.quiet_enabled as boolean,
        quietStart: String(data.quiet_start).slice(0, 5),
        quietEnd: String(data.quiet_end).slice(0, 5),
      };
    },
    async savePrefs(userId, p) {
      const { error } = await db().from("notification_prefs").upsert({
        user_id: userId,
        types: p.types,
        push_enabled: p.pushEnabled,
        email_enabled: p.emailEnabled,
        quiet_enabled: p.quietEnabled,
        quiet_start: p.quietStart,
        quiet_end: p.quietEnd,
        updated_at: new Date().toISOString(),
      });
      fail("save prefs", error);
    },
    async saveSubscription(sub) {
      const { error } = await db().from("push_subscriptions").upsert({
        endpoint: sub.endpoint,
        user_id: sub.userId,
        p256dh: sub.p256dh,
        auth: sub.auth,
      });
      fail("save push subscription", error);
    },
    async listSubscriptions(userId) {
      const { data, error } = await db()
        .from("push_subscriptions")
        .select("*")
        .eq("user_id", userId);
      fail("list push subscriptions", error);
      return (data ?? []).map((r) => ({
        userId,
        endpoint: r.endpoint as string,
        p256dh: r.p256dh as string,
        auth: r.auth as string,
      }));
    },
    async deleteSubscription(endpoint) {
      const { error } = await db().from("push_subscriptions").delete().eq("endpoint", endpoint);
      fail("delete push subscription", error);
    },
    async localeOf(userId) {
      const { data } = await db().from("profiles").select("locale").eq("id", userId).maybeSingle();
      return (data?.locale as string) ?? "en";
    },
  };
}
