import { afterEach, beforeEach, describe, expect, it } from "vitest";
import { trackerAuthOk } from "./tracker-auth";

const basic = (v: string) => `Basic ${btoa(v)}`;

describe("вхід у трекер", () => {
  beforeEach(() => {
    process.env.TRACKER_LOGIN = "team";
    process.env.TRACKER_PASSWORD = "s3cret:pass";
  });
  afterEach(() => {
    delete process.env.TRACKER_LOGIN;
    delete process.env.TRACKER_PASSWORD;
  });
  it("пускає з правильними логіном і паролем, навіть із двокрапкою в паролі", () => {
    expect(trackerAuthOk(basic("team:s3cret:pass"))).toBe(true);
  });
  it("не пускає з неправильним паролем, логіном чи без заголовка", () => {
    expect(trackerAuthOk(basic("team:wrong"))).toBe(false);
    expect(trackerAuthOk(basic("other:s3cret:pass"))).toBe(false);
    expect(trackerAuthOk(null)).toBe(false);
    expect(trackerAuthOk("Basic !!!")).toBe(false);
  });
  it("без налаштованих змінних не пускає нікого", () => {
    delete process.env.TRACKER_PASSWORD;
    expect(trackerAuthOk(basic("team:"))).toBe(false);
  });
});
