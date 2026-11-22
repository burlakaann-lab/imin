import Link from "next/link";
import { notFound } from "next/navigation";
import { getLocale, getTranslations } from "next-intl/server";
import { ArrowLeft } from "lucide-react";
import { PersonCard, type CardState } from "@/components/discover/person-card";
import { sharesCommunity } from "@/lib/communities/service";
import { getCommunitiesStore } from "@/lib/communities/store";
import { isEligible } from "@/lib/matching/engine";
import { getStore } from "@/lib/profile/store";
import { requireOnboarded } from "@/lib/profile/guard";
import { hiddenFrom } from "@/lib/safety/rules";
import { getSafetyStore } from "@/lib/safety/store";
import { effectiveStatus, otherParty, toPublicCard } from "@/lib/social/rules";
import { getSocialStore } from "@/lib/social/store";

/** Профіль учасника спільноти. Його бачать лише ті, з ким є спільна спільнота. */
export default async function PersonPage(props: PageProps<"/people/[id]">) {
  const { user } = await requireOnboarded();
  const { id } = await props.params;
  if (id === user.id) notFound();

  const safety = await getSafetyStore();
  const hidden = hiddenFrom(await safety.blocksOf(user.id), user.id);
  const suspended = await safety.listSuspended();
  if (hidden.has(id) || suspended.includes(id)) notFound();
  if (!(await sharesCommunity({ store: await getCommunitiesStore() }, user.id, id))) notFound();

  const social = await getSocialStore();
  const profile = await social.profileOf(id);
  if (!profile || !profile.firstName) notFound();

  const t = await getTranslations("communities");
  const locale = await getLocale();
  const names = new Intl.DisplayNames([locale], { type: "language" });
  const requests = await social.requestsOf(user.id);
  const open = requests.find(
    (r) => otherParty(r, user.id) === id && ["pending", "accepted"].includes(effectiveStatus(r)),
  );
  const mine = await (await getStore()).get(user.id);
  const canRequest = isEligible(mine, profile, { sharedCommunity: true });
  const state: CardState = open ? (open.status as CardState) : "none";

  return (
    <div className="flex flex-col gap-4">
      <Link
        href="/communities"
        className="text-muted flex items-center gap-1.5 text-sm font-medium"
      >
        <ArrowLeft className="size-4" aria-hidden />
        {t("backToCommunities")}
      </Link>
      <ul>
        <PersonCard
          card={toPublicCard(id, profile)}
          score={null}
          reasons={[]}
          languageNames={profile.languages.map((l) => names.of(l.code) ?? l.code)}
          initialState={state}
          canRequest={canRequest}
        />
      </ul>
    </div>
  );
}
