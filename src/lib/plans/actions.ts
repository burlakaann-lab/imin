"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { getCurrentUser } from "@/lib/auth/session";
import { requireActive } from "@/lib/safety/guard";
import { notify } from "@/lib/notifications";
import { getEventsStore } from "@/lib/events/store";
import { isVerified } from "@/lib/social/verified";
import { planDeps } from "./index";
import { cancelPremium, startPremium, type StartResult } from "./service";

async function me() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  await requireActive(user);
  return user;
}

export async function startPremiumAction(): Promise<
  StartResult | { ok: false; error: "notVerified" }
> {
  const user = await me();
  if (!isVerified(user)) return { ok: false, error: "notVerified" };
  const result = await startPremium(await planDeps(), user.id);
  if (result.ok)
    await notify({
      userId: user.id,
      type: "premium",
      url: "/premium",
      dedupeKey: `premium:${result.until}`,
    });
  revalidatePath("/", "layout");
  return result;
}

export async function cancelPremiumAction() {
  const user = await me();
  await cancelPremium(await planDeps(), user.id);
  revalidatePath("/premium");
}

/** Тестова картка для Premium. Справжнє збереження через Stripe Elements підключимо окремо. */
export async function saveTestCardForPremiumAction(number: string): Promise<{ ok: boolean }> {
  const user = await me();
  const digits = number.replace(/\s+/g, "");
  if (!/^\d{16}$/.test(digits)) return { ok: false };
  await (
    await getEventsStore()
  ).saveCard(user.id, { brand: digits.startsWith("4") ? "visa" : "card", last4: digits.slice(-4) });
  return { ok: true };
}
