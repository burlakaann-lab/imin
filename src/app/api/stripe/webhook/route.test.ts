import { describe, expect, it, vi } from "vitest";
import { NextRequest } from "next/server";

describe("вебхук Stripe", () => {
  it("без налаштування або підпису відповідає 400", async () => {
    vi.resetModules();
    vi.stubEnv("STRIPE_SECRET_KEY", "");
    vi.stubEnv("STRIPE_WEBHOOK_SECRET", "");
    const { POST } = await import("./route");
    const response = await POST(
      new NextRequest("http://localhost/api/stripe/webhook", { method: "POST", body: "{}" }),
    );
    expect(response.status).toBe(400);
    vi.unstubAllEnvs();
  });

  it("з підробленим підписом відповідає 400", async () => {
    vi.resetModules();
    vi.stubEnv("STRIPE_SECRET_KEY", "sk_test_x");
    vi.stubEnv("STRIPE_WEBHOOK_SECRET", "whsec_x");
    const { POST } = await import("./route");
    const response = await POST(
      new NextRequest("http://localhost/api/stripe/webhook", {
        method: "POST",
        body: "{}",
        headers: { "stripe-signature": "t=1,v1=fake" },
      }),
    );
    expect(response.status).toBe(400);
    vi.unstubAllEnvs();
  });
});
