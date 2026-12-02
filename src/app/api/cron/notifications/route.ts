import { getEventsStore } from "@/lib/events/store";
import { webPushSender } from "@/lib/notifications/push";
import { enqueueRequestReminders } from "@/lib/notifications/request-reminders";
import { siteUrl } from "@/lib/site-url";
import { enqueueEventReminders } from "@/lib/notifications/scheduled";
import { runWorker } from "@/lib/notifications/service";
import { getNotificationsStore } from "@/lib/notifications/store";

/** Воркер сповіщень: створює нагадування й відправляє push, коли минули тихі години. Захищено CRON_SECRET. */
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return new Response("Unauthorized", { status: 401 });
  }
  const store = await getNotificationsStore();
  const reminders = await enqueueEventReminders({
    notifications: store,
    events: await getEventsStore(),
  });
  const requestReminders = await enqueueRequestReminders(await siteUrl());
  const sender = webPushSender();
  const pushed = sender
    ? await runWorker({ store }, sender)
    : { sent: 0, skipped: 0, disabled: true };
  return Response.json({ reminders, requestReminders, ...pushed });
}
