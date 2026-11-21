import { describe, expect, it } from "vitest";
import { warsawLocalToIso } from "./time";

describe("warsawLocalToIso", () => {
  it("взимку Варшава це UTC+1", () => {
    expect(warsawLocalToIso("2026-12-20T18:00")).toBe("2026-12-20T17:00:00.000Z");
  });
  it("влітку Варшава це UTC+2", () => {
    expect(warsawLocalToIso("2026-07-15T18:00")).toBe("2026-07-15T16:00:00.000Z");
  });
  it("правильно працює навколо переходу на літній час (29 березня 2026)", () => {
    expect(warsawLocalToIso("2026-03-29T01:30")).toBe("2026-03-29T00:30:00.000Z");
    expect(warsawLocalToIso("2026-03-29T04:00")).toBe("2026-03-29T02:00:00.000Z");
  });
  it("відхиляє хибний формат", () => {
    expect(warsawLocalToIso("20.12.2026 18:00")).toBeNull();
    expect(warsawLocalToIso("")).toBeNull();
  });
});
