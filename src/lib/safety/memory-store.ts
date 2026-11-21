import type { SafetyStore } from "./store";
import type { AuditEntry, Block, Report } from "./types";

export type SafetyData = {
  blocks: Block[];
  reports: Report[];
  suspended: Record<string, string>;
  audit: AuditEntry[];
};
export const emptySafetyData = (): SafetyData => ({
  blocks: [],
  reports: [],
  suspended: {},
  audit: [],
});

export function memorySafetyStore(
  data: SafetyData,
  onChange: () => Promise<void> | void = () => {},
): SafetyStore {
  return {
    async addBlock(block) {
      if (
        !data.blocks.some((b) => b.blockerId === block.blockerId && b.blockedId === block.blockedId)
      )
        data.blocks.push(block);
      await onChange();
    },
    async removeBlock(blockerId, blockedId) {
      data.blocks = data.blocks.filter(
        (b) => !(b.blockerId === blockerId && b.blockedId === blockedId),
      );
      await onChange();
    },
    async blocksOf(userId) {
      return data.blocks.filter((b) => b.blockerId === userId || b.blockedId === userId);
    },
    async addReport(report) {
      data.reports.push(report);
      await onChange();
    },
    async listReports(status) {
      return data.reports
        .filter((r) => !status || r.status === status)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt));
    },
    async reportsBy(userId) {
      return data.reports.filter((r) => r.reporterId === userId);
    },
    async resolveReport(id, status, adminId, now) {
      const r = data.reports.find((x) => x.id === id);
      if (r) Object.assign(r, { status, resolvedBy: adminId, resolvedAt: now });
      await onChange();
    },
    async isSuspended(userId) {
      return userId in data.suspended;
    },
    async listSuspended() {
      return Object.keys(data.suspended);
    },
    async setSuspended(userId, suspended, now) {
      if (suspended) data.suspended[userId] = now;
      else delete data.suspended[userId];
      await onChange();
    },
    async addAudit(entry) {
      data.audit.push(entry);
      await onChange();
    },
    async listAudit(limit) {
      return [...data.audit].sort((a, b) => b.createdAt.localeCompare(a.createdAt)).slice(0, limit);
    },
  };
}
