import { getTranslations } from "next-intl/server";
import { ShieldCheck } from "lucide-react";

const TIPS = ["public", "friend", "own", "money", "report"] as const;

export default async function SafetyPage() {
  const t = await getTranslations("safety.tips");
  return (
    <div className="flex flex-col gap-5">
      <h1 className="font-display text-3xl font-extrabold">{t("title")}</h1>
      <p className="text-muted">{t("intro")}</p>
      <ul className="flex flex-col gap-3">
        {TIPS.map((tip) => (
          <li key={tip} className="bg-surface border-border flex gap-3 rounded-2xl border p-4">
            <ShieldCheck className="text-primary mt-0.5 size-5 shrink-0" aria-hidden />
            <span>
              <span className="block font-semibold">{t(`${tip}.title`)}</span>
              <span className="text-muted text-sm">{t(`${tip}.body`)}</span>
            </span>
          </li>
        ))}
      </ul>
    </div>
  );
}
