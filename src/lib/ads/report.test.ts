import { describe, expect, it } from "vitest";
import {
  buildReport,
  compareVariants,
  dailyReport,
  filterPeriod,
  funnel,
  keyOf,
  summarize,
  type QuizEvent,
} from "./report";

const ev = (session: string, step: string, campaign: string | null = "c1", source = "meta") =>
  ({ session, step, campaign, source }) as QuizEvent;

describe("звіт по рекламі", () => {
  const events = [
    ev("a", "intro"),
    ev("a", "q:wanted", null, null as unknown as string),
    ev("a", "offer", null, null as unknown as string),
    ev("a", "cta", null, null as unknown as string),
    ev("b", "intro"),
    ev("b", "q:wanted", null, null as unknown as string),
    ev("c", "intro", "c2"),
    ev("d", "intro", null, null as unknown as string), // органіка без мітки
  ];
  const people = [
    { source: "meta", campaign: "c1", profileReady: true, claimed: true },
    { source: "meta", campaign: "c1", profileReady: false, claimed: false },
    { source: "meta", campaign: null, profileReady: false, claimed: false },
  ];

  it("рахує людей квізу за кампанією сесії й ігнорує органіку", () => {
    const rows = buildReport({ events, people, spend: {} });
    const c1 = rows.find((r) => r.campaign === "c1")!;
    expect(c1).toMatchObject({ quizStarted: 2, quizOffer: 1, quizCta: 1, registered: 2 });
    expect(rows.find((r) => r.campaign === "c2")!.quizStarted).toBe(1);
    expect(rows.some((r) => r.quizStarted > 0 && r.campaign === "(без кампанії)")).toBe(false);
  });
  it("ціна за реєстрацію й за готовий профіль із витрат", () => {
    const c1 = buildReport({ events, people, spend: { c1: 20000 } }).find(
      (r) => r.campaign === "c1",
    )!;
    expect(c1.profileReady).toBe(1);
    expect(c1.claimed).toBe(1);
    expect(c1.perRegistration).toBe(10000);
    expect(c1.perProfileReady).toBe(20000);
  });
  it("без витрат ціни немає, кампанія з витратами без трафіку теж у таблиці", () => {
    const rows = buildReport({ events: [], people: [], spend: { x: 5000 } });
    expect(rows).toHaveLength(1);
    expect(rows[0].perRegistration).toBeNull();
    expect(buildReport({ events, people, spend: {} })[0].perRegistration).toBeNull();
  });
  it("воронка квізу: скільки дійшло до кожного кроку", () => {
    const f = funnel(events, "c1");
    expect(f.find((s) => s.step === "intro")).toMatchObject({ count: 2, share: 1 });
    expect(f.find((s) => s.step === "q:wanted")).toMatchObject({ count: 2, share: 1 });
    expect(f.find((s) => s.step === "cta")).toMatchObject({ count: 1, share: 0.5 });
    expect(funnel(events, null).find((s) => s.step === "intro")!.count).toBe(3);
  });

  describe("адсети й оголошення", () => {
    const e = (session: string, step: string, adset: string | null, ad: string | null) =>
      ({ session, step, campaign: "c1", source: "meta", adset, ad }) as QuizEvent;
    const evs = [
      e("a", "intro", "w25", "v1"),
      e("b", "intro", "w25", "v2"),
      e("c", "intro", "m30", "v1"),
    ];
    const ppl = [
      {
        source: "meta",
        campaign: "c1",
        adset: "w25",
        ad: "v1",
        profileReady: true,
        claimed: false,
      },
      {
        source: "meta",
        campaign: "c1",
        adset: "w25",
        ad: "v2",
        profileReady: false,
        claimed: false,
      },
      { source: "meta", campaign: "c1", profileReady: false, claimed: false },
    ];
    it("ключ рядка складається з потрібної кількості частин", () => {
      expect(keyOf("campaign", { campaign: "c1", adset: "w25" })).toBe("c1");
      expect(keyOf("adset", { campaign: "c1", adset: "w25" })).toBe("c1 / w25");
      expect(keyOf("ad", { campaign: "c1", adset: "w25", ad: "v1" })).toBe("c1 / w25 / v1");
      expect(keyOf("adset", { campaign: "c1" })).toBe("c1 / —");
    });
    it("рівень адсета ділить кампанію на адсети, а кампанія лишається одним рядком", () => {
      const byCampaign = buildReport({ events: evs, people: ppl, spend: {} });
      expect(byCampaign).toHaveLength(1);
      expect(byCampaign[0]).toMatchObject({ quizStarted: 3, registered: 3 });
      const byAdset = buildReport({ events: evs, people: ppl, spend: {}, level: "adset" });
      expect(byAdset.find((r) => r.campaign === "c1 / w25")).toMatchObject({
        quizStarted: 2,
        registered: 2,
      });
      expect(byAdset.find((r) => r.campaign === "c1 / m30")!.quizStarted).toBe(1);
      expect(byAdset.find((r) => r.campaign === "c1 / —")!.registered).toBe(1);
    });
    it("витрати адсета рахують ціну лише на його рівні", () => {
      const rows = buildReport({
        events: evs,
        people: ppl,
        spend: { "c1 / w25": 10000, c1: 99999 },
        level: "adset",
      });
      expect(rows.find((r) => r.campaign === "c1 / w25")!.perRegistration).toBe(5000);
      expect(rows.some((r) => r.campaign === "c1")).toBe(false);
    });
    it("воронка адсета рахує лише його сесії", () => {
      expect(funnel(evs, "c1 / w25", "adset").find((s) => s.step === "intro")!.count).toBe(2);
    });
  });

  describe("по днях", () => {
    const at = (iso: string) => iso;
    const e = (session: string, step: string, day: string, adset = "w25") =>
      ({
        session,
        step,
        campaign: "c1",
        source: "meta",
        adset,
        ad: "v1",
        at: at(day),
      }) as QuizEvent;
    const evs = [
      e("a", "intro", "2026-11-26T10:00:00Z"),
      e("a", "offer", "2026-11-26T10:05:00Z"),
      e("b", "intro", "2026-11-26T23:30:00Z"), // це вже 27-ге у Варшаві
      e("c", "intro", "2026-11-27T09:00:00Z", "m30"),
    ];
    const ppl = [
      {
        source: "meta",
        campaign: "c1",
        adset: "w25",
        ad: "v1",
        profileReady: true,
        claimed: true,
        at: "2026-11-27T12:00:00Z",
      },
      {
        source: "meta",
        campaign: "c1",
        adset: "m30",
        ad: "v1",
        profileReady: false,
        claimed: false,
        at: "2026-11-27T13:00:00Z",
      },
    ];
    const daily = [
      { day: "2026-11-26", key: "c1", grosze: 3000 },
      { day: "2026-11-27", key: "c1", grosze: 5000 },
      { day: "2026-11-27", key: "c1 / w25", grosze: 2000 },
    ];
    it("квіз рахується за днем першої події (за варшавським часом), реєстрація за днем реєстрації", () => {
      const rows = dailyReport({ events: evs, people: ppl, daily, level: "campaign", key: null });
      expect(rows.map((r) => r.day)).toEqual(["2026-11-27", "2026-11-26"]);
      expect(rows[1]).toMatchObject({
        quizStarted: 1,
        quizOffer: 1,
        registered: 0,
        spendGrosze: 3000,
      });
      expect(rows[0]).toMatchObject({ quizStarted: 2, registered: 2, profileReady: 1, claimed: 1 });
      expect(rows[0].spendGrosze).toBe(5000);
      expect(rows[0].perRegistration).toBe(2500);
    });
    it("рівень адсета й вибраний рядок беруть лише свої витрати й людей", () => {
      const rows = dailyReport({
        events: evs,
        people: ppl,
        daily,
        level: "adset",
        key: "c1 / w25",
      });
      expect(rows).toHaveLength(2);
      const d27 = rows.find((r) => r.day === "2026-11-27")!;
      expect(d27).toMatchObject({ quizStarted: 1, registered: 1, spendGrosze: 2000 });
      expect(d27.perRegistration).toBe(2000);
    });
    it("події без дати не потрапляють у звіт по днях", () => {
      const noDate = [{ session: "z", step: "intro", campaign: "c1", source: "meta" } as QuizEvent];
      expect(
        dailyReport({ events: noDate, people: [], daily: [], level: "campaign", key: null }),
      ).toEqual([]);
    });
  });

  describe("період і конверсії", () => {
    const ev = (session: string, step: string, at: string) =>
      ({ session, step, campaign: "c1", source: "meta", at }) as QuizEvent;
    const events = [
      ev("a", "intro", "2026-11-25T10:00:00Z"),
      ev("b", "intro", "2026-11-26T10:00:00Z"),
      ev("b", "offer", "2026-11-26T10:10:00Z"),
      ev("c", "intro", "2026-11-27T10:00:00Z"),
      ev("c", "offer", "2026-11-27T10:10:00Z"),
      ev("c", "cta", "2026-11-27T10:12:00Z"),
    ];
    const people = [
      {
        source: "meta",
        campaign: "c1",
        profileReady: true,
        claimed: false,
        at: "2026-11-27T12:00:00Z",
      },
      {
        source: "meta",
        campaign: "c1",
        profileReady: false,
        claimed: false,
        at: "2026-11-26T12:00:00Z",
      },
    ];
    const daily = [
      { day: "2026-11-26", key: "c1", grosze: 4000 },
      { day: "2026-11-27", key: "c1", grosze: 6000 },
    ];
    it("період відсікає все поза межами, включно з обома днями", () => {
      const r = filterPeriod({ events, people, daily }, { from: "2026-11-26", to: "2026-11-27" });
      expect(new Set(r.events.map((e) => e.session))).toEqual(new Set(["b", "c"]));
      expect(r.people).toHaveLength(2);
      expect(r.daily).toHaveLength(2);
      const one = filterPeriod({ events, people, daily }, { from: "2026-11-27", to: "2026-11-27" });
      expect(one.events.every((e) => e.session === "c")).toBe(true);
      expect(one.people).toHaveLength(1);
      expect(one.daily).toEqual([daily[1]]);
    });
    it("без періоду нічого не відсікається", () => {
      expect(filterPeriod({ events, people, daily }, { from: null, to: null }).events).toHaveLength(
        6,
      );
    });
    it("ціна й конверсія кожного етапу за вибраний період", () => {
      const f = filterPeriod({ events, people, daily }, { from: "2026-11-26", to: "2026-11-27" });
      const days = dailyReport({ ...f, level: "campaign", key: null });
      const { spendGrosze, stages } = summarize(days);
      expect(spendGrosze).toBe(10000);
      const by = Object.fromEntries(stages.map((s) => [s.key, s]));
      expect(by.quizStarted).toMatchObject({ count: 2, cost: 5000, fromPrev: null });
      expect(by.quizOffer).toMatchObject({ count: 2, cost: 5000, fromPrev: 1, fromStart: 1 });
      expect(by.quizCta).toMatchObject({ count: 1, cost: 10000, fromPrev: 0.5, fromStart: 0.5 });
      expect(by.registered).toMatchObject({ count: 2, cost: 5000, fromPrev: 2 });
      expect(by.profileReady).toMatchObject({ count: 1, cost: 10000, fromPrev: 0.5 });
      expect(by.claimed).toMatchObject({ count: 0, cost: null });
    });
    it("без витрат ціни немає, без людей конверсії немає", () => {
      const { spendGrosze, stages } = summarize([]);
      expect(spendGrosze).toBeNull();
      expect(stages.every((s) => s.cost === null && s.fromPrev === null)).toBe(true);
    });
  });

  describe("другий квіз (/start2)", () => {
    const events = [
      ev("a", "intro"),
      ev("a", "offer"),
      ev("a", "cta"),
      ev("b", "intro"),
      ev("c", "v2:intro"),
      ev("c", "v2:email"),
      ev("c", "v2:cta"),
      ev("d", "v2:intro"),
      ev("d", "v2:age"),
      ev("e", "v2:intro"),
      ev("e", "v2:email"),
    ];
    it("порівнює квізи за трьома віхами", () => {
      const [v1, v2] = compareVariants(events, null);
      expect(v1).toMatchObject({ started: 2, reachedEnd: 1, cta: 1, endShare: 0.5, ctaShare: 0.5 });
      expect(v2).toMatchObject({ started: 3, reachedEnd: 2, cta: 1 });
      expect(v2.ctaShare).toBeCloseTo(1 / 3);
    });
    it("без початку квізу часток немає", () => {
      expect(compareVariants([], null)[1]).toMatchObject({
        started: 0,
        endShare: null,
        ctaShare: null,
      });
    });
    it("воронка другого квізу йде від його старту", () => {
      const steps = funnel(events, null, "campaign", "v2");
      expect(steps[0]).toMatchObject({ step: "v2:intro", count: 3, share: 1 });
      expect(steps.find((s) => s.step === "v2:age")?.count).toBe(1);
      expect(steps.find((s) => s.step === "v2:cta")?.count).toBe(1);
    });
    it("в таблиці кампаній обидва квізи рахуються разом", () => {
      const [row] = buildReport({ events, people: [], spend: {} });
      expect(row).toMatchObject({ quizStarted: 5, quizOffer: 3, quizCta: 2 });
    });
  });
});
