import { NextResponse } from "next/server";
import { getCurrentUser } from "@/lib/auth/session";

/**
 * Кнопка пропозиції в квізі. Premium видається не тут, а кнопкою «Забрати» після заповнення анкети.
 * Хто вже увійшов, іде на сторінку Premium, гість на реєстрацію.
 */
export async function GET(request: Request) {
  const user = await getCurrentUser();
  return NextResponse.redirect(
    new URL(user ? "/premium" : "/signup?next=/onboarding", request.url),
  );
}
