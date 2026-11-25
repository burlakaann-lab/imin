import Link from "next/link";
import { getLocale, getTranslations } from "next-intl/server";
import { PersonCard, type CardState } from "@/components/discover/person-card";
import { PLANS } from "@/config/plans";
import { rankCandidates } from "@/lib/matching/engine";
import { getPlan } from "@/lib/plans";
import { hiddenFrom } from "@/lib/safety/rules";
import { getSafetyStore } from "@/lib/safety/store";
import { requireOnboarded } from "@/lib/profile/guard";
import { effectiveStatus, otherParty, toPublicCard } from "@/lib/social/rules";
import { getSocialStore } from "@/lib/social/store";

export default async function DiscoverPage() {
  const { user, profile } = await requireOnboarded();
  const t = await getTranslations("discover");
  const locale = await getLocale();
  const social = await getSocialStore();
  const safety = await getSafetyStore();
  const [allCandidates, plan, requests, blocks, suspended] = await Promise.all([
    social.candidates(user.id),
    getPlan(user.id),
    social.requestsOf(user.id),
    safety.blocksOf(user.id),
    safety.listSuspended(),
  ]);
  const hidden = hiddenFrom(blocks, user.id);
  const candidates = allCandidates.filter((c) => !hidden.has(c.id) && !suspended.includes(c.id));

  const ranked = rankCandidates(profile, candidates, { limit: PLANS[plan].matchesPerDay });
  const names = new Intl.DisplayNames([locale], { type: "language" });
  const stateOf = (id: string): CardState => {
    const open = requests.find(
      (r) => otherParty(r, user.id) === id && ["pending", "accepted"].includes(effectiveStatus(r)),
    );
    return open ? (open.status as CardState) : "none";
  };

  // Чому порожньо саме в цієї людини: те, що можна виправити в анкеті.
  const talkable = new Set(["native", "fluent", "intermediate"]);
  const fixes: string[] = [];
  if (profile.photos.length === 0) fixes.push("noPhoto");
  if (!profile.languages.some((l) => talkable.has(l.level))) fixes.push("noLanguage");
  if (profile.womenOnlyGroups && profile.gender === "woman") fixes.push("womenOnly");

  return (
    <div className="flex flex-col gap-5">
      <header>
        <h1 className="font-display text-3xl font-extrabold">{t("title")}</h1>
        <p className="text-muted">{t("subtitle")}</p>
      </header>
      {ranked.length === 0 ? (
        <div className="bg-surface border-border rounded-2xl border p-6 text-center">
          <p className="font-semibold">{t("empty")}</p>
          <p className="text-muted mt-1 text-sm">{t("emptyHint")}</p>
          {fixes.length > 0 && (
            <ul className="mt-3 flex flex-col gap-1.5 text-left text-sm">
              {fixes.map((f) => (
                <li key={f} className="bg-amber text-amber-ink rounded-xl px-3 py-2">
                  {t(`fix.${f}`)}{" "}
                  <Link href="/me" className="font-semibold underline">
                    {t("fix.open")}
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      ) : (
        <ul className="flex flex-col gap-4">
          {ranked.map((r) => (
            <PersonCard
              key={r.id}
              card={toPublicCard(r.id, r.profile)}
              score={r.score}
              reasons={r.reasons}
              languageNames={r.commonLanguages.map((c) => names.of(c) ?? c)}
              initialState={stateOf(r.id)}
            />
          ))}
        </ul>
      )}
    </div>
  );
}
