import { getTranslations } from "next-intl/server";
import { requireOnboarded } from "@/lib/profile/guard";

export default async function Page() {
  await requireOnboarded();
  const t = await getTranslations();
  return (
    <div className="flex flex-col gap-3">
      <h1 className="font-display text-3xl font-extrabold">{t("nav.communities")}</h1>
      <p className="text-muted">{t("placeholder.text")}</p>
    </div>
  );
}
