import { afterEach, describe, expect, it, vi } from "vitest";

afterEach(() => {
  vi.unstubAllEnvs();
  vi.resetModules();
});

describe("демо-дані", () => {
  it("у мок-режимі (без Supabase) нічого не ховається", async () => {
    vi.resetModules();
    vi.doMock("@/lib/auth/mode", () => ({ supabaseConfigured: false }));
    const { demoHidden, hiddenDemoIds } = await import("./demo");
    expect(demoHidden()).toBe(false);
    expect((await hiddenDemoIds()).size).toBe(0);
  });

  it("у живому режимі демо сховані, а SHOW_DEMO=true їх повертає", async () => {
    vi.resetModules();
    vi.doMock("@/lib/auth/mode", () => ({ supabaseConfigured: true }));
    const { demoHidden } = await import("./demo");
    expect(demoHidden()).toBe(true);
    vi.stubEnv("SHOW_DEMO", "true");
    expect(demoHidden()).toBe(false);
  });
});
