import nodemailer from "nodemailer";

/**
 * Лист двома шляхами. Якщо задано SMTP_USER і SMTP_PASSWORD, іде через SMTP (за замовчуванням Gmail).
 * Інакше через Resend (https://resend.com) звичайним HTTP-запитом, якщо є RESEND_API_KEY.
 * Без жодного з них нічого не робить: застосунок працює, просто листи не йдуть.
 * Помилка листа ніколи не ламає основну дію.
 */
export type Mail = {
  to: string[];
  subject: string;
  text: string;
  html?: string;
  /** Додаткові заголовки, наприклад List-Unsubscribe. */
  headers?: Record<string, string>;
};

/** Прибирає пробіли й лапки, які легко потрапляють у змінні при копіюванні (пароль застосунку Google показує групами з пробілами). */
const clean = (value: string | undefined) => (value ?? "").replace(/["'\s]/g, "");

const smtpConfigured = () =>
  Boolean(clean(process.env.SMTP_USER) && clean(process.env.SMTP_PASSWORD));

/** Для перевірки налаштувань: що бачить сервер, без самого пароля. */
export const smtpDiagnostics = () => ({
  user: clean(process.env.SMTP_USER),
  passwordLength: clean(process.env.SMTP_PASSWORD).length,
  rawPasswordLength: (process.env.SMTP_PASSWORD ?? "").length,
});

export const mailConfigured = () => smtpConfigured() || Boolean(process.env.RESEND_API_KEY);

async function sendViaSmtp(mail: Mail): Promise<boolean> {
  const user = clean(process.env.SMTP_USER);
  const transport = nodemailer.createTransport({
    host: process.env.SMTP_HOST ?? "smtp.gmail.com",
    port: Number(process.env.SMTP_PORT ?? 465),
    secure: (process.env.SMTP_PORT ?? "465") === "465",
    auth: { user, pass: clean(process.env.SMTP_PASSWORD) },
  });
  await transport.sendMail({
    from: process.env.MAIL_FROM ?? `Imin <${user}>`,
    to: mail.to,
    subject: mail.subject,
    text: mail.text,
    html: mail.html,
    headers: mail.headers,
  });
  return true;
}

/** Те саме, що sendMail, але повертає причину невдачі. Для перевірки налаштувань. */
export async function sendMailDetailed(
  mail: Mail,
): Promise<{ ok: boolean; via: "smtp" | "resend" | "none"; error?: string }> {
  if (!smtpConfigured())
    return { ok: false, via: "none", error: "SMTP_USER або SMTP_PASSWORD не задано" };
  try {
    return { ok: await sendViaSmtp(mail), via: "smtp" };
  } catch (error) {
    return {
      ok: false,
      via: "smtp",
      error: error instanceof Error ? error.message : String(error),
    };
  }
}

export async function sendMail(mail: Mail, fetchImpl: typeof fetch = fetch): Promise<boolean> {
  if (mail.to.length === 0) return false;
  if (smtpConfigured()) {
    try {
      return await sendViaSmtp(mail);
    } catch (error) {
      console.error("sendMail (smtp) failed", error);
      return false;
    }
  }
  const key = process.env.RESEND_API_KEY;
  if (!key) return false;
  try {
    const response = await fetchImpl("https://api.resend.com/emails", {
      method: "POST",
      headers: { authorization: `Bearer ${key}`, "content-type": "application/json" },
      body: JSON.stringify({
        from: process.env.MAIL_FROM ?? "Imin <onboarding@resend.dev>",
        to: mail.to,
        subject: mail.subject,
        text: mail.text,
        html: mail.html,
        headers: mail.headers,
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
