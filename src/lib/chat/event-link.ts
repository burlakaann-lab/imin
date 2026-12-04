/** Подія в повідомленні чату: останній рядок із посиланням /events/<id>, решта тексту лишається звичайною. */
const LINK = /(?:^|\n)[ \t]*(?:https?:\/\/[^\s/]+)?\/events\/([0-9a-f-]{36})[ \t]*$/i;

export function splitEventLink(body: string): { text: string; eventId: string | null } {
  const m = LINK.exec(body);
  if (!m) return { text: body, eventId: null };
  return { text: body.slice(0, m.index).trim(), eventId: m[1].toLowerCase() };
}

export const withEventLink = (text: string, eventId: string) =>
  `${text.trim()}${text.trim() ? "\n" : ""}/events/${eventId}`;
