import { describe, expect, it } from "vitest";
import { buildReport, funnel, keyOf, type QuizEvent } from "./report";

const ev = (session: string, step: string, campaign: string | null = "c1", source = "meta") =>
  ({ session, step, campaign, source }) as QuizEvent;

describe("звіт по рекламі", () => {
  const events = [
    ev("a", "intro"),
    ev("a", "q:time", null, null as unknown as string),
    ev("a", "offer", null, null as unknown as string),
    ev("a", "cta", null, null as unknown as string),
    ev("b", "intro"),
    ev("b", "q:time", null, null as unknown as string),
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
    expect(f.find((s) => s.step === "q:time")).toMatchObject({ count: 2, share: 1 });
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
});
