import { afterEach, describe, expect, it, vi } from "vitest";

afterEach(() => {
  vi.unstubAllEnvs();
  vi.resetModules();
});

async function load(supabase: boolean) {
  vi.resetModules();
  vi.doMock("@/lib/auth/mode", () => ({ supabaseConfigured: supabase }));
  return (await import("./purchase")).premiumPurchaseEnabled;
}

describe("покупка Premium", () => {
  it("у мок-режимі відкрита", async () => {
    expect((await load(false))()).toBe(true);
  });
  it("у живому режимі закрита, доки не ввімкнено PREMIUM_PURCHASE=true", async () => {
    const enabled = await load(true);
    expect(enabled()).toBe(false);
    vi.stubEnv("PREMIUM_PURCHASE", "true");
    expect(enabled()).toBe(true);
  });
});
