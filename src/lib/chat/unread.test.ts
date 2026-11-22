import { describe, expect, it } from "vitest";
import { summarize, totalUnread } from "./unread";

const msg = (chat: string, sender: string, at: string) => ({
  chat,
  senderId: sender,
  createdAt: at,
  body: "hi",
});

describe("summarize", () => {
  const messages = [
    msg("a", "other", "2026-01-03T10:00:00Z"),
    msg("a", "other", "2026-01-02T10:00:00Z"),
    msg("a", "me", "2026-01-01T10:00:00Z"),
    msg("b", "other", "2026-01-01T09:00:00Z"),
  ];

  it("рахує чужі повідомлення після останнього відкриття чату", () => {
    const out = summarize(messages, (m) => m.chat, { a: "2026-01-02T12:00:00Z" }, "me");
    expect(out.get("a")?.unread).toBe(1);
    expect(out.get("a")?.last.createdAt).toBe("2026-01-03T10:00:00Z");
  });

  it("чат, який ще не відкривали, рахує всі чужі повідомлення", () => {
    const out = summarize(messages, (m) => m.chat, {}, "me");
    expect(out.get("b")?.unread).toBe(1);
    expect(totalUnread(out)).toBe(3);
  });

  it("власні повідомлення не непрочитані", () => {
    const out = summarize([msg("a", "me", "2026-01-01T10:00:00Z")], (m) => m.chat, {}, "me");
    expect(totalUnread(out)).toBe(0);
  });
});
