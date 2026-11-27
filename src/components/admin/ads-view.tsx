import Link from "next/link";
import { getTranslations } from "next-intl/server";
import { setSpendAction } from "@/lib/ads/actions";
import { buildReport, dailyReport, funnel, LEVELS, type Level } from "@/lib/ads/report";
import { warsawDate } from "@/lib/events/calendar";
import { getAdsStore } from "@/lib/ads/store";
import { formatPln } from "@/lib/events/format";

const box = "bg-surface border-border flex flex-col gap-3 rounded-2xl border p-4";
const warsawToday = () => warsawDate(Date.now());
const cell = "px-3 py-2 text-right whitespace-nowrap";
const money = (grosze: number | null) => (grosze === null ? "—" : `${formatPln(grosze)} zł`);

export async function AdsView({
  basePath,
  campaign,
  level,
  backHref,
}: {
  basePath: string;
  campaign: string | null;
  level: Level;
  backHref?: string;
}) {
  const t = await getTranslations("ads");
  const chosen = campaign;
  const query = (key: string) =>
    new URLSearchParams({ ...(level === "campaign" ? {} : { level }), campaign: key }).toString();

  const store = getAdsStore();
  const [events, people, legacySpend, daily] = await Promise.all([
    store.listQuizEvents(),
    store.people(),
    store.spend(),
    store.spendDaily(),
  ]);
  // Усього витрачено на рядок = старі суми без розбивки + витрати по днях.
  const spend = { ...legacySpend };
  for (const d of daily) spend[d.key] = (spend[d.key] ?? 0) + d.grosze;
  const today = warsawToday();
  const rows = buildReport({ events, people, spend, level });
  const steps = funnel(events, chosen, level);
  const days = dailyReport({ events, people, daily, level, key: chosen });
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
            href={l === "campaign" ? basePath : `${basePath}?level=${l}`}
            aria-current={level === l ? "page" : undefined}
            className={`rounded-full px-4 py-1.5 text-sm font-semibold ${
              level === l ? "bg-ink text-bg" : "text-body"
            }`}
          >
            {t(`level.${l}`)}
          </Link>
        ))}
      </nav>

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
                      "claimed",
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
                      <Link href={`${basePath}?${query(r.campaign)}`}>{r.campaign}</Link>
                    </td>
                    <td className={cell}>{r.quizStarted}</td>
                    <td className={cell}>{r.quizOffer}</td>
                    <td className={cell}>{r.quizCta}</td>
                    <td className={cell}>{r.registered}</td>
                    <td className={cell}>{r.profileReady}</td>
                    <td className={cell}>{r.claimed}</td>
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
              href={level === "campaign" ? basePath : `${basePath}?level=${level}`}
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
                      "claimed",
                      "spend",
                      "perRegistration",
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
                    <td className={cell}>{d.claimed}</td>
                    <td className={cell}>{money(d.spendGrosze)}</td>
                    <td className={cell}>{money(d.perRegistration)}</td>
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
