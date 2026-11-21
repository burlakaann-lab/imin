import { describe, expect, it } from "vitest";
import {
  autoReleaseAt,
  holdDueAt,
  holdImmediately,
  isEarlyCancel,
  nextDepositState,
} from "./deposit";

const START = "2026-12-10T18:00:00Z";
const at = (iso: string) => new Date(iso);

describe("коли ставити утримання", () => {
  it("за 6 днів до початку", () => {
    expect(holdDueAt(START).toISOString()).toBe("2026-12-04T18:00:00.000Z");
  });
  it("запис за 6 днів і ближче: утримання одразу; далі: лише картка", () => {
    expect(holdImmediately(START, at("2026-12-05T10:00:00Z"))).toBe(true);
    expect(holdImmediately(START, at("2026-12-04T18:00:00Z"))).toBe(true);
    expect(holdImmediately(START, at("2026-12-01T10:00:00Z"))).toBe(false);
  });
});

describe("скасування учасником", () => {
  it("рівно за 24 години ще безкоштовно, пізніше вже ні", () => {
    expect(isEarlyCancel(START, at("2026-12-09T18:00:00Z"))).toBe(true);
    expect(isEarlyCancel(START, at("2026-12-09T18:00:01Z"))).toBe(false);
  });
});

describe("автозвільнення", () => {
  it("через 48 годин після завершення події", () => {
    // 18:00 + 2 год = 20:00, плюс 48 год
    expect(autoReleaseAt(START, 120).toISOString()).toBe("2026-12-12T20:00:00.000Z");
  });
});

describe("стани застави", () => {
  it("шлях присутності: картка → утримання → звільнено", () => {
    const held = nextDepositState("card_saved", "hold_placed");
    expect(held).toBe("held");
    expect(nextDepositState(held!, "present")).toBe("released");
  });
  it("неявка списує заставу", () => {
    expect(nextDepositState("held", "absent")).toBe("captured");
  });
  it("пізнє скасування це неявка, раннє безкоштовне", () => {
    expect(nextDepositState("held", "cancel_late")).toBe("captured");
    expect(nextDepositState("held", "cancel_early")).toBe("released");
  });
  it("якщо подію скасував організатор, завжди звільняємо", () => {
    expect(nextDepositState("held", "host_cancelled")).toBe("released");
    expect(nextDepositState("card_saved", "host_cancelled")).toBe("released");
  });
  it("автозвільнення працює, якщо організатор нічого не позначив", () => {
    expect(nextDepositState("held", "auto_release")).toBe("released");
  });
  it("відхилене утримання дає стан failed", () => {
    expect(nextDepositState("card_saved", "hold_failed")).toBe("failed");
  });
  it("кінцевий стан не міняється, тож звільнене вдруге не спишеться", () => {
    for (const s of ["released", "captured", "failed"] as const) {
      expect(nextDepositState(s, "absent")).toBeNull();
      expect(nextDepositState(s, "present")).toBeNull();
      expect(nextDepositState(s, "auto_release")).toBeNull();
    }
  });
  it("без застави (none) переходів немає", () => {
    expect(nextDepositState("none", "absent")).toBeNull();
  });
});
