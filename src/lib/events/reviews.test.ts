import { describe, expect, it } from "vitest";
import { canReview, parseReview, ratingSummary } from "./reviews";
import type { EventItem, HostReview } from "./types";

const event = {
  id: "e",
  hostId: "host",
  status: "published",
  startsAt: "2026-11-20T10:00:00Z",
  durationMin: 120,
} as EventItem;
const after = new Date("2026-11-20T13:00:00Z");
const during = new Date("2026-11-20T11:00:00Z");
const review = { eventId: "e", authorId: "u", rating: 5 } as HostReview;

describe("canReview", () => {
  it("гість після завершення може залишити відгук", () => {
    expect(canReview(event, { status: "attended" }, "u", [], after)).toBe(true);
    expect(canReview(event, { status: "joined" }, "u", [], after)).toBe(true);
  });
  it("до завершення, організатор, не прийшов, скасував чи вже писав: не можна", () => {
    expect(canReview(event, { status: "attended" }, "u", [], during)).toBe(false);
    expect(canReview(event, { status: "attended" }, "host", [], after)).toBe(false);
    expect(canReview(event, { status: "no_show" }, "u", [], after)).toBe(false);
    expect(canReview(event, { status: "cancelled" }, "u", [], after)).toBe(false);
    expect(canReview(event, undefined, "u", [], after)).toBe(false);
    expect(canReview(event, { status: "attended" }, "u", [review], after)).toBe(false);
  });
});

describe("parseReview", () => {
  it("приймає оцінку 1–5 і обрізає коментар", () => {
    expect(parseReview(4, "  Круто  ")).toEqual({ ok: true, rating: 4, comment: "Круто" });
    expect(parseReview(5, "   ")).toEqual({ ok: true, rating: 5, comment: null });
  });
  it("відхиляє погані значення", () => {
    expect(parseReview(0, "")).toEqual({ ok: false });
    expect(parseReview(6, "")).toEqual({ ok: false });
    expect(parseReview(3.5, "")).toEqual({ ok: false });
    expect(parseReview("5", "")).toEqual({ ok: false });
    expect(parseReview(5, "x".repeat(501))).toEqual({ ok: false });
  });
});

describe("ratingSummary", () => {
  it("середнє з одним знаком після коми", () => {
    expect(ratingSummary([{ rating: 5 }, { rating: 4 }, { rating: 4 }])).toEqual({
      average: 4.3,
      count: 3,
    });
    expect(ratingSummary([])).toEqual({ average: null, count: 0 });
  });
});
