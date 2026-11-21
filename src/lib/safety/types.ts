export const REPORT_TARGETS = ["user", "event", "community", "message"] as const;
export type ReportTarget = (typeof REPORT_TARGETS)[number];

export const REPORT_REASONS = [
  "spam",
  "harassment",
  "fake",
  "unsafe",
  "inappropriate",
  "other",
] as const;
export type ReportReason = (typeof REPORT_REASONS)[number];

export type ReportStatus = "open" | "resolved" | "dismissed";

export type Report = {
  id: string;
  reporterId: string;
  targetType: ReportTarget;
  targetId: string;
  /** Для повідомлень: до якого чату належить, щоб модератор міг його знайти. */
  context: string | null;
  reason: ReportReason;
  comment: string;
  status: ReportStatus;
  createdAt: string;
  resolvedAt: string | null;
  resolvedBy: string | null;
};

export type Block = { blockerId: string; blockedId: string; createdAt: string };

export type AuditEntry = {
  id: string;
  actorId: string;
  action: string;
  targetType: string;
  targetId: string;
  note: string | null;
  createdAt: string;
};
