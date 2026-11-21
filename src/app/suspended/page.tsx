import Link from "next/link";
import { getTranslations } from "next-intl/server";

export default async function SuspendedPage() {
  const t = await getTranslations("safety.suspended");
  return (
    <div className="flex flex-col gap-3">
      <h1 className="font-display text-3xl font-extrabold">{t("title")}</h1>
      <p>{t("body")}</p>
      <Link href="/settings" className="text-primary font-semibold underline">
        {t("settings")}
      </Link>
    </div>
  );
}
