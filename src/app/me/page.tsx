import Link from "next/link";
import { getTranslations } from "next-intl/server";

export default async function Page() {
  const t = await getTranslations();
  return (
    <div className="flex flex-col gap-3">
      <h1 className="font-display text-3xl font-extrabold">{t("nav.me")}</h1>
      <p className="text-muted">{t("placeholder.text")}</p>
      <Link href="/settings" className="text-primary font-semibold underline">
        {t("settings.title")}
      </Link>
    </div>
  );
}
