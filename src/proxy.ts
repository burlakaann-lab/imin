import { NextResponse, type NextRequest } from "next/server";
import { MOCK_COOKIE, isProtectedPath, mockAuthEnabled, supabaseConfigured } from "@/lib/auth/mode";
import { updateSession } from "@/lib/supabase/proxy";

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  let response = NextResponse.next();
  let signedIn = false;

  if (supabaseConfigured) {
    const result = await updateSession(request);
    response = result.response;
    signedIn = Boolean(result.user);
  } else if (mockAuthEnabled) {
    signedIn = request.cookies.has(MOCK_COOKIE);
  }

  const redirectTo = (path: string, search?: Record<string, string>) => {
    const url = request.nextUrl.clone();
    url.pathname = path;
    url.search = "";
    for (const [key, value] of Object.entries(search ?? {})) url.searchParams.set(key, value);
    const redirect = NextResponse.redirect(url);
    // Зберігаємо оновлені cookies сесії.
    for (const cookie of response.cookies.getAll()) redirect.cookies.set(cookie);
    return redirect;
  };

  if (isProtectedPath(pathname) && !signedIn) return redirectTo("/login", { next: pathname });
  if ((pathname === "/login" || pathname === "/signup") && signedIn) return redirectTo("/");
  return response;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|js)$).*)",
  ],
};
