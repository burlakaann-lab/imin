import { planDeps } from "@/lib/plans";
import { renewDue } from "@/lib/plans/service";
import { runScheduled } from "@/lib/events/service";
import { getEventsStore } from "@/lib/events/store";
import { getPayments } from "@/lib/payments/provider";

/** Планувальник застав: Vercel Cron викликає раз на годину з заголовком Authorization: Bearer CRON_SECRET. */
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return new Response("Unauthorized", { status: 401 });
  }
  const result = await runScheduled({
    store: await getEventsStore(),
    payments: await getPayments(),
  });
  const subscriptions = await renewDue(await planDeps());
  return Response.json({ ...result, subscriptions });
}
