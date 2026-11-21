import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import type { SafetyStore } from "./store";
import type { AuditEntry, Block, Report } from "./types";

// Скарги, блокування й журнал пише лише сервер (service role). Клієнт через RLS читає тільки свої.

const fail = (context: string, error: { message: string } | null) => {
  if (error) throw new Error(`${context}: ${error.message}`);
};
const iso = (v: unknown) => (v ? new Date(v as string).toISOString() : null);

const toReport = (r: Record<string, unknown>): Report => ({
  id: r.id as string,
  reporterId: r.reporter_id as string,
  targetType: r.target_type as Report["targetType"],
  targetId: r.target_id as string,
  context: (r.context as string) ?? null,
  reason: r.reason as Report["reason"],
  comment: (r.comment as string) ?? "",
  status: r.status as Report["status"],
  createdAt: iso(r.created_at)!,
  resolvedAt: iso(r.resolved_at),
  resolvedBy: (r.resolved_by as string) ?? null,
});

export function supabaseSafetyStore(): SafetyStore {
  const db = () => createSupabaseAdminClient();
  return {
    async addBlock(b: Block) {
      const { error } = await db()
        .from("blocks")
        .upsert({ blocker_id: b.blockerId, blocked_id: b.blockedId, created_at: b.createdAt });
      fail("block", error);
    },
    async removeBlock(blockerId, blockedId) {
      const { error } = await db()
        .from("blocks")
        .delete()
        .eq("blocker_id", blockerId)
        .eq("blocked_id", blockedId);
      fail("unblock", error);
    },
    async blocksOf(userId) {
      const { data, error } = await db()
        .from("blocks")
        .select("*")
        .or(`blocker_id.eq.${userId},blocked_id.eq.${userId}`);
      fail("blocks", error);
      return (data ?? []).map((r) => ({
        blockerId: r.blocker_id as string,
        blockedId: r.blocked_id as string,
        createdAt: iso(r.created_at)!,
      }));
    },
    async addReport(r) {
      const { error } = await db().from("reports").insert({
        id: r.id,
        reporter_id: r.reporterId,
        target_type: r.targetType,
        target_id: r.targetId,
        context: r.context,
        reason: r.reason,
        comment: r.comment,
        created_at: r.createdAt,
      });
      fail("add report", error);
    },
    async listReports(status) {
      let q = db().from("reports").select("*").order("created_at", { ascending: false }).limit(200);
      if (status) q = q.eq("status", status);
      const { data, error } = await q;
      fail("reports", error);
      return (data ?? []).map(toReport);
    },
    async reportsBy(userId) {
      const { data, error } = await db().from("reports").select("*").eq("reporter_id", userId);
      fail("reports by", error);
      return (data ?? []).map(toReport);
    },
    async resolveReport(id, status, adminId, now) {
      const { error } = await db()
        .from("reports")
        .update({ status, resolved_by: adminId, resolved_at: now })
        .eq("id", id);
      fail("resolve report", error);
    },
    async isSuspended(userId) {
      const { data } = await db()
        .from("profiles")
        .select("suspended_at")
        .eq("id", userId)
        .maybeSingle();
      return Boolean(data?.suspended_at);
    },
    async listSuspended() {
      const { data, error } = await db()
        .from("profiles")
        .select("id")
        .not("suspended_at", "is", null);
      fail("suspended", error);
      return (data ?? []).map((r) => r.id as string);
    },
    async setSuspended(userId, suspended, now) {
      const { error } = await db()
        .from("profiles")
        .update({ suspended_at: suspended ? now : null })
        .eq("id", userId);
      fail("suspend", error);
    },
    async addAudit(e: AuditEntry) {
      const { error } = await db().from("audit_log").insert({
        id: e.id,
        actor_id: e.actorId,
        action: e.action,
        target_type: e.targetType,
        target_id: e.targetId,
        note: e.note,
        created_at: e.createdAt,
      });
      fail("audit", error);
    },
    async listAudit(limit) {
      const { data, error } = await db()
        .from("audit_log")
        .select("*")
        .order("created_at", { ascending: false })
        .limit(limit);
      fail("audit list", error);
      return (data ?? []).map((r) => ({
        id: r.id as string,
        actorId: r.actor_id as string,
        action: r.action as string,
        targetType: r.target_type as string,
        targetId: r.target_id as string,
        note: (r.note as string) ?? null,
        createdAt: iso(r.created_at)!,
      }));
    },
  };
}
