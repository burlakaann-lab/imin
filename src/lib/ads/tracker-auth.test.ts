import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { trackerCredentialsOk, trackerSessionOk, trackerToken } from "./tracker-auth";

describe("вхід у трекер", () => {
  beforeEach(() => {
    process.env.TRACKER_LOGIN = "team";
    process.env.TRACKER_PASSWORD = "s3cret:pass";
  });
  afterEach(() => {
    delete process.env.TRACKER_LOGIN;
    delete process.env.TRACKER_PASSWORD;
  });
  it("пускає з правильними логіном і паролем (пробіли навколо логіна не заважають)", () => {
    expect(trackerCredentialsOk("team", "s3cret:pass")).toBe(true);
    expect(trackerCredentialsOk(" team ", "s3cret:pass")).toBe(true);
  });
  it("не пускає з неправильним паролем чи логіном", () => {
    expect(trackerCredentialsOk("team", "wrong")).toBe(false);
    expect(trackerCredentialsOk("other", "s3cret:pass")).toBe(false);
    expect(trackerCredentialsOk("", "")).toBe(false);
  });
  it("без налаштованих змінних не пускає нікого", async () => {
    delete process.env.TRACKER_PASSWORD;
    expect(trackerCredentialsOk("team", "")).toBe(false);
    expect(await trackerToken()).toBeNull();
    expect(await trackerSessionOk("anything")).toBe(false);
  });
  it("сесія: правильний токен проходить, чужий і порожній ні, зміна пароля скидає сесію", async () => {
    const token = await trackerToken();
    expect(token).toMatch(/^[0-9a-f]{64}$/);
    expect(await trackerSessionOk(token!)).toBe(true);
    expect(await trackerSessionOk("deadbeef")).toBe(false);
    expect(await trackerSessionOk(undefined)).toBe(false);
    process.env.TRACKER_PASSWORD = "another";
    expect(await trackerSessionOk(token!)).toBe(false);
  });
});
