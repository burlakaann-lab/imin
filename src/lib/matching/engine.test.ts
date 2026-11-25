import { describe, expect, it } from "vitest";
import { emptyProfile, type ProfileData } from "@/lib/profile/types";
import { commonLanguages, isEligible, rankCandidates, scoreMatch } from "./engine";

function person(patch: Partial<ProfileData> = {}): ProfileData {
  return {
    ...emptyProfile(),
    firstName: "X",
    birthDate: "1995-01-01",
    district: "mokotow",
    languages: [{ code: "en", level: "fluent" }],
    lookingFor: ["regular_friends"],
    activities: [{ key: "padel", level: "beginner" }],
    availability: [{ day: "weekday", slot: "evening" }],
    frequency: "weekly",
    photos: [{ id: "p", position: 0 }],
    ...patch,
  };
}

describe("isEligible", () => {
  it("потрібна спільна мова на рівні від intermediate", () => {
    const a = person();
    expect(isEligible(a, person({ languages: [{ code: "pl", level: "native" }] }))).toBe(false);
    expect(isEligible(a, person({ languages: [{ code: "en", level: "learning" }] }))).toBe(false);
    expect(isEligible(a, person({ languages: [{ code: "en", level: "intermediate" }] }))).toBe(
      true,
    );
  });
  it("не показує людей без фото чи без обовʼязкових кроків", () => {
    expect(isEligible(person(), person({ photos: [] }))).toBe(false);
    expect(isEligible(person(), person({ district: null }))).toBe(false);
  });
  it("не показує неповнолітніх", () => {
    const kid = person({ birthDate: `${new Date().getFullYear() - 10}-01-01` });
    expect(isEligible(person(), kid)).toBe(false);
  });
  it("жінка з «лише жіночі групи» бачить лише жінок і сама видима лише жінкам", () => {
    const she = person({ gender: "woman", womenOnlyGroups: true });
    expect(isEligible(she, person({ gender: "man" }))).toBe(false);
    expect(isEligible(person({ gender: "man" }), she)).toBe(false);
    expect(isEligible(she, person({ gender: "woman" }))).toBe(true);
  });
});

describe("commonLanguages", () => {
  it("повертає лише мови, якими обидва можуть говорити", () => {
    const a = person({
      languages: [
        { code: "en", level: "fluent" },
        { code: "pl", level: "learning" },
      ],
    });
    const b = person({
      languages: [
        { code: "en", level: "native" },
        { code: "pl", level: "native" },
      ],
    });
    expect(commonLanguages(a, b)).toEqual(["en"]);
  });
});

describe("scoreMatch", () => {
  it("спільні заняття й час дають вищу оцінку, ніж їх відсутність", () => {
    const viewer = person();
    const close = scoreMatch(viewer, person());
    const far = scoreMatch(
      viewer,
      person({
        activities: [{ key: "chess", level: null }],
        availability: [{ day: "weekend", slot: "morning" }],
        district: "bielany",
      }),
    );
    expect(close.score).toBeGreaterThan(far.score);
    expect(close.reasons).toEqual(
      expect.arrayContaining(["activities", "availability", "district"]),
    );
    expect(far.reasons).not.toContain("activities");
  });
  it("оцінка в межах 0–100", () => {
    const r = scoreMatch(person(), person());
    expect(r.score).toBeGreaterThanOrEqual(0);
    expect(r.score).toBeLessThanOrEqual(100);
  });
  it("близький рівень у спорті краще за далекий", () => {
    const viewer = person({ activities: [{ key: "padel", level: "beginner" }] });
    const near = scoreMatch(viewer, person({ activities: [{ key: "padel", level: "beginner" }] }));
    const far = scoreMatch(viewer, person({ activities: [{ key: "padel", level: "strong" }] }));
    expect(near.score).toBeGreaterThan(far.score);
  });
  it("тверезий, якому некомфортно, і той, хто п'є, отримують нуль за сумісність алкоголю", () => {
    const sober = person({ alcohol: "none", alcoholComfortable: false });
    const drinker = person({ alcohol: "drink" });
    const other = person({ alcohol: "none", alcoholComfortable: true });
    expect(scoreMatch(sober, drinker).score).toBeLessThan(scoreMatch(sober, other).score);
  });
});

describe("rankCandidates", () => {
  it("сортує за оцінкою, відсіює непридатних і поважає ліміт", () => {
    const viewer = person();
    const best = { id: "b", profile: person() };
    const weaker = {
      id: "a",
      profile: person({ availability: [{ day: "weekend", slot: "morning" }], district: "bielany" }),
    };
    const ineligible = { id: "c", profile: person({ photos: [] }) };
    const ranked = rankCandidates(viewer, [weaker, ineligible, best]);
    expect(ranked.map((r) => r.id)).toEqual(["b", "a"]);
    expect(rankCandidates(viewer, [weaker, best], { limit: 1 })).toHaveLength(1);
  });
  it("при однаковій оцінці порядок стабільний за id", () => {
    const viewer = person();
    const r = rankCandidates(viewer, [
      { id: "z", profile: person() },
      { id: "m", profile: person() },
    ]);
    expect(r.map((x) => x.id)).toEqual(["m", "z"]);
  });
});

describe("isEligible для людей зі спільної спільноти", () => {
  it("не вимагає спільної мови й фото, але зберігає решту правил", () => {
    const a = person();
    const noLanguage = person({ languages: [{ code: "pl", level: "native" }], photos: [] });
    expect(isEligible(a, noLanguage)).toBe(false);
    expect(isEligible(a, noLanguage, { sharedCommunity: true })).toBe(true);
    const kid = person({
      birthDate: new Date(Date.now() - 10 * 365 * 24 * 3600_000).toISOString().slice(0, 10),
    });
    expect(isEligible(a, kid, { sharedCommunity: true })).toBe(false);
    const womenOnly = person({ womenOnlyGroups: true, gender: "woman" });
    expect(isEligible(person({ gender: "man" }), womenOnly, { sharedCommunity: true })).toBe(false);
    expect(isEligible(a, person({ district: null }), { sharedCommunity: true })).toBe(false);
  });
});

describe("ageScore", () => {
  const born = (year: number) => person({ birthDate: `${year}-06-15` });
  it("±5 років це повна оцінка, потім падає до нуля", async () => {
    const { ageScore } = await import("./engine");
    expect(ageScore(born(1994), born(1990))).toBe(1);
    expect(ageScore(born(1994), born(1985))).toBeLessThan(1);
    expect(ageScore(born(1994), born(1970))).toBe(0);
  });
  it("близький вік піднімає оцінку", () => {
    expect(scoreMatch(born(1994), born(1993)).score).toBeGreaterThan(
      scoreMatch(born(1994), born(1975)).score,
    );
  });
});
function born(year: number) {
  return person({ birthDate: `${year}-06-15` });
}
