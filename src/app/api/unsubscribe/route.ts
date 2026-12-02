import { verifyUnsubscribeToken } from "@/lib/mail/unsubscribe";
import { getNotificationsStore } from "@/lib/notifications/store";

const PAGE = (text: string) =>
  new Response(
    `<!doctype html><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>Imin</title><body style="font-family:system-ui,sans-serif;max-width:420px;margin:15vh auto;padding:16px;text-align:center"><p>${text}</p>`,
    { headers: { "content-type": "text/html; charset=utf-8" } },
  );

async function unsubscribe(userId: string | null, token: string | null) {
  if (!userId || !token || !verifyUnsubscribeToken(userId, token)) return false;
  const store = await getNotificationsStore();
  await store.savePrefs(userId, { ...(await store.getPrefs(userId)), emailEnabled: false });
  return true;
}

/** Відписка за посиланням із листа. Листи можна повернути в налаштуваннях сповіщень. */
export async function GET(request: Request) {
  const url = new URL(request.url);
  const done = await unsubscribe(url.searchParams.get("u"), url.searchParams.get("t"));
  return done
    ? PAGE("Done. We won’t email you about messages anymore. / Gotowe. / Готово. ✔")
    : new Response("Invalid link", { status: 400 });
}

/** Те саме для кнопки «відписатись» у поштовому клієнті (List-Unsubscribe-Post). */
export async function POST(request: Request) {
  const url = new URL(request.url);
  const done = await unsubscribe(url.searchParams.get("u"), url.searchParams.get("t"));
  return new Response(done ? "ok" : "Invalid link", { status: done ? 200 : 400 });
}
