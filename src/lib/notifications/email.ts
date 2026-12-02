import { sendMail, type Mail } from "@/lib/mail/send";
import { unsubscribeToken } from "@/lib/mail/unsubscribe";
import { deliverAfter } from "./rules";
import { labelOf, renderNotification } from "./text";
import type { Notification, NotificationPrefs, NotificationType } from "./types";

/** Про що пишемо листом: нові події, запити й повідомлення. Нагадування про події йдуть пушем. */
export const EMAIL_TYPES: readonly NotificationType[] = [
  "request_received",
  "request_accepted",
  "request_expiring",
  "chat_message",
  "event_match",
];

/** Листи англійською або польською. Українська людина отримує англійський лист. */
export type EmailLang = "en" | "pl";
export const emailLang = (locale: string): EmailLang => (locale === "pl" ? "pl" : "en");

const TEXT = {
  en: {
    open: "Open Imin",
    off: "Turn these emails off",
    why: "You get this because you have an account on Imin.",
    hidden: "Open Imin to read it.",
  },
  pl: {
    open: "Otwórz Imin",
    off: "Wyłącz te maile",
    why: "Dostajesz tę wiadomość, bo masz konto w Imin.",
    hidden: "Otwórz Imin, żeby przeczytać.",
  },
} as const;

/**
 * Тексти листів про людей: без імені й без змісту повідомлення. Імені в листі немає навмисно,
 * щоб не світити його в пошті; хто це, людина побачить уже в застосунку.
 */
const PERSON_COPY: Record<
  EmailLang,
  Partial<Record<NotificationType, { title: string; body: string }>>
> = {
  en: {
    request_received: {
      title: "Someone with shared interests wants to meet",
      body: "You have a new request. Open Imin to see who it is and reply.",
    },
    chat_message: {
      title: "You have a new message from someone with shared interests",
      body: "Open Imin to read it and reply.",
    },
    request_accepted: {
      title: "Your request was accepted",
      body: "You can chat now. Open Imin to say hi.",
    },
    request_expiring: {
      title: "A request is about to expire",
      body: "Open Imin and answer before it expires.",
    },
  },
  pl: {
    request_received: {
      title: "Ktoś o podobnych zainteresowaniach chce się spotkać",
      body: "Masz nową prośbę. Otwórz Imin, żeby zobaczyć, kto to, i odpowiedzieć.",
    },
    chat_message: {
      title: "Masz nową wiadomość od osoby o podobnych zainteresowaniach",
      body: "Otwórz Imin, żeby ją przeczytać i odpowiedzieć.",
    },
    request_accepted: {
      title: "Twoja prośba została przyjęta",
      body: "Możecie już pisać. Otwórz Imin i się przywitaj.",
    },
    request_expiring: {
      title: "Prośba wkrótce wygaśnie",
      body: "Otwórz Imin i odpowiedz, zanim wygaśnie.",
    },
  },
};

/** Підпис кнопки залежить від того, що людині треба зробити. */
const CTA: Record<EmailLang, Partial<Record<NotificationType, string>>> = {
  en: {
    request_received: "Reply",
    request_expiring: "Reply",
    chat_message: "Reply",
    request_accepted: "Open chat",
    event_match: "View event",
  },
  pl: {
    request_received: "Odpowiedz",
    request_expiring: "Odpowiedz",
    chat_message: "Odpowiedz",
    request_accepted: "Otwórz czat",
    event_match: "Zobacz wydarzenie",
  },
};

// Кольори застосунку (світла тема): globals.css.
const INK = "#17171b";
const BODY = "#3d3b37";
const MUTED = "#65635d";
const BG = "#faf9f6";
const BORDER = "#e8e5dd";
const PRIMARY = "#d9482b";
const SOFT = "#fbe6df";
const SOFT_INK = "#7a2410";

const escape = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;");

/** Чи варто слати лист: тип з переліку, листи не вимкнені, не тихі години. */
export function shouldEmail(n: Notification, prefs: NotificationPrefs, now: Date): boolean {
  if (!EMAIL_TYPES.includes(n.type)) return false;
  if (!prefs.emailEnabled || prefs.types[n.type] === false) return false;
  return deliverAfter(now, prefs).getTime() <= now.getTime();
}

/** Складає лист із сповіщення. Повертає null, якщо немає секрету для посилання «відписатись». */
export function composeEmail(args: {
  to: string;
  userId: string;
  locale: string;
  site: string;
  notification: Pick<Notification, "type" | "params" | "url">;
}): Mail | null {
  const token = unsubscribeToken(args.userId);
  if (!token) return null;
  const lang = emailLang(args.locale);
  const t = TEXT[lang];
  // Про людей пишемо без імені й без тексту повідомлення: пошта менш захищена, ніж застосунок.
  const { title, body } =
    PERSON_COPY[lang][args.notification.type] ??
    renderNotification(lang, {
      ...args.notification,
      params: { ...args.notification.params, message: t.hidden },
    });
  const label = labelOf(lang, args.notification.type);
  const cta = CTA[lang][args.notification.type] ?? t.open;
  const open = `${args.site}${args.notification.url}`;
  const off = `${args.site}/api/unsubscribe?u=${args.userId}&t=${token}`;
  return {
    to: [args.to],
    subject: title,
    text: `${title}\n${body}\n\n${cta}: ${open}\n\n--\n${t.why}\n${t.off}: ${off}\n`,
    html: `<!doctype html><html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>${escape(title)}</title></head><body style="margin:0;padding:0;background:${BG}">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="background:${BG};padding:24px 12px"><tr><td align="center">
<table role="presentation" width="100%" cellpadding="0" cellspacing="0" style="max-width:480px;font-family:Inter,-apple-system,'Segoe UI',Roboto,Helvetica,Arial,sans-serif">
<tr><td style="padding:0 4px 16px;font-size:28px;font-weight:800;letter-spacing:-0.02em;color:${INK}">imin<span style="color:${PRIMARY}">.</span></td></tr>
<tr><td style="background:#ffffff;border:1px solid ${BORDER};border-radius:20px;padding:28px 24px">
<span style="display:inline-block;background:${SOFT};color:${SOFT_INK};font-size:12px;font-weight:700;border-radius:999px;padding:4px 12px">${escape(label)}</span>
<h1 style="margin:16px 0 8px;font-size:22px;line-height:1.25;font-weight:800;color:${INK}">${escape(title)}</h1>
<p style="margin:0 0 24px;font-size:16px;line-height:1.5;color:${BODY}">${escape(body)}</p>
<a href="${escape(open)}" style="display:block;background:${PRIMARY};color:#ffffff;text-decoration:none;text-align:center;font-size:16px;font-weight:700;border-radius:14px;padding:14px 20px">${cta}</a>
</td></tr>
<tr><td style="padding:16px 8px 0;font-size:12px;line-height:1.5;color:${MUTED};text-align:center">${t.why}<br><a href="${escape(off)}" style="color:${MUTED}">${t.off}</a></td></tr>
</table></td></tr></table></body></html>`,
    headers: {
      "List-Unsubscribe": `<${off}>`,
      "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
    },
  };
}

export async function sendNotificationEmail(args: Parameters<typeof composeEmail>[0]) {
  const mail = composeEmail(args);
  return mail ? sendMail(mail) : false;
}
