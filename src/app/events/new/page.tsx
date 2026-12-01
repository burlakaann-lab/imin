import { depositEnabled } from "@/config/plans";
import { getLocale, getTranslations } from "next-intl/server";
import { getCommunitiesStore } from "@/lib/communities/store";
import { EventForm } from "@/components/events/event-form";
import { LANGUAGE_CODES } from "@/config/taxonomy";
import { getEventsStore } from "@/lib/events/store";
import { requireOnboarded } from "@/lib/profile/guard";

export default async function NewEventPage(props: PageProps<"/events/new">) {
  const { user } = await requireOnboarded();
  const params = await props.searchParams;
  const store = await getCommunitiesStore();
  const mine = new Set((await store.userMemberships(user.id)).map((m) => m.communityId));
  const communities = (await store.list())
    .filter((c) => mine.has(c.id))
    .map((c) => ({ id: c.id, name: c.name }));
  const asked = typeof params.community === "string" ? params.community : "";
  const defaultCommunity = communities.some((c) => c.id === asked) ? asked : "";
  const t = await getTranslations("events.form");
  const locale = await getLocale();
  const names = new Intl.DisplayNames([locale], { type: "language" });
  const languageNames = Object.fromEntries(LANGUAGE_CODES.map((c) => [c, names.of(c) ?? c]));
  return (
    <div className="flex flex-col gap-5">
      <h1 className="font-display text-3xl font-extrabold">{t("heading")}</h1>
      <EventForm
        deposit={depositEnabled()}
        languageNames={languageNames}
        communities={communities}
        defaultCommunity={defaultCommunity}
        hostCardVerified={Boolean((await (await getEventsStore()).getCard(user.id))?.verifiedAt)}
      />
    </div>
  );
}
