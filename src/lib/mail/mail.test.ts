import { afterEach, describe, expect, it, vi } from "vitest";
import { reportMail } from "./report-mail";
import { adminEmails, sendMail } from "./send";

afterEach(() => vi.unstubAllEnvs());

describe("sendMail", () => {
  it("без ключа нічого не шле й не падає", async () => {
    vi.stubEnv("RESEND_API_KEY", "");
    const fetchSpy = vi.fn();
    expect(await sendMail({ to: ["a@b.co"], subject: "s", text: "t" }, fetchSpy as never)).toBe(
      false,
    );
    expect(fetchSpy).not.toHaveBeenCalled();
  });
  it("з ключем відправляє запит у Resend з потрібними полями", async () => {
    vi.stubEnv("RESEND_API_KEY", "key123");
    vi.stubEnv("MAIL_FROM", "Imin <hi@imin.test>");
    const fetchSpy = vi.fn().mockResolvedValue({ ok: true });
    expect(await sendMail({ to: ["a@b.co"], subject: "S", text: "T" }, fetchSpy as never)).toBe(
      true,
    );
    const [url, init] = fetchSpy.mock.calls[0];
    expect(url).toBe("https://api.resend.com/emails");
    expect(init.headers.authorization).toBe("Bearer key123");
    expect(JSON.parse(init.body)).toEqual({
      from: "Imin <hi@imin.test>",
      to: ["a@b.co"],
      subject: "S",
      text: "T",
    });
  });
  it("помилка мережі повертає false, а не кидає", async () => {
    vi.stubEnv("RESEND_API_KEY", "key123");
    const boom = vi.fn().mockRejectedValue(new Error("down"));
    vi.spyOn(console, "error").mockImplementation(() => {});
    expect(await sendMail({ to: ["a@b.co"], subject: "S", text: "T" }, boom as never)).toBe(false);
  });
  it("без одержувачів не шле", async () => {
    vi.stubEnv("RESEND_API_KEY", "key123");
    const fetchSpy = vi.fn();
    expect(await sendMail({ to: [], subject: "S", text: "T" }, fetchSpy as never)).toBe(false);
  });
});

describe("листи адміну", () => {
  it("адреси з ADMIN_EMAILS без пробілів і порожніх", () => {
    vi.stubEnv("ADMIN_EMAILS", " a@b.co, ,c@d.co ");
    expect(adminEmails()).toEqual(["a@b.co", "c@d.co"]);
  });
  it("лист про скаргу містить причину, коментар і посилання на адмінку", () => {
    const m = reportMail(
      { targetType: "user", reason: "spam", comment: "Ads" },
      "https://imin.test/",
      ["a@b.co"],
    );
    expect(m.subject).toContain("user");
    expect(m.text).toContain("spam");
    expect(m.text).toContain("Ads");
    expect(m.text).toContain("https://imin.test/admin");
  });
});
