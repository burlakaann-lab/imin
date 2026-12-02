import { sendMailDetailed, smtpDiagnostics } from "@/lib/mail/send";
import { composeEmail } from "@/lib/notifications/email";
import { NOTIFICATION_TYPES, type NotificationType } from "@/lib/notifications/types";
import { siteUrl } from "@/lib/site-url";

/**
 * Тестовий лист для перевірки пошти й вигляду. Лише з CRON_SECRET.
 * GET ?to=a@b.co&type=request_received&locale=pl&userId=<id для посилання відписки>
 */
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return new Response("Unauthorized", { status: 401 });
  }
  const q = new URL(request.url).searchParams;
  const to = q.get("to");
  const type = (q.get("type") ?? "request_received") as NotificationType;
  if (!to || !NOTIFICATION_TYPES.includes(type))
    return new Response("Bad request", { status: 400 });
  const mail = composeEmail({
    to,
    userId: q.get("userId") ?? "test",
    locale: q.get("locale") ?? "en",
    site: await siteUrl(),
    notification: {
      type,
      params: { title: "Padel in Mokotów", district: "Mokotów", hours: 2 },
      url: type === "event_match" ? "/events" : "/requests",
    },
  });
  if (!mail) return Response.json({ ok: false, error: "немає CRON_SECRET для посилання відписки" });
  return Response.json({ ...(await sendMailDetailed(mail)), ...smtpDiagnostics() });
}
