import { createHmac, timingSafeEqual } from "node:crypto";

const secret = () => process.env.UNSUBSCRIBE_SECRET || process.env.CRON_SECRET || "";

/** Підпис для посилання «відписатись», щоб ніхто не міг вимкнути листи чужій людині. Без секрету листи не шлемо. */
export function unsubscribeToken(userId: string): string | null {
  const key = secret();
  if (!key) return null;
  return createHmac("sha256", key).update(`unsub:${userId}`).digest("hex");
}

export function verifyUnsubscribeToken(userId: string, token: string): boolean {
  const expected = unsubscribeToken(userId);
  if (!expected || token.length !== expected.length) return false;
  return timingSafeEqual(Buffer.from(expected), Buffer.from(token));
}
