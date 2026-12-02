import { afterEach, describe, expect, it, vi } from "vitest";
import { verifyUnsubscribeToken, unsubscribeToken } from "@/lib/mail/unsubscribe";
import { composeEmail, shouldEmail } from "./email";
import { DEFAULT_PREFS, type Notification } from "./types";

const n = (patch: Partial<Notification> = {}): Notification => ({
  id: "n1",
  userId: "u1",
  type: "chat_message",
  params: { name: "Anna" },
  url: "/chats/c1",
  createdAt: "2026-12-02T12:00:00Z",
  readAt: null,
  deliverAfter: "2026-12-02T12:00:00Z",
  pushSentAt: null,
  dedupeKey: null,
  ...patch,
});
const NOON = new Date("2026-12-02T11:00:00Z"); // 12:00 за Варшавою
const NIGHT = new Date("2026-12-02T23:30:00Z"); // 00:30 за Варшавою

afterEach(() => vi.unstubAllEnvs());

describe("shouldEmail", () => {
  it("листи про чат і запити йдуть, нагадування про події ні", () => {
    expect(shouldEmail(n(), DEFAULT_PREFS, NOON)).toBe(true);
    expect(shouldEmail(n({ type: "request_received" }), DEFAULT_PREFS, NOON)).toBe(true);
    expect(shouldEmail(n({ type: "event_reminder_2h" }), DEFAULT_PREFS, NOON)).toBe(false);
  });
  it("вимкнені листи чи вимкнений тип не шлемо", () => {
    expect(shouldEmail(n(), { ...DEFAULT_PREFS, emailEnabled: false }, NOON)).toBe(false);
    expect(shouldEmail(n(), { ...DEFAULT_PREFS, types: { chat_message: false } }, NOON)).toBe(
      false,
    );
  });
  it("у тихі години листа немає", () => {
    expect(shouldEmail(n(), DEFAULT_PREFS, NIGHT)).toBe(false);
    expect(shouldEmail(n(), { ...DEFAULT_PREFS, quietEnabled: false }, NIGHT)).toBe(true);
  });
});

describe("composeEmail", () => {
  const args = {
    to: "a@b.co",
    userId: "u1",
    locale: "uk",
    site: "https://imin.test",
    notification: n(),
  };
  it("без секрету для відписки листа не складаємо", () => {
    vi.stubEnv("CRON_SECRET", "");
    vi.stubEnv("UNSUBSCRIBE_SECRET", "");
    expect(composeEmail(args)).toBeNull();
  });
  it("є посилання на чат і відписку, а текст повідомлення не потрапляє в лист", () => {
    vi.stubEnv("CRON_SECRET", "s3cret");
    const mail = composeEmail(args)!;
    expect(mail.to).toEqual(["a@b.co"]);
    expect(mail.text).toContain("https://imin.test/chats/c1");
    const secret = composeEmail({
      ...args,
      notification: n({ params: { name: "Anna", message: "ПРИВАТНИЙ ТЕКСТ" } }),
    })!;
    expect(secret.text).not.toContain("ПРИВАТНИЙ ТЕКСТ");
    expect(secret.html).not.toContain("ПРИВАТНИЙ ТЕКСТ");
    // Імені відправника в листі немає, лише «людина зі спільними інтересами».
    expect(mail.subject).not.toContain("Anna");
    expect(mail.html).not.toContain("Anna");
    expect(mail.subject).toContain("shared interests");
    const pl = composeEmail({ ...args, locale: "pl" })!;
    expect(pl.subject).toContain("podobnych zainteresowaniach");
    expect(mail.text).toContain("https://imin.test/api/unsubscribe?u=u1&t=");
    expect(mail.headers?.["List-Unsubscribe"]).toContain("/api/unsubscribe");
  });
});

describe("токен відписки", () => {
  it("підходить лише своїй людині", () => {
    vi.stubEnv("CRON_SECRET", "s3cret");
    const token = unsubscribeToken("u1")!;
    expect(verifyUnsubscribeToken("u1", token)).toBe(true);
    expect(verifyUnsubscribeToken("u2", token)).toBe(false);
    expect(verifyUnsubscribeToken("u1", "x".repeat(token.length))).toBe(false);
    expect(verifyUnsubscribeToken("u1", "short")).toBe(false);
  });
});
