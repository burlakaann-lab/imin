/** Є ключі Supabase чи ні. Без ключів у розробці працює мок-вхід, у production вхід недоступний. */
export const supabaseConfigured = Boolean(
  process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY,
);

export const mockAuthEnabled = !supabaseConfigured && process.env.NODE_ENV !== "production";

export const MOCK_COOKIE = "imin_mock_user";
export const MOCK_OTP_CODE = "123456";

/** Маршрути, які потребують входу. */
export const PROTECTED_PREFIXES = [
  "/discover",
  "/events/new",
  "/requests",
  "/communities",
  "/people",
  "/me",
  "/settings",
  "/onboarding",
  "/verification",
  "/premium",
  "/host",
  "/notifications",
  "/admin",
  "/reset-password",
];

export function isProtectedPath(pathname: string) {
  return PROTECTED_PREFIXES.some(
    (prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`),
  );
}
