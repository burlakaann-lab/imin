"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/session";
import { MOCK_COOKIE, supabaseConfigured } from "@/lib/auth/mode";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { deleteAccount } from "./delete";

export type DeleteState = { error?: "confirm" | "hostsEvents" | "failed" };

const DELETE_WORD = "DELETE";

export async function deleteAccountAction(
  _prev: DeleteState,
  formData: FormData,
): Promise<DeleteState> {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (String(formData.get("confirm") ?? "").trim() !== DELETE_WORD) return { error: "confirm" };
  try {
    const result = await deleteAccount(user.id);
    if (!result.ok) return { error: result.error };
  } catch {
    return { error: "failed" };
  }
  if (supabaseConfigured)
    await (await createSupabaseServerClient()).auth.signOut().catch(() => null);
  (await cookies()).delete(MOCK_COOKIE);
  redirect("/login?deleted=1");
}
