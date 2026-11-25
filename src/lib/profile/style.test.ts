import { describe, expect, it } from "vitest";
import { STYLE_VALUES, styleChoiceOf } from "./style";

describe("стиль: три відповіді замість повзунка", () => {
  it("кожна відповідь повертається назад як вона сама", () => {
    STYLE_VALUES.forEach((v, i) => expect(styleChoiceOf(v)).toBe(i));
  });
  it("старе значення повзунка йде до найближчої відповіді", () => {
    expect(styleChoiceOf(0)).toBe(0);
    expect(styleChoiceOf(32)).toBe(0);
    expect(styleChoiceOf(33)).toBe(1);
    expect(styleChoiceOf(66)).toBe(1);
    expect(styleChoiceOf(67)).toBe(2);
    expect(styleChoiceOf(100)).toBe(2);
  });
  it("без відповіді нічого не вибрано", () => {
    expect(styleChoiceOf(null)).toBeNull();
  });
});
