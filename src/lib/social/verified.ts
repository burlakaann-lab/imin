import type { CurrentUser } from "@/lib/auth/types";

/**
 * Хто може писати й приєднуватися: має підтверджений контакт.
 * Строгий режим (обовʼязково телефон) вмикається REQUIRE_PHONE=true, коли підключимо SMS-провайдера.
 */
export function isVerified(
  user: Pick<CurrentUser, "emailConfirmed" | "phoneConfirmed">,
  requirePhone = process.env.REQUIRE_PHONE === "true",
): boolean {
  if (requirePhone) return user.phoneConfirmed && user.emailConfirmed;
  return user.emailConfirmed || user.phoneConfirmed;
}
