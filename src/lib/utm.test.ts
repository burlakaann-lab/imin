import { describe, expect, it } from "vitest";
import { cleanSpendKey, cleanUtm, packUtm, unpackUtm } from "./utm";

describe("рекламні мітки", () => {
  it("чистить небезпечні символи й довжину", () => {
    expect(cleanUtm("Meta_Ads<script>")).toBe("meta_adsscript");
    expect(cleanUtm("a".repeat(80))).toHaveLength(50);
    expect(cleanUtm("  ")).toBeNull();
    expect(cleanUtm(null)).toBeNull();
  });
  it("пробіли в назвах стають підкресленням", () => {
    expect(cleanUtm("Warsaw 25-35 Padel")).toBe("warsaw_25-35_padel");
  });
  it("ключ витрат: частини через слеш очищаються окремо", () => {
    expect(cleanSpendKey("Camp 1 /  Set A / Ad<1>")).toBe("camp_1 / set_a / ad1");
    expect(cleanSpendKey(" / ")).toBeNull();
    expect(cleanSpendKey("a/b/c/d")).toBe("a / b / c");
  });
  it("пакує й розпаковує", () => {
    expect(
      unpackUtm(
        packUtm({ source: "instagram", campaign: "warsaw_nov", adset: "w25-35", ad: "v1" }),
      ),
    ).toEqual({ source: "instagram", campaign: "warsaw_nov", adset: "w25-35", ad: "v1" });
    expect(unpackUtm(packUtm({ source: "tiktok", campaign: null }))).toEqual({
      source: "tiktok",
      campaign: null,
      adset: null,
      ad: null,
    });
    // Старі куки з двох частин теж читаються.
    expect(unpackUtm("meta|old")).toEqual({
      source: "meta",
      campaign: "old",
      adset: null,
      ad: null,
    });
    expect(unpackUtm(undefined)).toBeNull();
    expect(unpackUtm("|x")).toBeNull();
  });
});
