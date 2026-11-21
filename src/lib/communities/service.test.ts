import { describe, expect, it } from "vitest";
import { memoryCommunitiesStore, seededCommunitiesData } from "./memory-store";
import { SEED_COMMUNITIES } from "./seeds";
import {
  createCommunity,
  joinCommunity,
  leaveCommunity,
  postMessage,
  readMessages,
  removeMember,
} from "./service";

function setup() {
  const data = seededCommunitiesData();
  return { d: { store: memoryCommunitiesStore(data) }, data };
}
const valid = {
  name: "Quiz night",
  description: "Weekly pub quiz for friendly people.",
  activity: "quizzes",
  language: "en",
};

describe("стартові спільноти", () => {
  it("є чотири з очікуваними назвами", () => {
    expect(SEED_COMMUNITIES.map((c) => c.name)).toEqual([
      "Newcomers in Warsaw",
      "Padel Warsaw",
      "Chess club",
      "English speaking club",
    ]);
    expect(SEED_COMMUNITIES.every((c) => c.isSeed && c.createdBy === null)).toBe(true);
  });
});

describe("створення", () => {
  it("автор стає адміном", async () => {
    const { d, data } = setup();
    const r = await createCommunity(d, { userId: "u1", input: valid });
    expect(r.ok).toBe(true);
    expect(data.members).toEqual([expect.objectContaining({ userId: "u1", role: "admin" })]);
  });
  it("відхиляє занадто коротку назву й чужі значення", async () => {
    const { d } = setup();
    expect((await createCommunity(d, { userId: "u1", input: { ...valid, name: "ab" } })).ok).toBe(
      false,
    );
    expect(
      (await createCommunity(d, { userId: "u1", input: { ...valid, activity: "hacking" } })).ok,
    ).toBe(false);
    expect((await createCommunity(d, { userId: "u1", input: { ...valid, activity: "" } })).ok).toBe(
      true,
    );
  });
});

describe("вступ і вихід", () => {
  it("вступ один раз, повторно не додає", async () => {
    const { d, data } = setup();
    const id = SEED_COMMUNITIES[0].id;
    expect((await joinCommunity(d, { userId: "u1", communityId: id })).ok).toBe(true);
    expect((await joinCommunity(d, { userId: "u1", communityId: id })).ok).toBe(false);
    expect(data.members).toHaveLength(1);
  });
  it("до неіснуючої спільноти вступити не можна", async () => {
    const { d } = setup();
    expect((await joinCommunity(d, { userId: "u1", communityId: "nope" })).ok).toBe(false);
  });
  it("учасник виходить, адмін ні", async () => {
    const { d } = setup();
    const created = await createCommunity(d, { userId: "admin", input: valid });
    if (!created.ok) throw new Error();
    await joinCommunity(d, { userId: "u1", communityId: created.id });
    expect((await leaveCommunity(d, { userId: "admin", communityId: created.id })).ok).toBe(false);
    expect((await leaveCommunity(d, { userId: "u1", communityId: created.id })).ok).toBe(true);
  });
});

describe("видалення учасників", () => {
  it("адмін видаляє учасника, але не себе, а учасник не видаляє нікого", async () => {
    const { d, data } = setup();
    const created = await createCommunity(d, { userId: "admin", input: valid });
    if (!created.ok) throw new Error();
    for (const u of ["u1", "u2"]) await joinCommunity(d, { userId: u, communityId: created.id });
    expect(
      (await removeMember(d, { actorId: "u1", communityId: created.id, targetId: "u2" })).ok,
    ).toBe(false);
    expect(
      (await removeMember(d, { actorId: "admin", communityId: created.id, targetId: "admin" })).ok,
    ).toBe(false);
    expect(
      (await removeMember(d, { actorId: "admin", communityId: created.id, targetId: "u2" })).ok,
    ).toBe(true);
    expect(data.members.map((m) => m.userId).sort()).toEqual(["admin", "u1"]);
  });
});

describe("груповий чат", () => {
  it("читають і пишуть лише учасники", async () => {
    const { d } = setup();
    const id = SEED_COMMUNITIES[1].id;
    await joinCommunity(d, { userId: "u1", communityId: id });
    expect((await postMessage(d, { userId: "stranger", communityId: id, body: "hi" })).ok).toBe(
      false,
    );
    expect((await postMessage(d, { userId: "u1", communityId: id, body: "  hello  " })).ok).toBe(
      true,
    );
    expect((await readMessages(d, { userId: "u1", communityId: id }))?.map((m) => m.body)).toEqual([
      "hello",
    ]);
    expect(await readMessages(d, { userId: "stranger", communityId: id })).toBeNull();
  });
  it("порожнє й задовге повідомлення відхиляється", async () => {
    const { d } = setup();
    const id = SEED_COMMUNITIES[1].id;
    await joinCommunity(d, { userId: "u1", communityId: id });
    expect((await postMessage(d, { userId: "u1", communityId: id, body: "   " })).ok).toBe(false);
    expect(
      (await postMessage(d, { userId: "u1", communityId: id, body: "x".repeat(1001) })).ok,
    ).toBe(false);
  });
  it("після видалення з спільноти писати вже не можна", async () => {
    const { d } = setup();
    const created = await createCommunity(d, { userId: "admin", input: valid });
    if (!created.ok) throw new Error();
    await joinCommunity(d, { userId: "u1", communityId: created.id });
    await removeMember(d, { actorId: "admin", communityId: created.id, targetId: "u1" });
    expect((await postMessage(d, { userId: "u1", communityId: created.id, body: "hi" })).ok).toBe(
      false,
    );
  });
});
