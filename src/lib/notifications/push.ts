import { sendNotification, setVapidDetails } from "web-push";
import type { PushSender } from "./service";

export const pushConfigured = () =>
  Boolean(process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY && process.env.VAPID_PRIVATE_KEY);

/** Справжня відправка через Web Push (VAPID). Без ключів повертає null, і воркер просто не шле. */
export function webPushSender(): PushSender | null {
  if (!pushConfigured()) return null;
  setVapidDetails(
    process.env.VAPID_SUBJECT ?? "mailto:admin@imin.app",
    process.env.NEXT_PUBLIC_VAPID_PUBLIC_KEY!,
    process.env.VAPID_PRIVATE_KEY!,
  );
  return async (sub, payload) => {
    try {
      await sendNotification(
        { endpoint: sub.endpoint, keys: { p256dh: sub.p256dh, auth: sub.auth } },
        JSON.stringify(payload),
      );
      return "ok";
    } catch (error) {
      const status = (error as { statusCode?: number }).statusCode;
      return status === 404 || status === 410 ? "gone" : "failed";
    }
  };
}
