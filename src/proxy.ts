import { NextResponse, type NextRequest } from "next/server";
import { MOCK_COOKIE, isProtectedPath, mockAuthEnabled, supabaseConfigured } from "@/lib/auth/mode";
import { updateSession } from "@/lib/supabase/proxy";
import { TRACKER_COOKIE, trackerConfigured, trackerSessionOk } from "@/lib/ads/tracker-auth";
import { cleanUtm, packUtm, UTM_COOKIE } from "@/lib/utm";

export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;

  // Трекер реклами для команди: своя сторінка входу з логіном і паролем, без акаунта в застосунку.
  if (pathname === "/tracker" || pathname.startsWith("/tracker/")) {
    if (!trackerConfigured()) return new NextResponse("Not found", { status: 404 });
    if (
      pathname !== "/tracker/login" &&
      !(await trackerSessionOk(request.cookies.get(TRACKER_COOKIE)?.value))
    ) {
      const url = request.nextUrl.clone();
      url.pathname = "/tracker/login";
      url.search = "";
      return NextResponse.redirect(url);
    }
  }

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

  // Рекламна мітка з посилання запам'ятовується на 30 днів (перший дотик), щоб записати її після реєстрації.
  const utmSource = cleanUtm(request.nextUrl.searchParams.get("utm_source"));
  if (utmSource && !request.cookies.has(UTM_COOKIE)) {
    response.cookies.set(
      UTM_COOKIE,
      packUtm({
        source: utmSource,
        campaign: cleanUtm(request.nextUrl.searchParams.get("utm_campaign")),
        adset: cleanUtm(request.nextUrl.searchParams.get("utm_term")),
        ad: cleanUtm(request.nextUrl.searchParams.get("utm_content")),
      }),
      { path: "/", maxAge: 60 * 60 * 24 * 30, sameSite: "lax", httpOnly: true },
    );
  }

  if (isProtectedPath(pathname) && !signedIn) return redirectTo("/login", { next: pathname });
  if ((pathname === "/login" || pathname === "/signup") && signedIn) return redirectTo("/");
  return response;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico|js)$).*)",
  ],
};
