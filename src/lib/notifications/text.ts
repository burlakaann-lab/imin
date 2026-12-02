import en from "../../../messages/en.json";
import pl from "../../../messages/pl.json";
import uk from "../../../messages/uk.json";
import type { Notification } from "./types";

const ALL = { en, pl, uk } as const;
type Locale = keyof typeof ALL;

const fill = (template: string, params: Notification["params"]) =>
  template.replace(/\{(\w+)\}/g, (_, key: string) => String(params[key] ?? ""));

/** Короткий підпис типу сповіщення («New message»), для позначки в листі. */
export function labelOf(locale: string, type: Notification["type"]): string {
  return ALL[(locale in ALL ? locale : "en") as Locale].notifications.types[type].label;
}

/** Заголовок і текст сповіщення мовою користувача. Однаково працює для inbox і push (без контексту запиту). */
export function renderNotification(
  locale: string,
  n: Pick<Notification, "type" | "params">,
): { title: string; body: string } {
  const messages = ALL[(locale in ALL ? locale : "en") as Locale].notifications.types;
  const entry = messages[n.type];
  return { title: fill(entry.title, n.params), body: fill(entry.body, n.params) };
}
