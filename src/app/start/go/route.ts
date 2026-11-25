import { NextResponse } from "next/server";
import { OFFER_COOKIE } from "@/config/quiz";
import { getCurrentUser } from "@/lib/auth/session";
import { claimFounderFor } from "@/lib/plans";

/**
 * Кнопка пропозиції в квізі. Гість отримує позначку й іде реєструватись, а Premium відкриється одразу після входу.
 * Хто вже увійшов, забирає пропозицію відразу. Ліміт місць і подвійне отримання стереже claimFounder.
 */
export async function GET(request: Request) {
  const user = await getCurrentUser();
  if (user) {
    await claimFounderFor(user.id).catch(() => null);
    return NextResponse.redirect(new URL("/premium", request.url));
  }
  const response = NextResponse.redirect(new URL("/signup?next=/onboarding", request.url));
  response.cookies.set(OFFER_COOKIE, "quiz", {
    path: "/",
    maxAge: 60 * 60 * 24 * 14,
    sameSite: "lax",
    httpOnly: true,
  });
  return response;
}
