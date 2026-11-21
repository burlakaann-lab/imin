import type { Block, Report } from "./types";

export const REPORT_COMMENT_MAX = 500;
/** Скільки скарг людина може подати за добу, щоб скарги не стали зброєю проти когось. */
export const MAX_REPORTS_PER_DAY = 10;
/** Повідомлень у чаті за хвилину від однієї людини. */
export const MAX_MESSAGES_PER_MINUTE = 20;

export const eitherBlocked = (blocks: Block[], a: string, b: string) =>
  blocks.some(
    (x) => (x.blockerId === a && x.blockedId === b) || (x.blockerId === b && x.blockedId === a),
  );

/** Усі, кого людина не має бачити й не може бачити її: блокував вона чи її заблокували. */
export function hiddenFrom(blocks: Block[], userId: string): Set<string> {
  const ids = new Set<string>();
  for (const b of blocks) {
    if (b.blockerId === userId) ids.add(b.blockedId);
    if (b.blockedId === userId) ids.add(b.blockerId);
  }
  return ids;
}

export type ReportCheck = "ok" | "self" | "tooLong" | "limit" | "duplicate";

export function canReport(
  existing: Report[],
  input: { reporterId: string; targetType: string; targetId: string; comment: string },
  now: Date = new Date(),
): ReportCheck {
  if (input.targetType === "user" && input.targetId === input.reporterId) return "self";
  if (input.comment.length > REPORT_COMMENT_MAX) return "tooLong";
  const mine = existing.filter((r) => r.reporterId === input.reporterId);
  const dayAgo = now.getTime() - 24 * 3600_000;
  if (mine.filter((r) => new Date(r.createdAt).getTime() > dayAgo).length >= MAX_REPORTS_PER_DAY)
    return "limit";
  if (
    mine.some(
      (r) =>
        r.status === "open" && r.targetType === input.targetType && r.targetId === input.targetId,
    )
  )
    return "duplicate";
  return "ok";
}

/** Не більше MAX_MESSAGES_PER_MINUTE повідомлень за останню хвилину. */
export function messageRateExceeded(sentAt: string[], now: Date = new Date()): boolean {
  const minuteAgo = now.getTime() - 60_000;
  return sentAt.filter((t) => new Date(t).getTime() > minuteAgo).length >= MAX_MESSAGES_PER_MINUTE;
}
