"use server";

import { revalidatePath } from "next/cache";
import { cookies } from "next/headers";
import { requireAdmin } from "@/lib/admin/guard";
import { warsawDate } from "@/lib/events/calendar";
import { cleanSpendKey } from "@/lib/utm";
import { getAdsStore } from "./store";
import { TRACKER_COOKIE, trackerSessionOk } from "./tracker-auth";

/** Витрати на кампанію вносить адміністратор вручну: сума в злотих (можна з комою). */
export async function setSpendAction(formData: FormData) {
  // Це публічна точка входу, тому доступ перевіряємо тут: або логін команди з /tracker, або адміністратор.
  if (!(await trackerSessionOk((await cookies()).get(TRACKER_COOKIE)?.value))) await requireAdmin();
  const campaign = cleanSpendKey(String(formData.get("campaign") ?? ""));
  const amount = Number(String(formData.get("amount") ?? "").replace(",", "."));
  if (!campaign || !Number.isFinite(amount) || amount < 0 || amount > 10_000_000) return;
  // Витрати ведуться по днях. Без дати (або з неправильною) беремо сьогодні за варшавським часом.
  const asked = String(formData.get("day") ?? "");
  const day = /^\d{4}-\d{2}-\d{2}$/.test(asked) ? asked : warsawDate(Date.now());
  await getAdsStore().setSpendDay(day, campaign, Math.round(amount * 100));
  revalidatePath("/admin/ads");
  revalidatePath("/tracker");
}
