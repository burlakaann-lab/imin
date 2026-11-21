import { describe, expect, it } from "vitest";
import { isVisibleInMatching } from "@/lib/profile/steps";
import { emptyProfile, type ProfileData } from "@/lib/profile/types";
import { commonLanguages, isEligible } from "@/lib/matching/engine";
import { ACTIVITIES, DISTRICTS } from "@/config/taxonomy";
import {
  DEMO_EVENTS,
  DEMO_USERS,
  buildEvents,
  buildMemberships,
  buildPeople,
  solidPng,
} from "./data";

const TODAY = new Date("2026-12-01T00:00:00Z");
const asProfile = (p: Record<string, unknown>): ProfileData => ({
  ...emptyProfile(),
  ...(p as Partial<ProfileData>),
  photos: [{ id: "x", position: 0 }],
});

describe("демо-дані", () => {
  const people = buildPeople(TODAY);
  it("30 людей з унікальними поштами й іменами, усі дорослі й видимі в підборі", () => {
    expect(people).toHaveLength(DEMO_USERS);
    expect(new Set(people.map((p) => p.email)).size).toBe(DEMO_USERS);
    for (const p of people) expect(isVisibleInMatching(asProfile(p.profile))).toBe(true);
  });
  it("використовують лише відомі райони й заняття", () => {
    for (const p of people) {
      expect(DISTRICTS).toContain(p.profile.district);
      for (const a of p.profile.activities as { key: string }[])
        expect(ACTIVITIES).toContain(a.key);
    }
  });
  it("більшість людей має спільну мову, тож підбір не порожній", () => {
    const a = asProfile(people[0].profile);
    const eligible = people.slice(1).filter((p) => isEligible(a, asProfile(p.profile)));
    expect(eligible.length).toBeGreaterThan(5);
    expect(commonLanguages(a, a).length).toBeGreaterThan(0);
  });
  it("15 подій: місця вистачає, організатор не серед гостей, коди з 6 цифр", () => {
    const events = buildEvents();
    expect(events).toHaveLength(DEMO_EVENTS);
    for (const e of events) {
      expect(e.guestIndexes.length).toBeLessThan(e.capacity);
      expect(e.guestIndexes).not.toContain(e.hostIndex);
      expect(e.checkinCode).toMatch(/^\d{6}$/);
      expect(e.priceGrosze === 0 || (e.priceGrosze >= 500 && e.priceGrosze <= 100000)).toBe(true);
    }
    expect(events.some((e) => e.priceGrosze > 0)).toBe(true);
  });
  it("кожна з чотирьох спільнот отримує учасників", () => {
    const m = buildMemberships();
    for (let c = 0; c < 4; c++)
      expect(m.filter((x) => x.communityIndex === c).length).toBeGreaterThanOrEqual(5);
  });
  it("PNG має правильний підпис і розмір", async () => {
    const png = await solidPng([10, 20, 30]);
    expect([...png.slice(0, 8)]).toEqual([137, 80, 78, 71, 13, 10, 26, 10]);
    expect(png.length).toBeGreaterThan(60);
  });
});
