import type { Metadata } from "next";
import { isLevel } from "@/lib/ads/report";
import { AdsView } from "@/components/admin/ads-view";

// Окремий вхід для команди: логін і пароль перевіряє proxy.ts, акаунт у застосунку не потрібен.
export const metadata: Metadata = { title: "Ad tracker", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function TrackerPage(props: PageProps<"/tracker">) {
  const params = await props.searchParams;
  return (
    <AdsView
      basePath="/tracker"
      campaign={typeof params.campaign === "string" ? params.campaign : null}
      level={isLevel(params.level) ? params.level : "campaign"}
    />
  );
}
