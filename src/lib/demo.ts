import { supabaseConfigured } from "@/lib/auth/mode";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

/**
 * Демо-дані (is_demo) у живій базі за замовчуванням сховані від людей. SHOW_DEMO=true повертає їх.
 * У мок-режимі (розробка й тести) демо видно завжди.
 */
export const demoHidden = () => supabaseConfigured && process.env.SHOW_DEMO !== "true";

let cached: { ids: Set<string>; at: number } | null = null;
const TTL_MS = 60_000;

/** id демо-користувачів, яких треба сховати. Порожній набір, якщо ховати не треба. */
export async function hiddenDemoIds(): Promise<Set<string>> {
  if (!demoHidden()) return new Set();
  if (cached && Date.now() - cached.at < TTL_MS) return cached.ids;
  const { data } = await createSupabaseAdminClient()
    .from("profiles")
    .select("id")
    .eq("is_demo", true);
  cached = { ids: new Set((data ?? []).map((r) => r.id as string)), at: Date.now() };
  return cached.ids;
}
