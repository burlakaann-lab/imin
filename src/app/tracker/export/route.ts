import { parseDay } from "@/lib/ads/report";
import { trackerCsv } from "@/lib/ads/csv";
import { getAdsStore } from "@/lib/ads/store";
import { warsawDate } from "@/lib/events/calendar";

// Вхід перевіряє proxy.ts (усе під /tracker, крім сторінки входу).
export const dynamic = "force-dynamic";

export async function GET(request: Request) {
  const params = new URL(request.url).searchParams;
  const store = getAdsStore();
  const [events, people, daily] = await Promise.all([
    store.listQuizEvents(),
    store.people(),
    store.spendDaily(),
  ]);
  const csv = trackerCsv(
    { events, people, daily },
    { from: parseDay(params.get("from")), to: parseDay(params.get("to")) },
  );
  return new Response(`﻿${csv}`, {
    headers: {
      "content-type": "text/csv; charset=utf-8",
      "content-disposition": `attachment; filename="imin-tracker-${warsawDate(Date.now())}.csv"`,
      "cache-control": "no-store",
    },
  });
}
