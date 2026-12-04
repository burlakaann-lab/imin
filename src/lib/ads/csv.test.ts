import { describe, expect, it } from "vitest";
import { trackerCsv } from "./csv";
import { NO_PERIOD } from "./report";

describe("CSV трекера", () => {
  const input = {
    events: [
      {
        session: "s1",
        step: "v2:intro",
        source: "facebook",
        campaign: "a,b",
        at: "2026-12-01T10:00:00Z",
      },
      { session: "s2", step: "intro", source: "ig", campaign: "=cmd", at: "2026-12-02T10:00:00Z" },
    ],
    people: [
      {
        source: "facebook",
        campaign: "a,b",
        at: "2026-12-01T11:00:00Z",
        profileReady: true,
        claimed: false,
      },
    ],
    daily: [{ day: "2026-12-01", key: "a,b", grosze: 1250 }],
  };

  it("містить події, реєстрації й витрати", () => {
    const lines = trackerCsv(input, NO_PERIOD).split("\r\n");
    expect(lines).toHaveLength(5);
    expect(lines[1]).toContain(',v2:intro,v2,facebook,"a,b"');
    expect(lines[3]).toMatch(/^registration,/);
    expect(lines[4]).toContain('"a,b",12.5');
  });

  it("захищає від формул і фільтрує за періодом", () => {
    const all = trackerCsv(input, NO_PERIOD);
    expect(all).toContain("'=cmd");
    const part = trackerCsv(input, { from: "2026-12-02", to: null });
    expect(part).not.toContain("v2:intro");
  });
});
