"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/admin/guard";
import { cleanUtm } from "@/lib/utm";
import { getAdsStore } from "./store";

/** Витрати на кампанію вносить адміністратор вручну: сума в злотих (можна з комою). */
export async function setSpendAction(formData: FormData) {
  await requireAdmin();
  const campaign = cleanUtm(String(formData.get("campaign") ?? ""));
  const amount = Number(String(formData.get("amount") ?? "").replace(",", "."));
  if (!campaign || !Number.isFinite(amount) || amount < 0 || amount > 10_000_000) return;
  await getAdsStore().setSpend(campaign, Math.round(amount * 100));
  revalidatePath("/admin/ads");
}
