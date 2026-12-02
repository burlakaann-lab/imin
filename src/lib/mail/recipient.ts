import { supabaseConfigured } from "@/lib/auth/mode";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

/** Підтверджена пошта людини, якщо вона є. Без Supabase (мок-режим) листів немає. */
export async function confirmedEmailOf(userId: string): Promise<string | null> {
  if (!supabaseConfigured) return null;
  const { data, error } = await createSupabaseAdminClient().auth.admin.getUserById(userId);
  if (error || !data.user?.email || !data.user.email_confirmed_at) return null;
  return data.user.email;
}
