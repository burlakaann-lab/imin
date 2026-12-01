import { describe, expect, it } from "vitest";
import { mockProvider } from "@/lib/payments/mock-provider";
import type { PaymentsProvider } from "@/lib/payments/provider";
import { emptyPlansData, memoryPlansStore } from "./memory-store";
import { addMonths, effectivePlan, founderSpotsLeft } from "./rules";
import { cancelPremium, claimFounder, planOf, renewDue, startPremium } from "./service";

const NOW = new Date("2026-12-01T12:00:00Z");

function setup(now = NOW) {
  const data = emptyPlansData();
  const store = memoryPlansStore(data);
  const charges: { userId: string; amount: number }[] = [];
  const base = mockProvider();
  const payments: PaymentsProvider = {
    ...base,
    charge: async (userId, amount, ref) => {
      charges.push({ userId, amount });
      return base.charge(userId, amount, ref);
    },
  };
  let clock = now;
  const d = {
    store,
    payments,
    getCard: async () => ({ brand: "visa", last4: "4242" }),
    now: () => clock,
  };
  return { d, data, charges, setNow: (x: Date) => (clock = x) };
}

describe("addMonths", () => {
  it("кінець місяця не перескакує далі", () => {
    expect(addMonths(new Date("2026-01-31T10:00:00Z"), 1).toISOString()).toBe(
      "2026-02-28T10:00:00.000Z",
    );
    expect(addMonths(new Date("2026-12-15T10:00:00Z"), 3).toISOString()).toBe(
      "2027-03-15T10:00:00.000Z",
    );
  });
});

describe("effectivePlan", () => {
  it("premium діє до дати завершення, після неї це free", () => {
    const acc = { plan: "premium" as const, premiumUntil: "2026-12-10T00:00:00Z", founderNo: null };
    expect(effectivePlan(acc, NOW)).toBe("premium");
    expect(effectivePlan(acc, new Date("2026-12-10T00:00:00Z"))).toBe("free");
  });
  it("безстроковий premium і free без змін", () => {
    expect(effectivePlan({ plan: "premium", premiumUntil: null, founderNo: null }, NOW)).toBe(
      "premium",
    );
    expect(
      effectivePlan({ plan: "free", premiumUntil: "2030-01-01T00:00:00Z", founderNo: null }, NOW),
    ).toBe("free");
  });
});

describe("засновники", () => {
  it("перші 200 отримують Premium на 3 місяці, 201-й ні", async () => {
    const { d, data } = setup();
    data.registered = Array.from({ length: 201 }, (_, i) => `u${i + 1}`);
    for (let i = 1; i <= 200; i++) expect(await claimFounder(d, `u${i}`)).toBe(i);
    expect(await claimFounder(d, "u201")).toBeNull();
    expect(await planOf(d, "u201")).toBe("free");
    expect(await planOf(d, "u1")).toBe("premium");
    expect((await d.store.getAccount("u1")).premiumUntil).toBe("2027-03-01T12:00:00.000Z");
  });
  it("уже зареєстровані справжні профілі займають місця в акції", async () => {
    const { d, data } = setup();
    // 150 людей зареєструвались раніше й нічого не забирали.
    data.registered = Array.from({ length: 150 }, (_, i) => `old${i}`);
    expect(await d.store.registeredCount()).toBe(150);
    expect(founderSpotsLeft(await d.store.registeredCount())).toBe(50);
    // Нова людина 151-ша за порядком: їй місце є.
    expect(await claimFounder(d, "new1")).not.toBeNull();
    // Після 200 зареєстрованих нові люди акцію не отримують.
    data.registered = Array.from({ length: 200 }, (_, i) => `r${i}`);
    expect(await claimFounder(d, "late")).toBeNull();
  });
  it("повторний виклик не дає другого номера й не продовжує Premium", async () => {
    const { d } = setup();
    expect(await claimFounder(d, "u1")).toBe(1);
    const until = (await d.store.getAccount("u1")).premiumUntil;
    expect(await claimFounder(d, "u1")).toBe(1);
    expect((await d.store.getAccount("u1")).premiumUntil).toBe(until);
    expect(await d.store.founderCount()).toBe(1);
  });
  it("після трьох місяців Premium закінчується", async () => {
    const { d, setNow } = setup();
    await claimFounder(d, "u1");
    setNow(new Date("2027-03-01T12:00:01Z"));
    expect(await planOf(d, "u1")).toBe("free");
  });
  it("лічильник вільних місць", () => {
    expect(founderSpotsLeft(0)).toBe(200);
    expect(founderSpotsLeft(37)).toBe(163);
    expect(founderSpotsLeft(250)).toBe(0);
  });
});

describe("підписка Premium", () => {
  it("списує 29 zł і вмикає Premium на місяць", async () => {
    const { d, charges } = setup();
    const r = await startPremium(d, "u1");
    expect(r).toEqual({ ok: true, until: "2027-01-01T12:00:00.000Z" });
    expect(charges).toEqual([{ userId: "u1", amount: 2900 }]);
    expect(await planOf(d, "u1")).toBe("premium");
  });
  it("квартал коштує 69 zł і дає 3 місяці, рік коштує 199 zł і дає 12", async () => {
    const q = setup();
    expect(await startPremium(q.d, "u1", "quarter")).toEqual({
      ok: true,
      until: "2027-03-01T12:00:00.000Z",
    });
    expect(q.charges).toEqual([{ userId: "u1", amount: 6900 }]);
    const y = setup();
    expect(await startPremium(y.d, "u1", "year")).toEqual({
      ok: true,
      until: "2027-12-01T12:00:00.000Z",
    });
    expect(y.charges).toEqual([{ userId: "u1", amount: 19900 }]);
  });
  it("без картки й з відхиленою карткою Premium не вмикається", async () => {
    const { d } = setup();
    expect(await startPremium({ ...d, getCard: async () => null }, "u1")).toEqual({
      ok: false,
      error: "cardRequired",
    });
    expect(await startPremium(d, "u1-decline")).toEqual({ ok: false, error: "cardDeclined" });
    expect(await planOf(d, "u1-decline")).toBe("free");
  });
  it("не можна підписатися вдруге, поки підписка активна", async () => {
    const { d, charges } = setup();
    await startPremium(d, "u1");
    expect(await startPremium(d, "u1")).toEqual({ ok: false, error: "already" });
    expect(charges).toHaveLength(1);
  });
  it("засновник, який оформлює підписку, не втрачає залишок безкоштовних місяців", async () => {
    const { d } = setup();
    await claimFounder(d, "u1"); // до 2027-03-01
    const r = await startPremium(d, "u1");
    expect(r).toEqual({ ok: true, until: "2027-04-01T12:00:00.000Z" });
  });
  it("скасування лишає доступ до кінця періоду, а потім план стає free", async () => {
    const { d, setNow } = setup();
    await startPremium(d, "u1");
    expect(await cancelPremium(d, "u1")).toEqual({ ok: true });
    expect(await cancelPremium(d, "u1")).toEqual({ ok: false });
    setNow(new Date("2026-12-20T00:00:00Z"));
    expect(await planOf(d, "u1")).toBe("premium");
    setNow(new Date("2027-01-02T00:00:00Z"));
    expect(await planOf(d, "u1")).toBe("free");
    // скасована підписка не продовжується планувальником
    expect(await renewDue(d)).toEqual({ renewed: 0, expired: 0 });
  });
});

describe("продовження підписок", () => {
  it("активна підписка після завершення періоду продовжується й списує ще 29 zł", async () => {
    const { d, charges, setNow } = setup();
    await startPremium(d, "u1");
    setNow(new Date("2027-01-01T12:00:00Z"));
    expect(await renewDue(d)).toEqual({ renewed: 1, expired: 0 });
    expect(charges).toHaveLength(2);
    expect((await d.store.getAccount("u1")).premiumUntil).toBe("2027-02-01T12:00:00.000Z");
  });
  it("квартальна підписка продовжується на квартал і списує 69 zł", async () => {
    const { d, charges, setNow } = setup();
    await startPremium(d, "u1", "quarter");
    setNow(new Date("2027-03-01T12:00:00Z"));
    expect(await renewDue(d)).toEqual({ renewed: 1, expired: 0 });
    expect(charges.map((c) => c.amount)).toEqual([6900, 6900]);
    expect((await d.store.getAccount("u1")).premiumUntil).toBe("2027-06-01T12:00:00.000Z");
  });
  it("до кінця періоду нічого не списується", async () => {
    const { d, charges, setNow } = setup();
    await startPremium(d, "u1");
    setNow(new Date("2026-12-31T00:00:00Z"));
    expect(await renewDue(d)).toEqual({ renewed: 0, expired: 0 });
    expect(charges).toHaveLength(1);
  });
  it("якщо картка відхилила продовження, підписка завершується й Premium гасне", async () => {
    const { d, data, setNow } = setup();
    await startPremium(d, "u1");
    data.subscriptions[0].userId = "u1-decline"; // картка стала недійсною
    data.accounts["u1-decline"] = data.accounts["u1"];
    setNow(new Date("2027-01-02T00:00:00Z"));
    expect(await renewDue(d)).toEqual({ renewed: 0, expired: 1 });
    expect(data.subscriptions[0].status).toBe("expired");
    expect(await planOf(d, "u1-decline")).toBe("free");
  });
});
