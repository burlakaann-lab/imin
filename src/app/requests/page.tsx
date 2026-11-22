import Link from "next/link";
import { getLocale, getTranslations } from "next-intl/server";
import { requestChatSummaries } from "@/lib/chat/inbox";
import { previewOf } from "@/lib/chat/rules";
import { Avatar } from "@/components/requests/avatar";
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

  const ids = [...new Set(requests.map((r) => otherParty(r, user.id)))];
  const [profiles, summaries] = await Promise.all([
    Promise.all(ids.map((id) => social.profileOf(id))),
    requestChatSummaries(
      user.id,
      requests.filter((r) => r.status === "accepted"),
    ),
  ]);
  const names = new Map(ids.map((id, i) => [id, profiles[i]?.firstName ?? "?"]));
  const photos = new Map(ids.map((id, i) => [id, profiles[i]?.photos[0]?.id ?? null]));
  const locale = await getLocale();
  const clock = (iso: string) => {
    const d = new Date(iso);
    const sameDay = d.toDateString() === now.toDateString();
    return new Intl.DateTimeFormat(
      locale,
      sameDay ? { timeStyle: "short" } : { day: "numeric", month: "short" },
    ).format(d);
  };

  const incoming = requests.filter(
    (r) => r.toId === user.id && effectiveStatus(r, now) === "pending",
  );
  const outgoing = requests.filter(
    (r) => r.fromId === user.id && effectiveStatus(r, now) === "pending",
  );
  const activity = (r: ChatRequest) => summaries.get(r.id)?.last.createdAt ?? r.createdAt;
  const chats = requests
    .filter((r) => r.status === "accepted")
    .sort((a, b) => activity(b).localeCompare(activity(a)));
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
                <div className="flex gap-3">
                  <Avatar
                    name={names.get(r.fromId) ?? "?"}
                    photoId={photos.get(r.fromId) ?? null}
                  />
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold">{names.get(r.fromId)}</p>
                    <p className="text-sm break-words">{r.message}</p>
                    <p className="text-muted mt-1 text-xs">
                      {t("expiresIn", { hours: hoursLeft(r) })}
                    </p>
                  </div>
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
            {chats.map((r) => {
              const other = otherParty(r, user.id);
              const summary = summaries.get(r.id);
              const last = summary?.last;
              const preview = last
                ? `${last.senderId === user.id ? t("you") : ""}${previewOf(last)}`
                : `${r.fromId === user.id ? t("you") : ""}${r.message}`;
              return (
                <li key={r.id}>
                  <Link
                    href={`/requests/${r.id}`}
                    className="bg-surface border-border flex items-center gap-3 rounded-2xl border p-3"
                  >
                    <Avatar name={names.get(other) ?? "?"} photoId={photos.get(other) ?? null} />
                    <div className="min-w-0 flex-1">
                      <div className="flex items-baseline justify-between gap-2">
                        <p className="truncate font-semibold">{names.get(other)}</p>
                        <span className="text-muted shrink-0 text-xs">
                          {clock(last?.createdAt ?? r.createdAt)}
                        </span>
                      </div>
                      <div className="flex items-center justify-between gap-2">
                        <p
                          className={`truncate text-sm ${
                            summary?.unread ? "font-semibold" : "text-muted"
                          }`}
                        >
                          {preview}
                        </p>
                        {Boolean(summary?.unread) && (
                          <span
                            data-testid="chat-unread"
                            aria-label={t("newBadge", { count: summary!.unread })}
                            className="min-w-5 shrink-0 rounded-full bg-red-600 px-1.5 text-center text-xs leading-5 font-bold text-white"
                          >
                            {summary!.unread > 99 ? "99+" : summary!.unread}
                          </span>
                        )}
                      </div>
                    </div>
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>
      )}

      {outgoing.length > 0 && (
        <section className="flex flex-col gap-2">
          <h2 className="font-display text-lg font-bold">{t("outgoing")}</h2>
          <ul className="flex flex-col gap-3">
            {outgoing.map((r) => (
              <li key={r.id} className={row}>
                <div className="flex gap-3">
                  <Avatar name={names.get(r.toId) ?? "?"} photoId={photos.get(r.toId) ?? null} />
                  <div className="min-w-0 flex-1">
                    <p className="font-semibold">{names.get(r.toId)}</p>
                    <p className="text-sm break-words">{r.message}</p>
                    <p className="text-muted mt-1 text-xs">
                      {t("waiting")} · {t("expiresIn", { hours: hoursLeft(r) })}
                    </p>
                  </div>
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
