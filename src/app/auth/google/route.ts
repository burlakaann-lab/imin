import { NextResponse, type NextRequest } from "next/server";
import { supabaseConfigured } from "@/lib/auth/mode";
import { safeNext } from "@/lib/auth/validation";
import { siteUrl } from "@/lib/site-url";
import { createSupabaseServerClient } from "@/lib/supabase/server";

/**
 * Вхід через Google за посиланням (для квізу /start2, який не може викликати серверну дію).
 * Далі /auth/callback ведуть новачка просто в анкету.
 */
export async function GET(request: NextRequest) {
  const next = safeNext(request.nextUrl.searchParams.get("next"));
  if (supabaseConfigured) {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: `${await siteUrl()}/auth/callback?next=${encodeURIComponent(next)}` },
    });
    if (!error && data.url) return NextResponse.redirect(data.url);
    return NextResponse.redirect(new URL("/login?error=generic", request.url));
  }
  return NextResponse.redirect(new URL(`/signup?next=${encodeURIComponent(next)}`, request.url));
}
