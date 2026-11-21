"use server";

import { cookies } from "next/headers";
import { revalidatePath } from "next/cache";
import { isLocale, LOCALE_COOKIE } from "@/config/app";
import { getCurrentUser } from "@/lib/auth/session";
import { getStore } from "@/lib/profile/store";

export async function setLocale(locale: string) {
  if (!isLocale(locale)) return;
  (await cookies()).set(LOCALE_COOKIE, locale, {
    path: "/",
    maxAge: 60 * 60 * 24 * 365,
    sameSite: "lax",
  });
  // Якщо людина увійшла, мова зберігається й у профілі.
  const user = await getCurrentUser();
  if (user) {
    try {
      await (await getStore()).save(user.id, { locale });
    } catch {
      // Cookie вже збережено, тож інтерфейс однаково перемкнеться.
    }
  }
  revalidatePath("/", "layout");
}
