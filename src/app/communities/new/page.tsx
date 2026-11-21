import { getLocale, getTranslations } from "next-intl/server";
import { CommunityForm } from "@/components/communities/community-form";
import { LANGUAGE_CODES } from "@/config/taxonomy";
import { requireOnboarded } from "@/lib/profile/guard";

export default async function NewCommunityPage() {
  await requireOnboarded();
  const t = await getTranslations("communities.form");
  const locale = await getLocale();
  const names = new Intl.DisplayNames([locale], { type: "language" });
  const languageNames = Object.fromEntries(LANGUAGE_CODES.map((c) => [c, names.of(c) ?? c]));
  return (
    <div className="flex flex-col gap-5">
      <h1 className="font-display text-3xl font-extrabold">{t("heading")}</h1>
      <CommunityForm languageNames={languageNames} />
    </div>
  );
}
