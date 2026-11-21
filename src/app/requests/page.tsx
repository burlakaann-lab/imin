import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { answerRequestAction } from "@/lib/social/actions";
import { requireOnboarded } from "@/lib/profile/guard";
import { effectiveStatus, expiresAt, otherParty } from "@/lib/social/rules";
import { eitherBlocked } from "@/lib/safety/rules";
import { getSafetyStore } from "@/lib/safety/store";
import { getSocialStore } from "@/lib/social/store";
import type { ChatRequest } from "@/lib/social/types";

export default async function RequestsPage() {
  const { user } = await requireOnboarded();
  const t = await getTranslations("requests");
  const social = await getSocialStore();
  const blocks = await (await getSafetyStore()).blocksOf(user.id);
  const requests = (await social.requestsOf(user.id)).filter(
    (r) => !eitherBlocked(blocks, user.id, otherParty(r, user.id)),
  );
  const now = new Date();

  const names = new Map<string, string>();
  for (const id of new Set(requests.map((r) => otherParty(r, user.id)))) {
    names.set(id, (await social.profileOf(id))?.firstName ?? "?");
  }

  const incoming = requests.filter(
    (r) => r.toId === user.id && effectiveStatus(r, now) === "pending",
  );
  const outgoing = requests.filter(
    (r) => r.fromId === user.id && effectiveStatus(r, now) === "pending",
  );
  const chats = requests.filter((r) => r.status === "accepted");
  const hoursLeft = (r: ChatRequest) =>
    Math.max(1, Math.ceil((expiresAt(r).getTime() - now.getTime()) / 3600_000));
  const nothing = incoming.length + outgoing.length + chats.length === 0;

  const row = "bg-surface border-border flex flex-col gap-3 rounded-2xl border p-4";

  return (
    <div className="flex flex-col gap-6">
      <h1 className="font-display text-3xl font-extrabold">{t("title")}</h1>
      {nothing && <p className="text-muted">{t("none")}</p>}

      {incoming.length > 0 && (
        <section className="flex flex-col gap-2">
          <h2 className="font-display text-lg font-bold">{t("incoming")}</h2>
          <ul className="flex flex-col gap-3">
            {incoming.map((r) => (
              <li key={r.id} className={row}>
                <div>
                  <p className="font-semibold">{names.get(r.fromId)}</p>
                  <p className="text-sm">{r.message}</p>
                  <p className="text-muted mt-1 text-xs">
                    {t("expiresIn", { hours: hoursLeft(r) })}
                  </p>
                </div>
                <div className="flex gap-2">
                  <form
                    action={answerRequestAction.bind(null, r.id, "accepted")}
                    className="flex-1"
                  >
                    <button className="bg-primary text-primary-ink w-full rounded-xl px-4 py-2.5 text-sm font-semibold">
                      {t("accept")}
                    </button>
                  </form>
                  <form action={answerRequestAction.bind(null, r.id, "declined")}>
                    <button className="border-border rounded-xl border px-4 py-2.5 text-sm font-semibold">
                      {t("decline")}
                    </button>
                  </form>
                </div>
              </li>
            ))}
          </ul>
        </section>
      )}

      {chats.length > 0 && (
        <section className="flex flex-col gap-2">
          <h2 className="font-display text-lg font-bold">{t("chats")}</h2>
          <ul className="flex flex-col gap-2">
            {chats.map((r) => (
              <li key={r.id}>
                <Link href={`/requests/${r.id}`} className={`${row} font-semibold`}>
                  {names.get(otherParty(r, user.id))}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {outgoing.length > 0 && (
        <section className="flex flex-col gap-2">
          <h2 className="font-display text-lg font-bold">{t("outgoing")}</h2>
          <ul className="flex flex-col gap-3">
            {outgoing.map((r) => (
              <li key={r.id} className={row}>
                <div>
                  <p className="font-semibold">{names.get(r.toId)}</p>
                  <p className="text-sm">{r.message}</p>
                  <p className="text-muted mt-1 text-xs">
                    {t("waiting")} · {t("expiresIn", { hours: hoursLeft(r) })}
                  </p>
                </div>
                <form action={answerRequestAction.bind(null, r.id, "cancelled")}>
                  <button className="border-border rounded-xl border px-4 py-2 text-sm font-semibold">
                    {t("cancelRequest")}
                  </button>
                </form>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}
