import { randomUUID } from "node:crypto";
import { canReport } from "./rules";
import type { SafetyStore } from "./store";
import { REPORT_REASONS, REPORT_TARGETS, type ReportReason, type ReportTarget } from "./types";

type Deps = { store: SafetyStore; now?: () => Date };
const nowOf = (d: Deps) => (d.now ? d.now() : new Date());

export async function blockUser(d: Deps, blockerId: string, blockedId: string) {
  if (blockerId === blockedId) return { ok: false as const };
  await d.store.addBlock({ blockerId, blockedId, createdAt: nowOf(d).toISOString() });
  return { ok: true as const };
}

export type ReportResult =
  { ok: true } | { ok: false; error: "invalid" | "self" | "tooLong" | "limit" | "duplicate" };

export async function fileReport(
  d: Deps,
  input: {
    reporterId: string;
    targetType: string;
    targetId: string;
    reason: string;
    comment: string;
    context?: string | null;
  },
): Promise<ReportResult> {
  const comment = input.comment.trim();
  if (
    !REPORT_TARGETS.includes(input.targetType as ReportTarget) ||
    !REPORT_REASONS.includes(input.reason as ReportReason) ||
    !input.targetId
  )
    return { ok: false, error: "invalid" };

  const now = nowOf(d);
  const check = canReport(await d.store.reportsBy(input.reporterId), { ...input, comment }, now);
  if (check !== "ok") return { ok: false, error: check };

  await d.store.addReport({
    id: randomUUID(),
    reporterId: input.reporterId,
    targetType: input.targetType as ReportTarget,
    targetId: input.targetId,
    context: input.context ?? null,
    reason: input.reason as ReportReason,
    comment,
    status: "open",
    createdAt: now.toISOString(),
    resolvedAt: null,
    resolvedBy: null,
  });
  return { ok: true };
}

/** Кожна дія адміністратора лишає слід у журналі. */
export async function audit(
  d: Deps,
  actorId: string,
  action: string,
  targetType: string,
  targetId: string,
  note?: string,
) {
  await d.store.addAudit({
    id: randomUUID(),
    actorId,
    action,
    targetType,
    targetId,
    note: note ?? null,
    createdAt: nowOf(d).toISOString(),
  });
}
