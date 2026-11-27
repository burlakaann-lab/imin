import Link from "next/link";
import { ChevronLeft, ChevronRight } from "lucide-react";
import { monthGrid, monthKey, monthOf, shiftMonth, type Month } from "@/lib/events/calendar";

export type DayInfo = { count: number; mine: boolean };

/** Місяць у вигляді сітки: на днях із подіями крапка, на твоїх записах заливка. День відкриває список знизу. */
export function EventsCalendar({
  month,
  locale,
  days,
  selected,
  today,
  hrefDay,
  hrefMonth,
  labels,
}: {
  month: Month;
  locale: string;
  days: Record<string, DayInfo>;
  selected: string | null;
  today: string;
  hrefDay: (date: string) => string;
  hrefMonth: (month: Month) => string;
  labels: { prev: string; next: string; eventsOn: (date: string, count: number) => string };
}) {
  const title = new Intl.DateTimeFormat(locale, {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(Date.UTC(month.year, month.month - 1, 1));
  const weekdays = Array.from({ length: 7 }, (_, i) =>
    new Intl.DateTimeFormat(locale, { weekday: "short", timeZone: "UTC" }).format(
      Date.UTC(2026, 10, 30 + i),
    ),
  );
  const current = monthKey(month);
  const nav = "border-border flex size-10 items-center justify-center rounded-full border";

  return (
    <section
      data-testid="events-calendar"
      className="bg-surface border-border flex flex-col gap-3 rounded-2xl border p-4"
    >
      <header className="flex items-center justify-between">
        <Link href={hrefMonth(shiftMonth(month, -1))} aria-label={labels.prev} className={nav}>
          <ChevronLeft className="size-5" aria-hidden />
        </Link>
        <h2 className="font-display text-lg font-bold capitalize">{title}</h2>
        <Link href={hrefMonth(shiftMonth(month, 1))} aria-label={labels.next} className={nav}>
          <ChevronRight className="size-5" aria-hidden />
        </Link>
      </header>
      <div className="text-muted grid grid-cols-7 text-center text-xs font-semibold uppercase">
        {weekdays.map((w) => (
          <span key={w}>{w}</span>
        ))}
      </div>
      <div className="grid grid-cols-7 gap-y-1">
        {monthGrid(month)
          .flat()
          .map((date) => {
            const inMonth = monthOf(date) === current;
            const info = days[date];
            const isSelected = date === selected;
            const dayNumber = Number(date.slice(8));
            if (!inMonth) return <span key={date} aria-hidden />;
            return (
              <Link
                key={date}
                href={hrefDay(date)}
                aria-current={isSelected ? "date" : undefined}
                aria-label={labels.eventsOn(date, info?.count ?? 0)}
                data-testid={info ? "calendar-day-with-events" : undefined}
                className={`mx-auto flex size-11 flex-col items-center justify-center rounded-full text-sm font-semibold ${
                  isSelected
                    ? "bg-ink text-bg"
                    : info?.mine
                      ? "bg-mint text-mint-ink"
                      : date === today
                        ? "border-ink border"
                        : ""
                }`}
              >
                {dayNumber}
                <span
                  aria-hidden
                  className={`mt-0.5 size-1.5 rounded-full ${
                    info ? (isSelected ? "bg-bg" : "bg-primary") : "bg-transparent"
                  }`}
                />
              </Link>
            );
          })}
      </div>
    </section>
  );
}
