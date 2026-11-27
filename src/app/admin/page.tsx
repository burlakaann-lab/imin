import Link from "next/link";
import { getLocale, getTranslations } from "next-intl/server";
import { FOUNDERS } from "@/config/plans";
import {
  removeCommunityAction,
  removeEventAction,
  resolveReportAction,
  setSuspendedAction,
} from "@/lib/admin/actions";
import { requireAdmin } from "@/lib/admin/guard";
import { countReferrals, countUtm, listReferrals } from "@/lib/admin/referrals";
import { searchUsers } from "@/lib/admin/users";
import { getCommunitiesStore } from "@/lib/communities/store";
import { formatPln } from "@/lib/events/format";
import { getEventsStore } from "@/lib/events/store";
import { formatWarsaw } from "@/lib/events/time";
import { getNotificationsStore } from "@/lib/notifications/store";
import { getPlansStore } from "@/lib/plans/store";
import { getSafetyStore } from "@/lib/safety/store";

const box = "bg-surface border-border flex flex-col gap-3 rounded-2xl border p-4";
const btn = "border-border rounded-lg border px-3 py-1.5 text-sm font-semibold";

export default async function AdminPage(props: PageProps<"/admin">) {
  await requireAdmin();
  const t = await getTranslations("admin");
  const ot = await getTranslations("onboarding");
  const locale = await getLocale();
  const params = await props.searchParams;
  const q = typeof params.q === "string" ? params.q : "";

  const safety = await getSafetyStore();
  const events = await getEventsStore();
  const [users, reports, audit, allEvents, communities, founders, recent] = await Promise.all([
    searchUsers(q),
    safety.listReports("open"),
    safety.listAudit(15),
    events.listEvents(),
    (await getCommunitiesStore()).list(),
    (await getPlansStore()).founderCount(),
    (await getNotificationsStore()).listRecent(15),
  ]);

  const referralRows = await listReferrals();
  const referrals = countReferrals(referralRows);
  const utm = countUtm(referralRows);

  // Огляд платежів: сума комісії й виплат організаторам.
  const ledger = await events.ledgerAll();
  const sum = (key: "grossGrosze" | "commissionGrosze" | "hostNetGrosze") =>
    ledger.reduce((s, l) => s + l[key], 0);
  const when = (iso: string) => formatWarsaw(iso, locale);

  return (
    <div className="flex flex-col gap-6">
      <h1 className="font-display text-3xl font-extrabold">{t("title")}</h1>

      <section className="grid grid-cols-2 gap-3 sm:grid-cols-4" aria-label={t("stats")}>
        {[
          [t("founders"), `${founders} / ${FOUNDERS.limit}`],
          [t("grossTotal"), formatPln(sum("grossGrosze"))],
          [t("commissionTotal"), formatPln(sum("commissionGrosze"))],
          [t("openReports"), String(reports.length)],
        ].map(([label, value]) => (
          <div key={label} className={box}>
            <p className="text-muted text-xs">{label}</p>
            <p className="font-display text-2xl font-extrabold" data-testid={`stat-${label}`}>
              {value}
            </p>
          </div>
        ))}
      </section>

      <Link
        href="/admin/ads"
        className="bg-surface border-border rounded-2xl border px-4 py-3 font-semibold underline"
      >
        {t("adsLink")}
      </Link>

      <section className={box} data-testid="referrals">
        <h2 className="font-display text-lg font-bold">{t("referrals.title")}</h2>
        {referrals.total === 0 ? (
          <p className="text-muted text-sm">{t("referrals.empty")}</p>
        ) : (
          <ul className="flex flex-col gap-1.5 text-sm">
            {Object.entries(referrals.counts)
              .filter(([, n]) => n > 0)
              .sort((a, b) => b[1] - a[1])
              .map(([source, n]) => (
                <li key={source} className="flex justify-between gap-3">
                  <span>
                    {source === "other" ? t("referrals.other") : ot(`options.referral.${source}`)}
                  </span>
                  <span className="font-semibold">
                    {n} · {Math.round((n / referrals.total) * 100)}%
                  </span>
                </li>
              ))}
            <li className="text-muted flex justify-between gap-3">
              <span>{t("referrals.none")}</span>
              <span>{referrals.none}</span>
            </li>
          </ul>
        )}
        {utm.length > 0 && (
          <div className="border-border border-t pt-3 text-sm">
            <p className="text-muted mb-1.5">{t("referrals.utm")}</p>
            <ul className="flex flex-col gap-1.5">
              {utm.map(([name, n]) => (
                <li key={name} className="flex justify-between gap-3">
                  <span>{name}</span>
                  <span className="font-semibold">{n}</span>
                </li>
              ))}
            </ul>
          </div>
        )}
        <a href="/api/admin/referrals" download className={`${btn} w-fit`}>
          {t("referrals.csv")}
        </a>
      </section>

      <section className={box}>
        <h2 className="font-display text-lg font-bold">{t("reports")}</h2>
        {reports.length === 0 && <p className="text-muted text-sm">{t("noReports")}</p>}
        <ul className="flex flex-col gap-3">
          {reports.map((r) => (
            <li
              key={r.id}
              className="border-border flex flex-col gap-1 border-t pt-3 text-sm"
              data-testid="report-row"
            >
              <p className="font-semibold">
                {t(`targets.${r.targetType}`)} · {t(`reasons.${r.reason}`)}
              </p>
              <p className="text-muted break-all">
                id: {r.targetId}
                {r.context ? ` · ${r.context}` : ""}
              </p>
              {r.comment && <p>{r.comment}</p>}
              <p className="text-muted text-xs">{when(r.createdAt)}</p>
              <div className="flex gap-2">
                <form action={resolveReportAction.bind(null, r.id, "resolved")}>
                  <button className={btn}>{t("resolve")}</button>
                </form>
                <form action={resolveReportAction.bind(null, r.id, "dismissed")}>
                  <button className={btn}>{t("dismiss")}</button>
                </form>
              </div>
            </li>
          ))}
        </ul>
      </section>

      <section className={box}>
        <h2 className="font-display text-lg font-bold">{t("users")}</h2>
        <form className="flex gap-2" role="search">
          <input
            name="q"
            defaultValue={q}
            aria-label={t("search")}
            placeholder={t("search")}
            className="border-border bg-bg min-w-0 flex-1 rounded-xl border px-3 py-2"
          />
          <button className={btn}>{t("find")}</button>
        </form>
        <ul className="flex flex-col gap-2">
          {users.map((u) => (
            <li
              key={u.id}
              className="border-border flex items-center justify-between gap-3 border-t pt-2 text-sm"
              data-testid="user-row"
            >
              <span className="min-w-0">
                <span className="block font-semibold">
                  {u.firstName ?? "?"}
                  {u.suspended ? ` · ${t("suspended")}` : ""}
                </span>
                <span className="text-muted block truncate">
                  {u.email ?? u.id} · {u.plan}
                  {u.founderNo ? ` · #${u.founderNo}` : ""}
                </span>
              </span>
              <form action={setSuspendedAction.bind(null, u.id, !u.suspended)}>
                <button className={btn}>{u.suspended ? t("unsuspend") : t("suspend")}</button>
              </form>
            </li>
          ))}
        </ul>
      </section>

      <section className={box}>
        <h2 className="font-display text-lg font-bold">{t("events")}</h2>
        <ul className="flex flex-col gap-2">
          {allEvents
            .filter((e) => e.status === "published")
            .map((e) => (
              <li
                key={e.id}
                className="border-border flex items-center justify-between gap-3 border-t pt-2 text-sm"
              >
                <span className="min-w-0 truncate">
                  {e.title} · {when(e.startsAt)}
                </span>
                <form action={removeEventAction.bind(null, e.id)}>
                  <button className={btn}>{t("remove")}</button>
                </form>
              </li>
            ))}
        </ul>
      </section>

      <section className={box}>
        <h2 className="font-display text-lg font-bold">{t("communities")}</h2>
        <ul className="flex flex-col gap-2">
          {communities.map((c) => (
            <li
              key={c.id}
              className="border-border flex items-center justify-between gap-3 border-t pt-2 text-sm"
            >
              <span className="min-w-0 truncate">{c.name}</span>
              {c.isSeed ? (
                <span className="text-muted text-xs">{t("seed")}</span>
              ) : (
                <form action={removeCommunityAction.bind(null, c.id)}>
                  <button className={btn}>{t("remove")}</button>
                </form>
              )}
            </li>
          ))}
        </ul>
      </section>

      <section className={box}>
        <h2 className="font-display text-lg font-bold">{t("notificationLog")}</h2>
        <ul className="text-sm">
          {recent.map((n) => (
            <li key={n.id} className="border-border border-t py-1.5">
              {when(n.createdAt)} · {n.type} · {n.userId.slice(0, 8)} ·{" "}
              {n.pushSentAt ? t("pushSent") : t("pushPending")}
            </li>
          ))}
        </ul>
      </section>

      <section className={box}>
        <h2 className="font-display text-lg font-bold">{t("auditLog")}</h2>
        <ul className="text-sm">
          {audit.map((a) => (
            <li key={a.id} className="border-border border-t py-1.5">
              {when(a.createdAt)} · {a.action} · {a.targetType}:{a.targetId.slice(0, 8)}
              {a.note ? ` · ${a.note}` : ""}
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
