import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { Sparkles } from "lucide-react";

export default async function Home() {
  const t = await getTranslations("home");

  return (
    <div className="flex flex-col gap-8">
      <section className="flex flex-col gap-3">
        <h1 className="font-display text-4xl leading-[1.05] font-extrabold tracking-tight md:text-5xl">
          {t("headline")}
        </h1>
        <p className="text-muted text-lg">{t("subline")}</p>
        <p className="text-primary text-sm font-semibold">{t("secondary")}</p>
      </section>

      <Link
        href="/discover"
        className="bg-primary text-primary-ink flex items-center justify-between rounded-2xl px-5 py-4 text-lg font-semibold transition-transform active:scale-[0.98]"
      >
        {t("findSomeone")}
        <Sparkles aria-hidden className="size-5" />
      </Link>

      <aside className="bg-mint text-mint-ink rounded-2xl px-5 py-4 text-sm font-medium">
        {t("foundersBanner")}
      </aside>

      <section aria-labelledby="events-today" className="flex flex-col gap-3">
        <h2 id="events-today" className="font-display text-xl font-bold">
          {t("eventsToday")}
        </h2>
        <p className="border-border text-muted rounded-2xl border border-dashed p-5 text-sm">
          {t("eventsEmpty")}
        </p>
      </section>

      <Link
        href="/me"
        className="border-border bg-surface text-ink rounded-full border px-5 py-3 text-center text-sm font-semibold"
      >
        {t("upgrade")}
      </Link>
    </div>
  );
}
