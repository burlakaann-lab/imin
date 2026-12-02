import { describe, expect, it } from "vitest";
import { remindableRequests } from "./request-reminders";

const NOW = new Date("2026-12-03T08:00:00Z");
const ago = (h: number) => new Date(NOW.getTime() - h * 3600_000).toISOString();
const req = (id: string, h: number) => ({ id, to_id: "u", created_at: ago(h) });

describe("remindableRequests", () => {
  it("нагадує тим, хто чекає від 6 до 24 годин", () => {
    const due = remindableRequests(
      [req("new", 2), req("mid", 10), req("late", 23), req("old", 25)],
      NOW,
    );
    expect(due.map((r) => r.id)).toEqual(["mid", "late"]);
  });
});
