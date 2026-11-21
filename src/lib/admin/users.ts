import { readFile } from "node:fs/promises";
import path from "node:path";
import { supabaseConfigured } from "@/lib/auth/mode";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

export type AdminUser = {
  id: string;
  email: string | null;
  firstName: string | null;
  plan: string;
  founderNo: number | null;
  suspended: boolean;
  createdAt: string | null;
};

const LIMIT = 30;
const matches = (u: AdminUser, q: string) =>
  !q || [u.id, u.email, u.firstName].some((v) => v && v.toLowerCase().includes(q.toLowerCase()));

/** Пошук людей для адмінки за іменем, поштою чи id. Показуємо лише службові дані, не анкету. */
export async function searchUsers(query: string): Promise<AdminUser[]> {
  const q = query.trim();
  if (!supabaseConfigured) {
    try {
      const db = JSON.parse(
        await readFile(path.join(process.cwd(), ".data", "mock-db.json"), "utf8"),
      );
      const { getSafetyStore } = await import("@/lib/safety/store");
      const suspended = new Set(await (await getSafetyStore()).listSuspended());
      return (Object.entries(db.profiles ?? {}) as [string, { firstName?: string | null }][])
        .map(([id, p]) => ({
          id,
          email: null,
          firstName: p.firstName ?? null,
          plan: "free",
          founderNo: null,
          suspended: suspended.has(id),
          createdAt: null,
        }))
        .filter((u) => matches(u, q))
        .slice(0, LIMIT);
    } catch {
      return [];
    }
  }
  const admin = createSupabaseAdminClient();
  const emails = new Map<string, string>();
  const { data: authList } = await admin.auth.admin.listUsers({ perPage: 1000 });
  for (const u of authList?.users ?? []) if (u.email) emails.set(u.id, u.email);
  const { data } = await admin
    .from("profiles")
    .select("id, first_name, plan, founder_no, suspended_at, created_at")
    .order("created_at", { ascending: false })
    .limit(1000);
  return (data ?? [])
    .map((r) => ({
      id: r.id as string,
      email: emails.get(r.id as string) ?? null,
      firstName: (r.first_name as string) ?? null,
      plan: r.plan as string,
      founderNo: (r.founder_no as number) ?? null,
      suspended: Boolean(r.suspended_at),
      createdAt: r.created_at as string,
    }))
    .filter((u) => matches(u, q))
    .slice(0, LIMIT);
}
