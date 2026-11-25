import { describe, expect, it } from "vitest";
import { MOCK_BANK_CODE, mockProvider } from "./mock-provider";

describe("перевірка картки через банк (мок)", () => {
  const p = mockProvider();

  it("правильний код підтверджує картку", async () => {
    const started = await p.startCardVerification("u1");
    if (!started.ok) throw new Error("не стартувало");
    expect((await p.confirmCardVerification("u1", started.id, MOCK_BANK_CODE)).ok).toBe(true);
  });

  it("неправильний код чи чужий запит не проходять", async () => {
    const started = await p.startCardVerification("u1");
    if (!started.ok) throw new Error("не стартувало");
    expect((await p.confirmCardVerification("u1", started.id, "000000")).ok).toBe(false);
    expect((await p.confirmCardVerification("u2", started.id, MOCK_BANK_CODE)).ok).toBe(false);
  });

  it("відхилена картка не стартує", async () => {
    expect((await p.startCardVerification("u1-decline")).ok).toBe(false);
  });
});
