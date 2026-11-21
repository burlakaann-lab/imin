/**
 * Лист через Resend (https://resend.com), звичайним HTTP-запитом без пакетів.
 * Без RESEND_API_KEY нічого не робить: застосунок працює, просто листи не йдуть.
 * Помилка листа ніколи не ламає основну дію.
 */
export type Mail = { to: string[]; subject: string; text: string };

export const mailConfigured = () => Boolean(process.env.RESEND_API_KEY);

export async function sendMail(mail: Mail, fetchImpl: typeof fetch = fetch): Promise<boolean> {
  const key = process.env.RESEND_API_KEY;
  if (!key || mail.to.length === 0) return false;
  try {
    const response = await fetchImpl("https://api.resend.com/emails", {
      method: "POST",
      headers: { authorization: `Bearer ${key}`, "content-type": "application/json" },
      body: JSON.stringify({
        from: process.env.MAIL_FROM ?? "Imin <onboarding@resend.dev>",
        to: mail.to,
        subject: mail.subject,
        text: mail.text,
      }),
    });
    return response.ok;
  } catch (error) {
    console.error("sendMail failed", error);
    return false;
  }
}

/** Адреси адміністраторів із ADMIN_EMAILS. */
export function adminEmails(): string[] {
  return (process.env.ADMIN_EMAILS ?? "")
    .split(",")
    .map((e) => e.trim())
    .filter(Boolean);
}
