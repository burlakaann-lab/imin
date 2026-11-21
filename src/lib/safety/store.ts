import { mockAuthEnabled, supabaseConfigured } from "@/lib/auth/mode";
import type { AuditEntry, Block, Report, ReportStatus } from "./types";

export interface SafetyStore {
  addBlock(block: Block): Promise<void>;
  removeBlock(blockerId: string, blockedId: string): Promise<void>;
  /** Блокування, у яких людина бере участь у будь-якій ролі. */
  blocksOf(userId: string): Promise<Block[]>;
  addReport(report: Report): Promise<void>;
  listReports(status?: ReportStatus): Promise<Report[]>;
  reportsBy(userId: string): Promise<Report[]>;
  resolveReport(
    id: string,
    status: Exclude<ReportStatus, "open">,
    adminId: string,
    now: string,
  ): Promise<void>;
  isSuspended(userId: string): Promise<boolean>;
  listSuspended(): Promise<string[]>;
  setSuspended(userId: string, suspended: boolean, now: string): Promise<void>;
  addAudit(entry: AuditEntry): Promise<void>;
  listAudit(limit: number): Promise<AuditEntry[]>;
}

export async function getSafetyStore(): Promise<SafetyStore> {
  if (supabaseConfigured) return (await import("./supabase-store")).supabaseSafetyStore();
  if (mockAuthEnabled) return (await import("./mock-store")).mockSafetyStore();
  throw new Error("Безпека недоступна: немає ключів Supabase");
}
