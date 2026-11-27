import { NextResponse } from "next/server";
import { getAdsStore } from "@/lib/ads/store";
import { isQuizStep } from "@/lib/ads/steps";
import { cleanUtm } from "@/lib/utm";

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Крок квізу від гостя: лише випадковий id сесії, назва кроку й мітки з посилання. Особистих даних тут немає. */
export async function POST(request: Request) {
  const body = (await request.json().catch(() => null)) as {
    session?: unknown;
    step?: unknown;
    source?: unknown;
    campaign?: unknown;
    adset?: unknown;
    ad?: unknown;
  } | null;
  if (
    !body ||
    typeof body.session !== "string" ||
    !UUID.test(body.session) ||
    !isQuizStep(body.step)
  )
    return new NextResponse(null, { status: 400 });
  await getAdsStore()
    .recordQuizEvent({
      session: body.session.toLowerCase(),
      step: body.step,
      source: cleanUtm(typeof body.source === "string" ? body.source : null),
      campaign: cleanUtm(typeof body.campaign === "string" ? body.campaign : null),
      adset: cleanUtm(typeof body.adset === "string" ? body.adset : null),
      ad: cleanUtm(typeof body.ad === "string" ? body.ad : null),
    })
    .catch((error) => console.error("quiz event failed", error));
  return new NextResponse(null, { status: 204 });
}
