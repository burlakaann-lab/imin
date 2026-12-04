import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { setSpendAction } from "@/lib/ads/actions";
import {
  buildReport,
  dailyReport,
  filterPeriod,
  compareVariants,
  funnel,
  LEVELS,
  summarize,
  type Level,
  type Period,
} from "@/lib/ads/report";
import { warsawDate } from "@/lib/events/calendar";
import { getAdsStore } from "@/lib/ads/store";
import { formatPln } from "@/lib/events/format";

const box = "bg-surface border-border flex flex-col gap-3 rounded-2xl border p-4";
const warsawToday = () => warsawDate(Date.now());
const pct = (v: number | null) => (v === null ? "—" : `${Math.round(v * 1000) / 10}%`);
function shiftDay(date: string, delta: number): string {
  return new Date(Date.parse(`${date}T00:00:00Z`) + delta * 86_400_000).toISOString().slice(0, 10);
}
const cell = "px-3 py-2 text-right whitespace-nowrap";
const money = (grosze: number | null) => (grosze === null ? "—" : `${formatPln(grosze)} zł`);

export async function AdsView({
  basePath,
  campaign,
  level,
  period,
  backHref,
  exportHref,
}: {
  basePath: string;
  campaign: string | null;
  level: Level;
  period: Period;
  backHref?: string;
  /** Адреса вивантаження CSV; без неї кнопки нема. */
  exportHref?: string;
}) {
  const t = await getTranslations("ads");
  const chosen = campaign;
  // Адреса зі збереженням рівня й періоду; `extra` додає або перекриває параметри.
  const href = (extra: Record<string, string | null> = {}) => {
    const p = new URLSearchParams();
    const all: Record<string, string | null> = {
      level: level === "campaign" ? null : level,
      from: period.from,
      to: period.to,
      campaign: chosen,
      ...extra,
    };
    for (const [k, v] of Object.entries(all)) if (v) p.set(k, v);
    const q = p.toString();
    return q ? `${basePath}?${q}` : basePath;
  };

  const store = getAdsStore();
  const [allEvents, allPeople, legacySpend, allDaily] = await Promise.all([
    store.listQuizEvents(),
    store.people(),
    store.spend(),
    store.spendDaily(),
  ]);
  const { events, people, daily } = filterPeriod(
    { events: allEvents, people: allPeople, daily: allDaily },
    period,
  );
  const periodSet = Boolean(period.from || period.to);
  // Усього витрачено на рядок = витрати по днях у періоді (+ старі суми без дат, коли період не вибрано).
  const spend: Record<string, number> = periodSet ? {} : { ...legacySpend };
  for (const d of daily) spend[d.key] = (spend[d.key] ?? 0) + d.grosze;
  const today = warsawToday();
  const rows = buildReport({ events, people, spend, level });
  const steps = funnel(events, chosen, level);
  const steps2 = funnel(events, chosen, level, "v2");
  const variants = compareVariants(events, chosen, level);
  const days = dailyReport({ events, people, daily, level, key: chosen });
  const legacyForSummary = periodSet
    ? 0
    : Object.entries(legacySpend)
        .filter(([k]) =>
          chosen ? k === chosen : k.split(" / ").length === LEVELS.indexOf(level) + 1,
        )
        .reduce((s, [, v]) => s + v, 0);
  const summary = summarize(days, legacyForSummary);
  // Для вибраного рядка завжди є сьогоднішній день, щоб було куди вписати витрати.
  if (chosen && !days.some((d) => d.day === today))
    days.unshift({
      day: today,
      quizStarted: 0,
      quizOffer: 0,
      quizCta: 0,
      registered: 0,
      profileReady: 0,
      claimed: 0,
      spendGrosze: null,
      perRegistration: null,
      perProfileReady: null,
    });
  const total = rows.reduce(
    (s, r) => ({
      started: s.started + r.quizStarted,
      registered: s.registered + r.registered,
      ready: s.ready + r.profileReady,
      claimed: s.claimed + r.claimed,
      spend: s.spend + (r.spendGrosze ?? 0),
    }),
    { started: 0, registered: 0, ready: 0, claimed: 0, spend: 0 },
  );

  return (
    <div className="flex flex-col gap-6">
      <header className="flex flex-wrap items-baseline justify-between gap-2">
        <h1 className="font-display text-3xl font-extrabold">{t("title")}</h1>
        {exportHref && (
          <a
            href={`${exportHref}${period.from || period.to ? `?${new URLSearchParams({ ...(period.from ? { from: period.from } : {}), ...(period.to ? { to: period.to } : {}) })}` : ""}`}
            className="bg-primary text-primary-ink rounded-full px-4 py-1.5 text-sm font-semibold"
            data-testid="csv-export"
          >
            {t("export")}
          </a>
        )}
        {backHref && (
          <Link href={backHref} className="text-primary text-sm font-semibold underline">
            {t("back")}
          </Link>
        )}
      </header>
      <p className="text-muted text-sm">{t("hint")}</p>
      <nav aria-label={t("level.label")} className="bg-fill flex w-fit gap-1 rounded-full p-1">
        {LEVELS.map((l) => (
          <Link
            key={l}
            href={href({ level: l === "campaign" ? null : l, campaign: null })}
            aria-current={level === l ? "page" : undefined}
            className={`rounded-full px-4 py-1.5 text-sm font-semibold ${
              level === l ? "bg-ink text-bg" : "text-body"
            }`}
          >
            {t(`level.${l}`)}
          </Link>
        ))}
      </nav>

      <form method="get" action={basePath} className="flex flex-wrap items-end gap-2">
        {level !== "campaign" && <input type="hidden" name="level" value={level} />}
        {chosen && <input type="hidden" name="campaign" value={chosen} />}
        <label className="text-muted flex flex-col gap-1 text-xs font-semibold">
          {t("period.from")}
          <input
            type="date"
            name="from"
            defaultValue={period.from ?? ""}
            className="border-border bg-bg rounded-xl border px-3 py-2 text-sm"
          />
        </label>
        <label className="text-muted flex flex-col gap-1 text-xs font-semibold">
          {t("period.to")}
          <input
            type="date"
            name="to"
            defaultValue={period.to ?? ""}
            className="border-border bg-bg rounded-xl border px-3 py-2 text-sm"
          />
        </label>
        <button className="bg-ink text-bg rounded-xl px-4 py-2 text-sm font-semibold">
          {t("period.apply")}
        </button>
        <span className="text-primary flex flex-wrap gap-3 pb-2 text-sm font-semibold">
          <Link href={href({ from: today, to: today })}>{t("period.today")}</Link>
          <Link href={href({ from: shiftDay(today, -6), to: today })}>{t("period.days7")}</Link>
          <Link href={href({ from: shiftDay(today, -29), to: today })}>{t("period.days30")}</Link>
          <Link href={href({ from: null, to: null })}>{t("period.all")}</Link>
        </span>
      </form>

      <section className={box} aria-label={t("stages.title")}>
        <h2 className="font-display text-lg font-bold">
          {t("stages.title")}
          {chosen ? `: ${chosen}` : ""}
        </h2>
        <p className="text-muted text-xs">
          {periodSet ? `${period.from ?? "…"} — ${period.to ?? "…"}` : t("period.allTime")} ·{" "}
          {t("stages.spent")}: {money(summary.spendGrosze)}
        </p>
        <div className="overflow-x-auto">
          <table className="w-full text-sm" data-testid="stages-table">
            <thead className="text-muted text-xs">
              <tr>
                <th className="px-3 py-2 text-left">{t("stages.stage")}</th>
                <th className={cell}>{t("stages.count")}</th>
                <th className={cell}>{t("stages.cost")}</th>
                <th className={cell}>{t("stages.fromPrev")}</th>
                <th className={cell}>{t("stages.fromStart")}</th>
              </tr>
            </thead>
            <tbody>
              {summary.stages.map((st) => (
                <tr key={st.key} className="border-border border-t">
                  <td className="px-3 py-2 font-semibold">{t(`cols.${st.key}`)}</td>
                  <td className={cell}>{st.count}</td>
                  <td className={cell}>{money(st.cost)}</td>
                  <td className={cell}>{pct(st.fromPrev)}</td>
                  <td className={cell}>{pct(st.fromStart)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <p className="text-muted text-xs">{t("stages.note")}</p>
      </section>

      <section className="grid grid-cols-2 gap-3 sm:grid-cols-4" aria-label={t("totals")}>
        {[
          [t("cols.quizStarted"), String(total.started)],
          [t("cols.registered"), String(total.registered)],
          [t("cols.profileReady"), String(total.ready)],
          [t("cols.spend"), money(total.spend)],
        ].map(([label, value]) => (
          <div key={label} className={box}>
            <p className="text-muted text-xs">{label}</p>
            <p className="font-display text-2xl font-extrabold">{value}</p>
          </div>
        ))}
      </section>

      <section className={box}>
        <h2 className="font-display text-lg font-bold">{t(`level.${level}`)}</h2>
        {rows.length === 0 ? (
          <p className="text-muted text-sm">{t("empty")}</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm" data-testid="ads-table">
              <thead className="text-muted text-xs">
                <tr>
                  <th className="px-3 py-2 text-left">{t(`level.${level}One`)}</th>
                  {(
                    [
                      "quizStarted",
                      "quizOffer",
                      "quizCta",
                      "registered",
                      "profileReady",
                      "spend",
                      "perRegistration",
                      "perProfileReady",
                    ] as const
                  ).map((c) => (
                    <th key={c} className={cell}>
                      {t(`cols.${c}`)}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {rows.map((r) => (
                  <tr key={r.campaign} className="border-border border-t">
                    <td className="px-3 py-2 font-semibold">
                      <Link href={href({ campaign: r.campaign })}>{r.campaign}</Link>
                    </td>
                    <td className={cell}>{r.quizStarted}</td>
                    <td className={cell}>{r.quizOffer}</td>
                    <td className={cell}>{r.quizCta}</td>
                    <td className={cell}>{r.registered}</td>
                    <td className={cell}>{r.profileReady}</td>
                    <td className={cell}>{money(r.spendGrosze)}</td>
                    <td className={cell}>{money(r.perRegistration)}</td>
                    <td className={cell}>{money(r.perProfileReady)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      <section className={box}>
        <h2 className="font-display text-lg font-bold">{t("spendTitle")}</h2>
        <form action={setSpendAction} className="flex flex-wrap gap-2">
          <input
            name="campaign"
            required
            list="campaigns"
            defaultValue={chosen ?? ""}
            placeholder="warsaw_nov_creative1"
            aria-label={t("campaignField")}
            className="border-border bg-bg min-w-0 flex-1 rounded-xl border px-3 py-2"
          />
          <datalist id="campaigns">
            {rows.map((r) => (
              <option key={r.campaign} value={r.campaign} />
            ))}
          </datalist>
          <input
            name="day"
            type="date"
            required
            defaultValue={today}
            aria-label={t("dayField")}
            className="border-border bg-bg rounded-xl border px-3 py-2"
          />
          <input
            name="amount"
            required
            inputMode="decimal"
            placeholder="120"
            aria-label={t("amountField")}
            className="border-border bg-bg w-28 rounded-xl border px-3 py-2"
          />
          <button className="bg-ink text-bg rounded-xl px-4 py-2 text-sm font-semibold">
            {t("save")}
          </button>
        </form>
        <p className="text-muted text-xs">{t("spendHint")}</p>
      </section>

      <section className={box}>
        <div className="flex flex-wrap items-center justify-between gap-2">
          <h2 className="font-display text-lg font-bold">
            {t("funnel")}
            {chosen ? `: ${chosen}` : ""}
          </h2>
          {chosen && (
            <Link
              href={href({ campaign: null })}
              className="text-primary text-sm font-semibold underline"
            >
              {t("allCampaigns")}
            </Link>
          )}
        </div>
        <ul className="flex flex-col gap-2" data-testid="funnel">
          {steps.map((s) => (
            <li key={s.step} className="flex flex-col gap-1 text-sm">
              <span className="flex justify-between gap-3">
                <span>
                  {t(`steps.${s.step.startsWith("q:") ? "question" : s.step}`, {
                    id: s.step.slice(2),
                  })}
                </span>
                <span className="font-semibold">
                  {s.count} · {Math.round(s.share * 100)}%
                </span>
              </span>
              <span className="bg-border h-2 overflow-hidden rounded-full">
                <span
                  className="bg-primary block h-full"
                  style={{ width: `${Math.round(s.share * 100)}%` }}
                />
              </span>
            </li>
          ))}
        </ul>
      </section>

      <section className={box}>
        <h2 className="font-display text-lg font-bold">{t("compare.title")}</h2>
        <p className="text-muted text-xs">{t("compare.hint")}</p>
        <div className="overflow-x-auto">
          <table className="w-full text-left text-sm" data-testid="compare">
            <thead>
              <tr className="text-muted text-xs">
                <th className="py-1 pr-3 font-medium">{t("compare.quiz")}</th>
                <th className="py-1 pr-3 font-medium">{t("compare.started")}</th>
                <th className="py-1 pr-3 font-medium">{t("compare.reachedEnd")}</th>
                <th className="py-1 font-medium">{t("compare.cta")}</th>
              </tr>
            </thead>
            <tbody>
              {variants.map((v) => (
                <tr key={v.variant} className="border-border border-t">
                  <td className="py-2 pr-3 font-semibold">
                    {v.variant === "v1" ? "/start" : "/start2"}
                  </td>
                  <td className="py-2 pr-3">{v.started}</td>
                  <td className="py-2 pr-3">
                    {v.reachedEnd}
                    {v.endShare !== null ? ` · ${Math.round(v.endShare * 100)}%` : ""}
                  </td>
                  <td className="py-2">
                    {v.cta}
                    {v.ctaShare !== null ? ` · ${Math.round(v.ctaShare * 100)}%` : ""}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section className={box}>
        <h2 className="font-display text-lg font-bold">
          {t("funnel2")}
          {chosen ? `: ${chosen}` : ""}
        </h2>
        <ul className="flex flex-col gap-2" data-testid="funnel2">
          {steps2.map((s) => (
            <li key={s.step} className="flex flex-col gap-1 text-sm">
              <span className="flex justify-between gap-3">
                <span>{s.step.slice(3)}</span>
                <span className="font-semibold">
                  {s.count} · {Math.round(s.share * 100)}%
                </span>
              </span>
              <span className="bg-border h-2 overflow-hidden rounded-full">
                <span
                  className="bg-primary block h-full"
                  style={{ width: `${Math.round(s.share * 100)}%` }}
                />
              </span>
            </li>
          ))}
        </ul>
      </section>
      <section className={box}>
        <h2 className="font-display text-lg font-bold">
          {t("byDay")}
          {chosen ? `: ${chosen}` : ""}
        </h2>
        <p className="text-muted text-xs">{t("byDayHint")}</p>
        {days.length === 0 ? (
          <p className="text-muted text-sm">{t("empty")}</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm" data-testid="days-table">
              <thead className="text-muted text-xs">
                <tr>
                  <th className="px-3 py-2 text-left">{t("cols.day")}</th>
                  {(
                    [
                      "quizStarted",
                      "quizOffer",
                      "quizCta",
                      "registered",
                      "profileReady",
                      "spend",
                      "perRegistration",
                      "perProfileReady",
                    ] as const
                  ).map((c) => (
                    <th key={c} className={cell}>
                      {t(`cols.${c}`)}
                    </th>
                  ))}
                  {chosen && <th className={cell}>{t("cols.enterSpend")}</th>}
                </tr>
              </thead>
              <tbody>
                {days.map((d) => (
                  <tr key={d.day} className="border-border border-t">
                    <td className="px-3 py-2 font-semibold whitespace-nowrap">{d.day}</td>
                    <td className={cell}>{d.quizStarted}</td>
                    <td className={cell}>{d.quizOffer}</td>
                    <td className={cell}>{d.quizCta}</td>
                    <td className={cell}>{d.registered}</td>
                    <td className={cell}>{d.profileReady}</td>
                    <td className={cell}>{money(d.spendGrosze)}</td>
                    <td className={cell}>{money(d.perRegistration)}</td>
                    <td className={cell}>{money(d.perProfileReady)}</td>
                    {chosen && (
                      <td className={cell}>
                        <form action={setSpendAction} className="flex justify-end gap-1">
                          <input type="hidden" name="campaign" value={chosen} />
                          <input type="hidden" name="day" value={d.day} />
                          <input
                            name="amount"
                            required
                            inputMode="decimal"
                            placeholder="zł"
                            defaultValue={
                              d.spendGrosze === null
                                ? ""
                                : String(d.spendGrosze / 100).replace(".", ",")
                            }
                            aria-label={`${t("amountField")}: ${d.day}`}
                            className="border-border bg-bg w-20 rounded-lg border px-2 py-1 text-right"
                          />
                          <button
                            aria-label={`${t("save")}: ${d.day}`}
                            className="bg-ink text-bg rounded-lg px-3 py-1 text-xs font-semibold"
                          >
                            {t("save")}
                          </button>
                        </form>
                      </td>
                    )}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>
    </div>
  );
}
