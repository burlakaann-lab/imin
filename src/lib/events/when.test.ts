import { describe, expect, it } from "vitest";
import { matchesWhen } from "./when";

// Середа, 2026-11-25, 12:00 за Варшавою.
const NOW = Date.parse("2026-11-25T11:00:00Z");

describe("matchesWhen", () => {
  it("сьогодні: лише той самий варшавський день", () => {
    expect(matchesWhen("2026-11-25T19:00:00Z", "today", NOW)).toBe(true);
    expect(matchesWhen("2026-11-26T09:00:00Z", "today", NOW)).toBe(false);
  });
  it("цей тиждень: найближчі 7 днів, минулого немає", () => {
    expect(matchesWhen("2026-12-01T09:00:00Z", "week", NOW)).toBe(true);
    expect(matchesWhen("2026-12-02T09:00:00Z", "week", NOW)).toBe(false);
    expect(matchesWhen("2026-11-24T09:00:00Z", "week", NOW)).toBe(false);
  });
  it("вихідні: субота й неділя, не п'ятниця", () => {
    expect(matchesWhen("2026-11-27T18:00:00Z", "weekend", NOW)).toBe(false);
    expect(matchesWhen("2026-11-28T10:00:00Z", "weekend", NOW)).toBe(true);
    expect(matchesWhen("2026-11-29T10:00:00Z", "weekend", NOW)).toBe(true);
    expect(matchesWhen("2026-12-05T10:00:00Z", "weekend", NOW)).toBe(false);
  });
  it("в неділю вихідні це сьогодні", () => {
    const sunday = Date.parse("2026-11-29T09:00:00Z");
    expect(matchesWhen("2026-11-29T15:00:00Z", "weekend", sunday)).toBe(true);
  });
});
