import { requireAdmin } from "@/lib/admin/guard";
import { isLevel } from "@/lib/ads/report";
import { AdsView } from "@/components/admin/ads-view";

export default async function AdsPage(props: PageProps<"/admin/ads">) {
  await requireAdmin();
  const params = await props.searchParams;
  return (
    <AdsView
      basePath="/admin/ads"
      campaign={typeof params.campaign === "string" ? params.campaign : null}
      level={isLevel(params.level) ? params.level : "campaign"}
      backHref="/admin"
    />
  );
}
