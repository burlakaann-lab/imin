import { describe, expect, it } from "vitest";
import { emptyProfile } from "@/lib/profile/types";
import { activeOutgoing, canSendRequest, effectiveStatus, otherParty, toPublicCard } from "./rules";
import type { ChatRequest } from "./types";

const NOW = new Date("2026-11-21T12:00:00Z");
const hoursAgo = (h: number) => new Date(NOW.getTime() - h * 3600_000).toISOString();
const req = (patch: Partial<ChatRequest>): ChatRequest => ({
  id: "r1",
  fromId: "a",
  toId: "b",
  message: "hi",
  status: "pending",
  createdAt: hoursAgo(1),
  ...patch,
});

describe("effectiveStatus", () => {
  it("запит стає простроченим рівно через 24 години", () => {
    expect(effectiveStatus(req({ createdAt: hoursAgo(23.9) }), NOW)).toBe("pending");
    expect(effectiveStatus(req({ createdAt: hoursAgo(24) }), NOW)).toBe("expired");
  });
  it("прийнятий запит не прострочується", () => {
    expect(effectiveStatus(req({ status: "accepted", createdAt: hoursAgo(100) }), NOW)).toBe(
      "accepted",
    );
  });
});

describe("canSendRequest", () => {
  it("безкоштовний план: один активний запит", () => {
    const first = [req({ toId: "b" })];
    expect(canSendRequest(first, "a", "c", "free", NOW)).toBe("limit");
    expect(canSendRequest(first, "a", "c", "premium", NOW)).toBe("ok");
  });
  it("прострочений запит звільняє місце в ліміті", () => {
    const old = [req({ createdAt: hoursAgo(30) })];
    expect(canSendRequest(old, "a", "c", "free", NOW)).toBe("ok");
    expect(activeOutgoing(old, "a", NOW)).toHaveLength(0);
  });
  it("не можна собі й не можна повторно, навіть якщо хтось уже написав тобі", () => {
    expect(canSendRequest([], "a", "a", "free", NOW)).toBe("self");
    expect(canSendRequest([req({})], "a", "b", "premium", NOW)).toBe("exists");
    expect(canSendRequest([req({ fromId: "b", toId: "a" })], "a", "b", "premium", NOW)).toBe(
      "exists",
    );
    expect(canSendRequest([req({ status: "accepted" })], "a", "b", "premium", NOW)).toBe("exists");
  });
  it("після відхилення чи скасування можна написати знову", () => {
    expect(canSendRequest([req({ status: "declined" })], "a", "b", "free", NOW)).toBe("ok");
    expect(canSendRequest([req({ status: "cancelled" })], "a", "b", "free", NOW)).toBe("ok");
  });
});

describe("toPublicCard", () => {
  it("не віддає дату народження й рахує вік", () => {
    const card = toPublicCard(
      "x",
      {
        ...emptyProfile(),
        firstName: "Ola",
        birthDate: "1995-12-01",
        photos: [{ id: "p", position: 0 }],
      },
      NOW,
    );
    expect(card.age).toBe(30);
    expect(card.photoId).toBe("p");
    expect(JSON.stringify(card)).not.toContain("1995");
  });
});

describe("otherParty", () => {
  it("повертає співрозмовника", () => {
    expect(otherParty(req({}), "a")).toBe("b");
    expect(otherParty(req({}), "b")).toBe("a");
  });
});
