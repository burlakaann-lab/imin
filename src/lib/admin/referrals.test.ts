import { describe, expect, it } from "vitest";
import { countReferrals, referralsCsv } from "./referrals";

const rows = [
  { source: "instagram", other: null, createdAt: "2026-11-01T10:00:00Z" },
  { source: "instagram", other: null, createdAt: null },
  { source: "other", other: 'від "Ані"', createdAt: null },
  { source: null, other: null, createdAt: null },
];

describe("звідки дізнались", () => {
  it("рахує варіанти й тих, хто не відповів", () => {
    const r = countReferrals(rows);
    expect(r.counts.instagram).toBe(2);
    expect(r.counts.other).toBe(1);
    expect(r.none).toBe(1);
    expect(r.total).toBe(4);
  });
  it("CSV екранує лапки", () => {
    const csv = referralsCsv(rows);
    expect(csv.split("\n")[0]).toBe("created_at,source,other");
    expect(csv).toContain('"від ""Ані"""');
  });
});
