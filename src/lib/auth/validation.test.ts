import { describe, expect, it } from "vitest";
import { emailSchema, normalizePhone, otpSchema, passwordSchema, safeNext } from "./validation";
import { isProtectedPath } from "./mode";

describe("normalizePhone", () => {
  it("прибирає пробіли, дужки й дефіси", () => {
    expect(normalizePhone("+48 600-000 (000)")).toBe("+48600000000");
  });
  it("відхиляє номери без коду країни та задовгі", () => {
    expect(normalizePhone("600000000")).toBeNull();
    expect(normalizePhone("+1234567890123456")).toBeNull();
    expect(normalizePhone("+0123456789")).toBeNull();
  });
});

describe("safeNext", () => {
  it("пропускає внутрішні шляхи", () => {
    expect(safeNext("/events/42")).toBe("/events/42");
  });
  it("відкидає зовнішні й підозрілі адреси", () => {
    expect(safeNext("https://evil.example")).toBe("/");
    expect(safeNext("//evil.example")).toBe("/");
    expect(safeNext("/\\evil.example")).toBe("/");
    expect(safeNext(null)).toBe("/");
  });
});

describe("схеми", () => {
  it("пароль від 8 символів", () => {
    expect(passwordSchema.safeParse("1234567").success).toBe(false);
    expect(passwordSchema.safeParse("12345678").success).toBe(true);
  });
  it("email нормалізується до нижнього регістру", () => {
    expect(emailSchema.parse("  Anna@Example.COM ")).toBe("anna@example.com");
    expect(emailSchema.safeParse("not-an-email").success).toBe(false);
  });
  it("код рівно з 6 цифр", () => {
    expect(otpSchema.safeParse("123456").success).toBe(true);
    expect(otpSchema.safeParse("12345").success).toBe(false);
    expect(otpSchema.safeParse("12345a").success).toBe(false);
  });
});

describe("isProtectedPath", () => {
  it("захищає розділи застосунку, але не головну й вхід", () => {
    expect(isProtectedPath("/events/new")).toBe(true);
    expect(isProtectedPath("/discover")).toBe(true);
    // Список подій і сторінка події відкриті гостям: що саме видно, вирішує сторінка.
    expect(isProtectedPath("/events")).toBe(false);
    expect(isProtectedPath("/events/42")).toBe(false);
    expect(isProtectedPath("/settings")).toBe(true);
    expect(isProtectedPath("/")).toBe(false);
    expect(isProtectedPath("/login")).toBe(false);
    expect(isProtectedPath("/eventsx")).toBe(false);
  });
});
