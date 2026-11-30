import { NextResponse, type NextRequest } from "next/server";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { supabaseConfigured } from "@/lib/auth/mode";
import { safeNext } from "@/lib/auth/validation";
import { requiredStepsDone } from "@/lib/profile/steps";
import { getStore } from "@/lib/profile/store";

/** Сюди повертає посилання з листа й Google OAuth. Обмінює код на сесію. */
export async function GET(request: NextRequest) {
  const { searchParams, origin } = request.nextUrl;
  const code = searchParams.get("code");
  const next = safeNext(searchParams.get("next"));

  if (supabaseConfigured && code) {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) {
      // Новачка з Google одразу ведемо в анкету, а не на головну. Відновлення пароля не чіпаємо.
      if (data.user && !next.startsWith("/reset-password")) {
        const profile = await (await getStore()).get(data.user.id).catch(() => null);
        if (profile && !requiredStepsDone(profile)) {
          return NextResponse.redirect(`${origin}/onboarding`);
        }
      }
      return NextResponse.redirect(`${origin}${next}`);
    }
  }
  return NextResponse.redirect(`${origin}/login?error=generic`);
}
