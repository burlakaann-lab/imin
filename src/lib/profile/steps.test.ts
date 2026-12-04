import { describe, expect, it } from "vitest";
import { emptyProfile, type ProfileData } from "./types";
import {
  ageOn,
  completedSteps,
  isAdult,
  isStepComplete,
  isVisibleInMatching,
  nextStep,
  profileStrength,
  requiredStepsDone,
} from "./steps";
import { parseStep } from "./schema";

const full = (): ProfileData => ({
  ...emptyProfile("en"),
  firstName: "Anna",
  birthDate: "1995-05-05",
  gender: "woman",
  district: "mokotow",
  languages: [{ code: "pl", level: "native" }],
  timeInCity: "lt3m",
  reason: "work",
  lookingFor: ["regular_friends"],
  activities: [{ key: "padel", level: "beginner" }],
  topics: ["tech"],
  availability: [{ day: "weekday", slot: "evening" }],
  frequency: "weekly",
  groupSizes: ["g3_5"],
  format: "offline",
  styleCalm: 50,
  styleSocial: 50,
  stylePlan: 50,
  alcohol: "sometimes",
  alcoholComfortable: true,
  matters: ["humor"],
  comfortConfirmed: true,
  about: "Hi",
  photos: [{ id: "p1", position: 0 }],
});

describe("вік", () => {
  const today = new Date(2026, 10, 21); // 21.11.2026
  it("рахує повні роки", () => {
    expect(ageOn("2008-11-21", today)).toBe(18);
    expect(ageOn("2008-11-22", today)).toBe(17);
  });
  it("18+ проходить, 17 років 364 дні ні", () => {
    expect(isAdult("2008-11-21", today)).toBe(true);
    expect(isAdult("2008-11-22", today)).toBe(false);
    expect(isAdult(null, today)).toBe(false);
    expect(isAdult("not-a-date", today)).toBe(false);
  });
});

describe("заповненість кроків", () => {
  it("порожній профіль: жоден крок не готовий, перший крок 1", () => {
    const p = emptyProfile();
    expect(completedSteps(p)).toEqual([]);
    expect(nextStep(p)).toBe(1);
    expect(profileStrength(p)).toBe(0);
  });
  it("повний профіль: усі 13 кроків, сила 100, видимий у підборі", () => {
    const p = full();
    expect(completedSteps(p)).toHaveLength(13);
    expect(profileStrength(p)).toBe(100);
    expect(isVisibleInMatching(p)).toBe(true);
  });
  it("без фото профіль не видно в підборі, хоча обовʼязкові кроки готові", () => {
    const p = { ...full(), photos: [] };
    expect(requiredStepsDone(p)).toBe(true);
    expect(isVisibleInMatching(p)).toBe(false);
  });
  it("повертає перший відсутній обовʼязковий крок, а не просто наступний", () => {
    const p = { ...full(), languages: [], availability: [] };
    expect(nextStep(p)).toBe(3);
  });
  it("необовʼязкові кроки не блокують підбір, але додають силу профілю", () => {
    const p = { ...full(), topics: [], about: null, matters: [] };
    expect(requiredStepsDone(p)).toBe(true);
    expect(profileStrength(p)).toBe(100 - 3 * 4);
  });
  it("крок 1 не рахується, якщо користувачу менше 18", () => {
    expect(isStepComplete(1, { ...full(), birthDate: "2015-01-01" })).toBe(false);
  });
});

describe("перевірка даних кроку", () => {
  it("відхиляє неповнолітніх", () => {
    expect(parseStep(1, { firstName: "A", birthDate: "2015-01-01", gender: null })).toEqual({
      ok: false,
      error: "underage",
    });
  });
  it("приймає коректний крок 1", () => {
    const r = parseStep(1, { firstName: " Anna ", birthDate: "1990-01-01", gender: "woman" });
    expect(r).toEqual({
      ok: true,
      patch: { firstName: "Anna", birthDate: "1990-01-01", gender: "woman" },
    });
  });
  it("крок 1 зберігає, звідки людина дізналась, і відкидає невідоме джерело", () => {
    const base = { firstName: "Anna", birthDate: "1990-01-01", gender: null };
    expect(parseStep(1, { ...base, referralSource: "tiktok", referralOther: "" })).toEqual({
      ok: true,
      patch: { ...base, referralSource: "tiktok", referralOther: null },
    });
    expect(parseStep(1, { ...base, referralSource: "other", referralOther: " Reddit " })).toEqual({
      ok: true,
      patch: { ...base, referralSource: "other", referralOther: "Reddit" },
    });
    expect(parseStep(1, { ...base, referralSource: "pigeon" }).ok).toBe(false);
  });
  it("відкидає невідомі райони й дубль мов", () => {
    expect(parseStep(2, { district: "narnia" }).ok).toBe(false);
    expect(
      parseStep(3, {
        languages: [
          { code: "pl", level: "native" },
          { code: "pl", level: "fluent" },
        ],
      }).ok,
    ).toBe(false);
  });
  it("рівень зберігається лише для спорту", () => {
    const r = parseStep(6, {
      activities: [
        { key: "padel", level: "strong" },
        { key: "chess", level: "strong" },
      ],
    });
    expect(r).toEqual({
      ok: true,
      patch: {
        activities: [
          { key: "padel", level: "strong" },
          { key: "chess", level: null },
        ],
      },
    });
  });
  it("обмежує теми до 8 і важливе до 3", () => {
    const nine = [
      "tech",
      "startups",
      "books",
      "films",
      "travel",
      "music",
      "psychology",
      "food",
      "pets",
    ];
    expect(parseStep(7, { topics: nine }).ok).toBe(false);
    expect(parseStep(11, { matters: ["humor", "calm", "ambition", "new_places"] }).ok).toBe(false);
  });
  it("крок 12 позначає блок комфорту як підтверджений", () => {
    expect(parseStep(12, { womenOnlyGroups: true })).toEqual({
      ok: true,
      patch: { womenOnlyGroups: true, comfortConfirmed: true },
    });
  });
});

describe("кілька районів", () => {
  it("приймає від одного до п’яти без дублів і ставить перший основним", () => {
    const ok = parseStep(2, { districts: ["wola", "mokotow", "wola"] });
    expect(ok.ok && ok.patch).toEqual({ districts: ["wola", "mokotow"], district: "wola" });
    expect(parseStep(2, { districts: [] }).ok).toBe(false);
    expect(
      parseStep(2, {
        districts: ["wola", "mokotow", "bielany", "praga-polnoc", "ursynow", "ochota"],
      }).ok,
    ).toBe(false);
  });
});

describe("профіль журі без дати народження", () => {
  const base = { ...emptyProfile(), firstName: "Mykola" };
  it("без прапорця вік обовʼязковий", () => {
    expect(isStepComplete(1, base)).toBe(false);
  });
  it("з прапорцем журі перший крок заповнений без віку", () => {
    expect(isStepComplete(1, { ...base, isJury: true })).toBe(true);
  });
});
