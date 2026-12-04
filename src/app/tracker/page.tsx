import type { Metadata } from "next";
import { isLevel, parseDay } from "@/lib/ads/report";
import { getTranslations } from "next-intl/server";
import { trackerLogoutAction } from "@/lib/ads/tracker-actions";
import { AdsView } from "@/components/admin/ads-view";

// Окремий вхід для команди: логін і пароль перевіряє proxy.ts, акаунт у застосунку не потрібен.
export const metadata: Metadata = { title: "Ad tracker", robots: { index: false, follow: false } };
export const dynamic = "force-dynamic";

export default async function TrackerPage(props: PageProps<"/tracker">) {
  const params = await props.searchParams;
  const t = await getTranslations("ads.login");
  return (
    <>
      <form action={trackerLogoutAction} className="mb-4 flex justify-end">
        <button className="text-primary text-sm font-semibold underline">{t("logout")}</button>
      </form>
      <AdsView
        basePath="/tracker"
        exportHref="/tracker/export"
        campaign={typeof params.campaign === "string" ? params.campaign : null}
        level={isLevel(params.level) ? params.level : "campaign"}
        period={{ from: parseDay(params.from), to: parseDay(params.to) }}
      />
    </>
  );
}
