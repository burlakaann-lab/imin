import { getTranslations } from "next-intl/server";

export default async function OfflinePage() {
  const t = await getTranslations("offline");
  return (
    <div className="flex flex-col gap-2 py-10 text-center">
      <h1 className="font-display text-3xl font-extrabold">{t("title")}</h1>
      <p className="text-muted">{t("body")}</p>
    </div>
  );
}
