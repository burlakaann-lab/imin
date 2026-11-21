import { describe, expect, it } from "vitest";
import { detectLocale, isLocale } from "./app";

describe("detectLocale", () => {
  it("бере першу підтримувану мову за пріоритетом", () => {
    expect(detectLocale("uk-UA,uk;q=0.9,en;q=0.8")).toBe("uk");
    expect(detectLocale("de-DE,pl;q=0.8,en;q=0.5")).toBe("pl");
  });
  it("враховує q-значення", () => {
    expect(detectLocale("en;q=0.4,pl;q=0.9")).toBe("pl");
  });
  it("повертає англійську, якщо збігів немає або заголовок порожній", () => {
    expect(detectLocale("fr-FR,de;q=0.8")).toBe("en");
    expect(detectLocale(null)).toBe("en");
  });
  it("isLocale відсікає чужі значення", () => {
    expect(isLocale("pl")).toBe(true);
    expect(isLocale("de")).toBe(false);
    expect(isLocale(undefined)).toBe(false);
  });
});
