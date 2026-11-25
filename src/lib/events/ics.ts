import { endsAtMs } from "./deposit";
import type { EventItem } from "./types";

const stamp = (ms: number) =>
  new Date(ms)
    .toISOString()
    .replace(/[-:]/g, "")
    .replace(/\.\d{3}/, "");

/** Екранує текст за RFC 5545: кома, крапка з комою, зворотна скісна риска й переноси рядків. */
const esc = (s: string) =>
  s.replace(/\\/g, "\\\\").replace(/;/g, "\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");

/** Файл календаря для події. Адресу додаємо лише коли людині дозволено її бачити. */
export function eventIcs(event: EventItem, url: string, showVenue: boolean): string {
  const start = Date.parse(event.startsAt);
  return [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//Imin//Events//EN",
    "CALSCALE:GREGORIAN",
    "BEGIN:VEVENT",
    `UID:${event.id}@imin`,
    `DTSTAMP:${stamp(Date.now())}`,
    `DTSTART:${stamp(start)}`,
    `DTEND:${stamp(endsAtMs(event.startsAt, event.durationMin))}`,
    `SUMMARY:${esc(event.title)}`,
    ...(showVenue ? [`LOCATION:${esc(`${event.venueName}, ${event.venueAddress}`)}`] : []),
    `DESCRIPTION:${esc(url)}`,
    `URL:${url}`,
    // Нагадування за 2 години й за добу.
    "BEGIN:VALARM",
    "TRIGGER:-PT2H",
    "ACTION:DISPLAY",
    `DESCRIPTION:${esc(event.title)}`,
    "END:VALARM",
    "BEGIN:VALARM",
    "TRIGGER:-P1D",
    "ACTION:DISPLAY",
    `DESCRIPTION:${esc(event.title)}`,
    "END:VALARM",
    "END:VEVENT",
    "END:VCALENDAR",
    "",
  ].join("\r\n");
}
