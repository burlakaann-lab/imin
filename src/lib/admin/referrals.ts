import { readFile } from "node:fs/promises";
import path from "node:path";
import { REFERRAL_SOURCES } from "@/config/taxonomy";
import { supabaseConfigured } from "@/lib/auth/mode";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

export type ReferralRow = {
  source: string | null;
  other: string | null;
  createdAt: string | null;
  utmSource?: string | null;
  utmCampaign?: string | null;
};

/** Відповіді «звідки дізнались» усіх справжніх профілів (демо не рахуємо). */
export async function listReferrals(): Promise<ReferralRow[]> {
  if (!supabaseConfigured) {
    try {
      const db = JSON.parse(
        await readFile(path.join(process.cwd(), ".data", "mock-db.json"), "utf8"),
      );
      return Object.values(
        (db.profiles ?? {}) as Record<
          string,
          {
            referralSource?: string;
            referralOther?: string;
            utmSource?: string;
            utmCampaign?: string;
          }
        >,
      ).map((p) => ({
        source: p.referralSource ?? null,
        other: p.referralOther ?? null,
        createdAt: null,
        utmSource: p.utmSource ?? null,
        utmCampaign: p.utmCampaign ?? null,
      }));
    } catch {
      return [];
    }
  }
  const { data } = await createSupabaseAdminClient()
    .from("profiles")
    .select("referral_source, referral_other, utm_source, utm_campaign, created_at")
    .eq("is_demo", false)
    .limit(10000);
  return (data ?? []).map((r) => ({
    source: (r.referral_source as string) ?? null,
    other: (r.referral_other as string) ?? null,
    createdAt: (r.created_at as string) ?? null,
    utmSource: (r.utm_source as string) ?? null,
    utmCampaign: (r.utm_campaign as string) ?? null,
  }));
}

/** Скільки людей обрало кожен варіант. Ті, хто не відповів, рахуються окремо. */
export function countReferrals(rows: ReferralRow[]) {
  const counts: Record<string, number> = Object.fromEntries(REFERRAL_SOURCES.map((s) => [s, 0]));
  let none = 0;
  for (const r of rows) {
    if (r.source && r.source in counts) counts[r.source] += 1;
    else none += 1;
  }
  return { counts, none, total: rows.length };
}

/** Скільки людей прийшло з кожної рекламної мітки (utm_source). */
export function countUtm(rows: ReferralRow[]) {
  const counts = new Map<string, number>();
  for (const r of rows)
    if (r.utmSource) counts.set(r.utmSource, (counts.get(r.utmSource) ?? 0) + 1);
  return [...counts.entries()].sort((a, b) => b[1] - a[1]);
}

/** CSV для таблиць: дата реєстрації, варіант, вільний текст. Лапки в тексті подвоюємо. */
export function referralsCsv(rows: ReferralRow[]): string {
  const esc = (v: string | null) => `"${(v ?? "").replace(/"/g, '""')}"`;
  const lines = rows.map((r) =>
    [
      esc(r.createdAt),
      esc(r.source),
      esc(r.other),
      esc(r.utmSource ?? null),
      esc(r.utmCampaign ?? null),
    ].join(","),
  );
  return ["created_at,source,other,utm_source,utm_campaign", ...lines].join("\n") + "\n";
}
