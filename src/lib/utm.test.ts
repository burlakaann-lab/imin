import { describe, expect, it } from "vitest";
import { cleanUtm, packUtm, unpackUtm } from "./utm";

describe("рекламні мітки", () => {
  it("чистить небезпечні символи й довжину", () => {
    expect(cleanUtm("Meta_Ads<script>")).toBe("meta_adsscript");
    expect(cleanUtm("a".repeat(80))).toHaveLength(50);
    expect(cleanUtm("  ")).toBeNull();
    expect(cleanUtm(null)).toBeNull();
  });
  it("пакує й розпаковує", () => {
    expect(unpackUtm(packUtm("instagram", "warsaw_nov"))).toEqual({
      source: "instagram",
      campaign: "warsaw_nov",
    });
    expect(unpackUtm(packUtm("tiktok", null))).toEqual({ source: "tiktok", campaign: null });
    expect(unpackUtm(undefined)).toBeNull();
    expect(unpackUtm("|x")).toBeNull();
  });
});
