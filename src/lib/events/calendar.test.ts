import { describe, expect, it } from "vitest";
import { monthGrid, parseMonth, shiftMonth, warsawDate } from "./calendar";

describe("календар місяця", () => {
  it("грудень 2026 починається у вівторок і займає 5 тижнів із понеділка", () => {
    const grid = monthGrid({ year: 2026, month: 12 });
    expect(grid).toHaveLength(5);
    expect(grid[0][0]).toBe("2026-11-30");
    expect(grid[0][1]).toBe("2026-12-01");
    expect(grid[4][6]).toBe("2027-01-03");
    expect(grid.every((w) => w.length === 7)).toBe(true);
  });
  it("місяць, що починається в понеділок, не має зайвого тижня на початку", () => {
    const grid = monthGrid({ year: 2026, month: 6 }); // 1 червня 2026 понеділок
    expect(grid[0][0]).toBe("2026-06-01");
  });
  it("лютий 2027 вміщається в 4 тижні", () => {
    expect(monthGrid({ year: 2027, month: 2 })).toHaveLength(4);
  });
  it("зсув місяця переходить через рік", () => {
    expect(shiftMonth({ year: 2026, month: 12 }, 1)).toEqual({ year: 2027, month: 1 });
    expect(shiftMonth({ year: 2026, month: 1 }, -1)).toEqual({ year: 2025, month: 12 });
  });
  it("розбір місяця відкидає сміття", () => {
    expect(parseMonth("2026-12")).toEqual({ year: 2026, month: 12 });
    expect(parseMonth("2026-13")).toBeNull();
    expect(parseMonth("abc")).toBeNull();
    expect(parseMonth(undefined)).toBeNull();
  });
  it("день у Варшаві: пізній вечір UTC вже наступний день", () => {
    expect(warsawDate(Date.parse("2026-12-05T23:30:00Z"))).toBe("2026-12-06");
  });
});
