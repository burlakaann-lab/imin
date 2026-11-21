import { describe, expect, it } from "vitest";
import { parseEventInput } from "./schema";

const NOW = new Date("2026-12-01T10:00:00Z");
const valid = {
  title: "Padel w czwartek",
  activity: "padel",
  description: "",
  district: "mokotow",
  venueName: "Klub",
  venueAddress: "ul. Testowa 1",
  startsLocal: "2026-12-10T18:00",
  durationMin: "90",
  capacity: "4",
  language: "en",
  pricePln: "",
};

describe("parseEventInput", () => {
  it("безкоштовна подія: час у UTC, ціна 0", () => {
    const r = parseEventInput(valid, NOW);
    expect(r).toMatchObject({
      ok: true,
      event: { startsAt: "2026-12-10T17:00:00.000Z", priceGrosze: 0, capacity: 4 },
    });
  });
  it("платна подія: злоті переходять у groszy", () => {
    const r = parseEventInput({ ...valid, pricePln: "49.99" }, NOW);
    expect(r).toMatchObject({ ok: true, event: { priceGrosze: 4999 } });
  });
  it("відхиляє ціну меншу за 5 zł, але не 0", () => {
    expect(parseEventInput({ ...valid, pricePln: "2" }, NOW)).toEqual({
      ok: false,
      error: "badPrice",
    });
    expect(parseEventInput({ ...valid, pricePln: "0" }, NOW).ok).toBe(true);
  });
  it("відхиляє подію в минулому або менш ніж за годину", () => {
    expect(parseEventInput({ ...valid, startsLocal: "2026-12-01T10:30" }, NOW)).toEqual({
      ok: false,
      error: "past",
    });
    expect(parseEventInput({ ...valid, startsLocal: "2026-11-01T10:00" }, NOW)).toEqual({
      ok: false,
      error: "past",
    });
  });
  it("відхиляє подію далі ніж за 90 днів", () => {
    expect(parseEventInput({ ...valid, startsLocal: "2027-06-01T10:00" }, NOW)).toEqual({
      ok: false,
      error: "tooFar",
    });
  });
  it("відхиляє чужі значення й порожні поля", () => {
    expect(parseEventInput({ ...valid, activity: "hacking" }, NOW)).toEqual({
      ok: false,
      error: "invalid",
    });
    expect(parseEventInput({ ...valid, title: "ab" }, NOW)).toEqual({
      ok: false,
      error: "invalid",
    });
    expect(parseEventInput({ ...valid, capacity: "1" }, NOW)).toEqual({
      ok: false,
      error: "invalid",
    });
    expect(parseEventInput({ ...valid, startsLocal: "tomorrow" }, NOW)).toEqual({
      ok: false,
      error: "badTime",
    });
  });
});
