import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { Plus, Users } from "lucide-react";
import { getCommunitiesStore } from "@/lib/communities/store";
import { getChatExtrasStore } from "@/lib/chat/extras-store";
import { RECENT_LIMIT, summarize } from "@/lib/chat/unread";
import { requireOnboarded } from "@/lib/profile/guard";

export default async function CommunitiesPage() {
  const { user } = await requireOnboarded();
  const t = await getTranslations("communities");
  const ot = await getTranslations("onboarding");
  const store = await getCommunitiesStore();
  const [all, counts, mine] = await Promise.all([
    store.list(),
    store.memberCounts(),
    store.userMemberships(user.id),
  ]);
  // Закріплені першими, решта в тому порядку, як їх повернула база.
  const communities = [...all].sort(
    (a, b) => Number(b.isPinned ?? false) - Number(a.isPinned ?? false),
  );
  const joined = new Set(mine.map((m) => m.communityId));
  const [recent, reads] = await Promise.all([
    store.recentMessages([...joined], RECENT_LIMIT),
    getChatExtrasStore().then((x) => x.readsOfUser("community", user.id)),
  ]);
  const unread = summarize(recent, (m) => m.communityId, reads, user.id);

  return (
    <div className="flex flex-col gap-5">
      <header className="flex items-start justify-between gap-3">
        <div>
          <h1 className="font-display text-3xl font-extrabold">{t("title")}</h1>
          <p className="text-muted">{t("subtitle")}</p>
        </div>
        <Link
          href="/communities/new"
          className="bg-primary text-primary-ink flex shrink-0 items-center gap-1.5 rounded-xl px-4 py-2.5 text-sm font-semibold"
        >
          <Plus className="size-4" aria-hidden />
          {t("create")}
        </Link>
      </header>
      <ul className="flex flex-col gap-3">
        {communities.map((c) => (
          <li key={c.id}>
            <Link
              href={`/communities/${c.id}`}
              className="bg-surface border-border flex flex-col gap-2 rounded-2xl border p-4"
            >
              <div className="flex items-start justify-between gap-3">
                <h2 className="font-display text-xl leading-tight font-extrabold">{c.name}</h2>
                {Boolean(unread.get(c.id)?.unread) && (
                  <span
                    data-testid="community-unread"
                    className="shrink-0 rounded-full bg-red-600 px-2 text-xs leading-5 font-bold text-white"
                  >
                    {unread.get(c.id)!.unread > 99 ? "99+" : unread.get(c.id)!.unread}
                  </span>
                )}
                {joined.has(c.id) && (
                  <span className="bg-mint text-mint-ink shrink-0 rounded-full px-2.5 py-0.5 text-xs font-bold">
                    {t("joined")}
                  </span>
                )}
              </div>
              <p className="text-muted line-clamp-2 text-sm">{c.description}</p>
              <p className="text-muted flex items-center gap-1.5 text-sm">
                <Users className="size-4" aria-hidden />
                {t("members", { count: counts[c.id] ?? 0 })}
                {c.activity ? ` · ${ot(`options.activity.${c.activity}`)}` : ""}
              </p>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}
