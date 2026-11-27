/** Окремий вхід у трекер реклами для команди. Логін і пароль лежать у TRACKER_LOGIN і TRACKER_PASSWORD, сесія в cookie. */

export const TRACKER_COOKIE = "imin-tracker";
export const TRACKER_COOKIE_MAX_AGE = 60 * 60 * 24 * 30;

function same(a: string, b: string): boolean {
  // Порівняння за сталий час, щоб не вгадувати пароль по швидкості відповіді.
  let diff = a.length ^ b.length;
  const n = Math.max(a.length, b.length);
  for (let i = 0; i < n; i++) diff |= (a.charCodeAt(i) || 0) ^ (b.charCodeAt(i) || 0);
  return diff === 0;
}

export const trackerConfigured = () =>
  Boolean(process.env.TRACKER_LOGIN && process.env.TRACKER_PASSWORD);

export function trackerCredentialsOk(login: string, password: string): boolean {
  const l = process.env.TRACKER_LOGIN;
  const p = process.env.TRACKER_PASSWORD;
  if (!l || !p) return false;
  const okLogin = same(login.trim(), l);
  const okPassword = same(password, p);
  return okLogin && okPassword;
}

/** Значення cookie сесії: підпис логіна ключем-паролем. Зміна пароля скидає всі сесії. */
export async function trackerToken(): Promise<string | null> {
  const l = process.env.TRACKER_LOGIN;
  const p = process.env.TRACKER_PASSWORD;
  if (!l || !p) return null;
  const enc = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    enc.encode(p),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const sig = await crypto.subtle.sign("HMAC", key, enc.encode(`imin-tracker:${l}`));
  return [...new Uint8Array(sig)].map((b) => b.toString(16).padStart(2, "0")).join("");
}

export async function trackerSessionOk(cookieValue: string | undefined): Promise<boolean> {
  const token = await trackerToken();
  return Boolean(token && cookieValue && same(cookieValue, token));
}
