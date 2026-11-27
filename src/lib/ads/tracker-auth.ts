/** Окремий вхід у трекер реклами для команди (HTTP Basic). Логін і пароль лежать у змінних TRACKER_LOGIN і TRACKER_PASSWORD. */

function same(a: string, b: string): boolean {
  // Порівняння за сталий час, щоб не вгадувати пароль по швидкості відповіді.
  let diff = a.length ^ b.length;
  const n = Math.max(a.length, b.length);
  for (let i = 0; i < n; i++) diff |= (a.charCodeAt(i) || 0) ^ (b.charCodeAt(i) || 0);
  return diff === 0;
}

export const trackerConfigured = () =>
  Boolean(process.env.TRACKER_LOGIN && process.env.TRACKER_PASSWORD);

export function trackerAuthOk(header: string | null): boolean {
  const login = process.env.TRACKER_LOGIN;
  const password = process.env.TRACKER_PASSWORD;
  if (!login || !password || !header?.startsWith("Basic ")) return false;
  let decoded: string;
  try {
    decoded = new TextDecoder().decode(
      Uint8Array.from(atob(header.slice(6)), (c) => c.charCodeAt(0)),
    );
  } catch {
    return false;
  }
  const at = decoded.indexOf(":");
  if (at < 0) return false;
  const okLogin = same(decoded.slice(0, at), login);
  const okPassword = same(decoded.slice(at + 1), password);
  return okLogin && okPassword;
}
