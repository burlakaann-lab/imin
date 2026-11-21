import { notFound, redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/session";
import type { CurrentUser } from "@/lib/auth/types";
import { supabaseConfigured } from "@/lib/auth/mode";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";

/** Адміністратор: адреса в ADMIN_EMAILS або прапорець is_admin у профілі (його ставить лише сервер). */
export async function isAdminUser(user: CurrentUser): Promise<boolean> {
  const listed = (process.env.ADMIN_EMAILS ?? "")
    .split(",")
    .map((e) => e.trim().toLowerCase())
    .filter(Boolean);
  if (user.email && listed.includes(user.email.toLowerCase())) return true;
  if (!supabaseConfigured) return false;
  const { data } = await createSupabaseAdminClient()
    .from("profiles")
    .select("is_admin")
    .eq("id", user.id)
    .maybeSingle();
  return Boolean(data?.is_admin);
}

/** Для сторінок і дій адмінки. Чужим показуємо 404, ніби розділу не існує. */
export async function requireAdmin(): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) redirect("/login?next=/admin");
  if (!(await isAdminUser(user))) notFound();
  return user;
}
