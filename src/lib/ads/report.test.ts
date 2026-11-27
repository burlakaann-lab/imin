import { describe, expect, it } from "vitest";
import { buildReport, funnel, type QuizEvent } from "./report";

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
});
