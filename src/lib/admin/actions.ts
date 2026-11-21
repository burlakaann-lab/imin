"use server";

import { revalidatePath } from "next/cache";
import { cancelEvent } from "@/lib/events/service";
import { getEventsStore } from "@/lib/events/store";
import { getPayments } from "@/lib/payments/provider";
import { getCommunitiesStore } from "@/lib/communities/store";
import { audit } from "@/lib/safety/service";
import { getSafetyStore } from "@/lib/safety/store";
import { requireAdmin } from "./guard";

export async function setSuspendedAction(userId: string, suspended: boolean) {
  const admin = await requireAdmin();
  if (userId === admin.id) return;
  const store = await getSafetyStore();
  await store.setSuspended(userId, suspended, new Date().toISOString());
  await audit({ store }, admin.id, suspended ? "suspend_user" : "unsuspend_user", "user", userId);
  revalidatePath("/admin");
}

export async function resolveReportAction(reportId: string, status: "resolved" | "dismissed") {
  const admin = await requireAdmin();
  const store = await getSafetyStore();
  await store.resolveReport(reportId, status, admin.id, new Date().toISOString());
  await audit({ store }, admin.id, `report_${status}`, "report", reportId);
  revalidatePath("/admin");
}

/** Прибрати подію: скасовуємо від імені організатора, тож застави й квитки повертаються за звичайними правилами. */
export async function removeEventAction(eventId: string) {
  const admin = await requireAdmin();
  const events = await getEventsStore();
  const event = await events.getEvent(eventId);
  if (!event) return;
  await cancelEvent(
    { store: events, payments: await getPayments() },
    { hostId: event.hostId, eventId },
  );
  await audit(
    { store: await getSafetyStore() },
    admin.id,
    "remove_event",
    "event",
    eventId,
    event.title,
  );
  revalidatePath("/admin");
  revalidatePath("/events");
}

export async function removeCommunityAction(communityId: string) {
  const admin = await requireAdmin();
  const communities = await getCommunitiesStore();
  const c = await communities.get(communityId);
  if (!c || c.isSeed) return;
  await communities.remove(communityId);
  await audit(
    { store: await getSafetyStore() },
    admin.id,
    "remove_community",
    "community",
    communityId,
    c.name,
  );
  revalidatePath("/admin");
  revalidatePath("/communities");
}
