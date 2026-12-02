"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { getCurrentUser } from "@/lib/auth/session";
import { requireActive } from "@/lib/safety/guard";
import { isValidTime } from "./rules";
import { getNotificationsStore } from "./store";
import { NOTIFICATION_TYPES, type NotificationPrefs } from "./types";

async function me() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  await requireActive(user);
  return user;
}

export async function markReadAction(id: string) {
  const user = await me();
  await (await getNotificationsStore()).markRead(user.id, id, new Date().toISOString());
  revalidatePath("/", "layout");
}

export async function markAllReadAction() {
  const user = await me();
  await (await getNotificationsStore()).markAllRead(user.id, new Date().toISOString());
  revalidatePath("/", "layout");
}

export async function savePrefsAction(input: {
  types: Record<string, boolean>;
  emailEnabled: boolean;
  quietEnabled: boolean;
  quietStart: string;
  quietEnd: string;
}): Promise<{ ok: boolean }> {
  const user = await me();
  if (!isValidTime(input.quietStart) || !isValidTime(input.quietEnd)) return { ok: false };
  const store = await getNotificationsStore();
  const current = await store.getPrefs(user.id);
  const types: NotificationPrefs["types"] = {};
  for (const type of NOTIFICATION_TYPES) if (input.types[type] === false) types[type] = false;
  await store.savePrefs(user.id, {
    ...current,
    types,
    emailEnabled: input.emailEnabled,
    quietEnabled: input.quietEnabled,
    quietStart: input.quietStart,
    quietEnd: input.quietEnd,
  });
  revalidatePath("/settings/notifications");
  return { ok: true };
}

export async function savePushSubscriptionAction(sub: {
  endpoint: string;
  p256dh: string;
  auth: string;
}) {
  const user = await me();
  if (!sub.endpoint.startsWith("https://") || !sub.p256dh || !sub.auth) return { ok: false };
  const store = await getNotificationsStore();
  await store.saveSubscription({ userId: user.id, ...sub });
  await store.savePrefs(user.id, { ...(await store.getPrefs(user.id)), pushEnabled: true });
  return { ok: true };
}

export async function removePushSubscriptionAction(endpoint: string) {
  // Видаляємо лише власну підписку.
  const user = await me();
  const store = await getNotificationsStore();
  if ((await store.listSubscriptions(user.id)).some((s) => s.endpoint === endpoint))
    await store.deleteSubscription(endpoint);
  return { ok: true };
}
