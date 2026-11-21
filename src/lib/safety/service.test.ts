import { describe, expect, it } from "vitest";
import { emptySafetyData, memorySafetyStore } from "./memory-store";
import {
  MAX_MESSAGES_PER_MINUTE,
  MAX_REPORTS_PER_DAY,
  eitherBlocked,
  hiddenFrom,
  messageRateExceeded,
} from "./rules";
import { audit, blockUser, fileReport } from "./service";

const NOW = new Date("2026-12-01T12:00:00Z");
const setup = () => {
  const store = memorySafetyStore(emptySafetyData());
  return { store, d: { store, now: () => NOW } };
};
const report = { reporterId: "a", targetType: "user", targetId: "b", reason: "spam", comment: "" };

describe("блокування", () => {
  it("діє в обидва боки й ховає людей одне від одного", async () => {
    const { d, store } = setup();
    await blockUser(d, "a", "b");
    const blocks = await store.blocksOf("a");
    expect(eitherBlocked(blocks, "a", "b")).toBe(true);
    expect(eitherBlocked(blocks, "b", "a")).toBe(true);
    expect(eitherBlocked(blocks, "a", "c")).toBe(false);
    expect([...hiddenFrom(blocks, "a")]).toEqual(["b"]);
    expect([...hiddenFrom(await store.blocksOf("b"), "b")]).toEqual(["a"]);
  });
  it("не можна заблокувати себе, повторне блокування не дублюється, розблокування працює", async () => {
    const { d, store } = setup();
    expect(await blockUser(d, "a", "a")).toEqual({ ok: false });
    await blockUser(d, "a", "b");
    await blockUser(d, "a", "b");
    expect(await store.blocksOf("a")).toHaveLength(1);
    await store.removeBlock("a", "b");
    expect(await store.blocksOf("a")).toHaveLength(0);
  });
});

describe("скарги", () => {
  it("приймає скаргу й тримає її відкритою в черзі", async () => {
    const { d, store } = setup();
    expect(await fileReport(d, { ...report, comment: "  Надсилає рекламу  " })).toEqual({
      ok: true,
    });
    const open = await store.listReports("open");
    expect(open).toHaveLength(1);
    expect(open[0].comment).toBe("Надсилає рекламу");
  });
  it("відхиляє невідомий тип, причину, скаргу на себе й задовгий коментар", async () => {
    const { d } = setup();
    expect(await fileReport(d, { ...report, targetType: "pizza" })).toEqual({
      ok: false,
      error: "invalid",
    });
    expect(await fileReport(d, { ...report, reason: "boring" })).toEqual({
      ok: false,
      error: "invalid",
    });
    expect(await fileReport(d, { ...report, targetId: "a" })).toEqual({ ok: false, error: "self" });
    expect(await fileReport(d, { ...report, comment: "x".repeat(501) })).toEqual({
      ok: false,
      error: "tooLong",
    });
  });
  it("друга відкрита скарга на ту саму ціль відхиляється, після рішення можна подати знову", async () => {
    const { d, store } = setup();
    await fileReport(d, report);
    expect(await fileReport(d, report)).toEqual({ ok: false, error: "duplicate" });
    const [r] = await store.listReports();
    await store.resolveReport(r.id, "dismissed", "admin", NOW.toISOString());
    expect(await fileReport(d, report)).toEqual({ ok: true });
  });
  it("ліміт скарг на добу", async () => {
    const { d } = setup();
    for (let i = 0; i < MAX_REPORTS_PER_DAY; i++)
      await fileReport(d, { ...report, targetId: `t${i}` });
    expect(await fileReport(d, { ...report, targetId: "extra" })).toEqual({
      ok: false,
      error: "limit",
    });
  });
  it("рішення модератора фіксується", async () => {
    const { d, store } = setup();
    await fileReport(d, report);
    const [r] = await store.listReports("open");
    await store.resolveReport(r.id, "resolved", "admin1", NOW.toISOString());
    expect(await store.listReports("open")).toHaveLength(0);
    expect((await store.listReports("resolved"))[0]).toMatchObject({ resolvedBy: "admin1" });
  });
});

describe("призупинення й журнал", () => {
  it("призупиняє й знімає призупинення", async () => {
    const { store } = setup();
    await store.setSuspended("u1", true, NOW.toISOString());
    expect(await store.isSuspended("u1")).toBe(true);
    await store.setSuspended("u1", false, NOW.toISOString());
    expect(await store.isSuspended("u1")).toBe(false);
  });
  it("дії адміністратора пишуться в журнал, найновіші першими", async () => {
    const { d, store } = setup();
    await audit(d, "admin", "suspend", "user", "u1", "spam");
    await audit(
      { ...d, now: () => new Date("2026-12-01T13:00:00Z") },
      "admin",
      "unsuspend",
      "user",
      "u1",
    );
    const log = await store.listAudit(10);
    expect(log.map((e) => e.action)).toEqual(["unsuspend", "suspend"]);
  });
});

describe("ліміт повідомлень", () => {
  it("блокує після ліміту за хвилину, але не враховує старі", () => {
    const fresh = Array.from({ length: MAX_MESSAGES_PER_MINUTE }, () => "2026-12-01T11:59:30Z");
    expect(messageRateExceeded(fresh, NOW)).toBe(true);
    expect(messageRateExceeded(fresh.slice(1), NOW)).toBe(false);
    expect(
      messageRateExceeded(
        fresh.map(() => "2026-12-01T11:58:00Z"),
        NOW,
      ),
    ).toBe(false);
  });
});
