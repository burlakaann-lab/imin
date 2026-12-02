import { after } from "next/server";
import { confirmedEmailOf } from "@/lib/mail/recipient";
import { siteUrl } from "@/lib/site-url";
import { sendNotificationEmail, shouldEmail } from "./email";
import { enqueue, type EnqueueInput } from "./service";
import { getNotificationsStore } from "./store";

/** Кладе сповіщення в чергу. Помилка тут ніколи не ламає основну дію (запит, чат, оплату). */
export async function notify(input: EnqueueInput, opts: { site?: string } = {}): Promise<void> {
  try {
    const store = await getNotificationsStore();
    const created = await enqueue({ store }, input);
    if (!created) return;
    const prefs = await store.getPrefs(created.userId);
    if (!shouldEmail(created, prefs, new Date())) return;
    const site = opts.site ?? (await siteUrl());
    const send = async () => {
      try {
        const to = await confirmedEmailOf(created.userId);
        if (!to) return;
        await sendNotificationEmail({
          to,
          userId: created.userId,
          locale: await store.localeOf(created.userId),
          site,
          notification: created,
        });
      } catch (error) {
        console.error("notification email failed", error);
      }
    };
    // Лист шлемо після відповіді користувачу, щоб дія не чекала на пошту.
    try {
      after(send);
    } catch {
      await send();
    }
  } catch (error) {
    console.error("notify failed", error);
  }
}
