import { describe, expect, it } from "vitest";
import { emptyPlansData, memoryPlansStore } from "./memory-store";
import { renewDue } from "./service";
import { syncStripeSubscription } from "./stripe-premium";
import { mockProvider } from "@/lib/payments/mock-provider";

const END = Math.floor(new Date("2027-03-01T12:00:00Z").getTime() / 1000);
const sub = (over: Record<string, unknown> = {}) =>
  ({
    id: "sub_123",
    status: "active",
    cancel_at_period_end: false,
    metadata: { userId: "u1", period: "quarter" },
    items: { data: [{ current_period_end: END }] },
    ...over,
  }) as Parameters<typeof syncStripeSubscription>[1];

describe("підписка зі Stripe", () => {
  it("активна підписка вмикає Premium до кінця періоду й зберігає період", async () => {
    const store = memoryPlansStore(emptyPlansData());
    expect(await syncStripeSubscription(store, sub())).toEqual({ handled: true, status: "active" });
    expect((await store.getAccount("u1")).premiumUntil).toBe("2027-03-01T12:00:00.000Z");
    expect(await store.getSubscription("u1")).toMatchObject({
      status: "active",
      providerRef: "sub_123",
      period: "quarter",
      currentPeriodEnd: "2027-03-01T12:00:00.000Z",
    });
  });

  it("скасування в кінці періоду лишає доступ і ставить статус cancelled", async () => {
    const store = memoryPlansStore(emptyPlansData());
    await syncStripeSubscription(store, sub({ cancel_at_period_end: true }));
    expect((await store.getSubscription("u1"))?.status).toBe("cancelled");
    expect((await store.getAccount("u1")).premiumUntil).toBe("2027-03-01T12:00:00.000Z");
  });

  it("скасована чи неоплачена підписка доступу не продовжує", async () => {
    const store = memoryPlansStore(emptyPlansData());
    await syncStripeSubscription(store, sub({ status: "canceled" }));
    expect((await store.getSubscription("u1"))?.status).toBe("expired");
    expect((await store.getAccount("u1")).premiumUntil).toBeNull();
  });

  it("довший безкоштовний Premium засновника не скорочується", async () => {
    const store = memoryPlansStore(emptyPlansData());
    await store.setPremium("u1", "2027-06-01T00:00:00.000Z");
    await syncStripeSubscription(store, sub({ status: "trialing" }));
    expect((await store.getAccount("u1")).premiumUntil).toBe("2027-06-01T00:00:00.000Z");
  });

  it("без userId у metadata підписка ігнорується, повтор безпечний", async () => {
    const store = memoryPlansStore(emptyPlansData());
    expect(await syncStripeSubscription(store, sub({ metadata: {} }))).toEqual({ handled: false });
    await syncStripeSubscription(store, sub());
    await syncStripeSubscription(store, sub());
    expect((await store.listSubscriptions()).length).toBe(1);
  });

  it("планувальник не списує з підписок Stripe: ними керує Stripe", async () => {
    const store = memoryPlansStore(emptyPlansData());
    await syncStripeSubscription(store, sub());
    const charges: number[] = [];
    const base = mockProvider();
    const payments = {
      ...base,
      charge: async (...a: Parameters<typeof base.charge>) => {
        charges.push(a[1]);
        return base.charge(...a);
      },
    };
    const result = await renewDue({
      store,
      payments,
      getCard: async () => ({ brand: "visa", last4: "4242" }),
      now: () => new Date("2027-04-01T00:00:00Z"),
    });
    expect(result).toEqual({ renewed: 0, expired: 0 });
    expect(charges).toEqual([]);
  });
});
