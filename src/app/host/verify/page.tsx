import { getTranslations } from "next-intl/server";
import { HostCardForm } from "@/components/events/host-card-form";
import { getEventsStore } from "@/lib/events/store";
import { requireOnboarded } from "@/lib/profile/guard";

export default async function HostVerifyPage() {
  const { user } = await requireOnboarded();
  const t = await getTranslations("host.verify");
  const card = await (await getEventsStore()).getCard(user.id);
  return (
    <div className="flex flex-col gap-5">
      <header>
        <h1 className="font-display text-3xl font-extrabold">{t("title")}</h1>
        <p className="text-muted">{t("text")}</p>
      </header>
      <HostCardForm alreadyVerified={Boolean(card?.verifiedAt)} />
    </div>
  );
}
