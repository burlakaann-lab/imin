import Link from "next/link";
import { useLocale, useTranslations } from "next-intl";
import { CalendarDays, Languages, MapPin } from "lucide-react";
import { ACTIVITY_EMOJI } from "@/config/emoji";
import { WARSAW_TZ } from "@/config/plans";
import { formatPln } from "@/lib/events/format";
import type { EventItem } from "@/lib/events/types";

export function EventCard({
  event,
  whenLabel,
  spotsLeft,
  match = false,
  badge,
}: {
  event: EventItem;
  whenLabel: string;
  spotsLeft: number;
  /** Підходить під інтереси людини: підсвічуємо. */
  match?: boolean;
  badge?: "joined" | "hosting";
}) {
  const t = useTranslations("events");
  const ot = useTranslations("onboarding");
  const locale = useLocale();
  const languageLabel = new Intl.DisplayNames([locale], { type: "language" }).of(event.language);
  const free = event.priceGrosze === 0;
  const start = Date.parse(event.startsAt);
  const weekday = new Intl.DateTimeFormat(locale, { weekday: "short", timeZone: WARSAW_TZ }).format(
    start,
  );
  const dayNumber = new Intl.DateTimeFormat("en-US", {
    day: "numeric",
    timeZone: WARSAW_TZ,
  }).format(start);
  // Не більше 12 сегментів: на великих групах шкала стискається пропорційно.
  const segments = Math.min(event.capacity, 12);
  const taken = event.capacity - spotsLeft;
  const filled = Math.min(segments, Math.round((taken / event.capacity) * segments));
  return (
    <li>
      <Link
        href={`/events/${event.id}`}
        className={`bg-surface flex flex-col gap-2 overflow-hidden rounded-2xl border transition-colors hover:border-current ${
          match ? "border-primary ring-primary/20 ring-2" : "border-border"
        }`}
      >
        {event.imageType && (
          // eslint-disable-next-line @next/next/no-img-element
          <img
            src={`/api/event-images/${event.id}`}
            alt=""
            loading="lazy"
            className="aspect-[16/9] w-full object-cover"
          />
        )}
        <div className="flex flex-col gap-2 p-4">
          {(match || badge) && (
            <div className="flex flex-wrap gap-2">
              {badge && (
                <span className="bg-mint text-mint-ink rounded-full px-2.5 py-0.5 text-xs font-bold">
                  {t(`card.${badge}`)}
                </span>
              )}
              {match && !badge && (
                <span className="bg-accent-soft text-accent-ink rounded-full px-2.5 py-0.5 text-xs font-bold">
                  {t("card.match")}
                </span>
              )}
            </div>
          )}
          <div className="flex gap-3">
            <span
              aria-hidden
              className="bg-fill flex size-12 shrink-0 flex-col items-center justify-center rounded-full leading-none"
            >
              <small className="text-muted text-[10px] font-semibold uppercase">{weekday}</small>
              <span className="text-lg font-extrabold">{dayNumber}</span>
            </span>
            <div className="flex min-w-0 flex-1 flex-col gap-1.5">
              <div className="flex items-start justify-between gap-3">
                <h2 className="font-display text-xl leading-tight font-extrabold">{event.title}</h2>
                <span
                  className={`shrink-0 rounded-full px-2.5 py-0.5 text-xs font-bold ${
                    free ? "bg-mint text-mint-ink" : "bg-amber text-amber-ink"
                  }`}
                >
                  {free ? t("card.free") : t("card.price", { price: formatPln(event.priceGrosze) })}
                </span>
              </div>
              <p className="text-muted text-sm font-medium">
                <span aria-hidden>{ACTIVITY_EMOJI[event.activity]} </span>
                {ot(`options.activity.${event.activity}`)}
              </p>
              <div className="text-muted flex flex-wrap gap-x-4 gap-y-1 text-sm">
                <span className="flex items-center gap-1.5">
                  <CalendarDays className="size-4" aria-hidden />
                  {whenLabel}
                </span>
                <span className="flex items-center gap-1.5">
                  <MapPin className="size-4" aria-hidden />
                  {ot(`options.district.${event.district}`)}
                </span>
                <span className="flex items-center gap-1.5">
                  <Languages className="size-4" aria-hidden />
                  {languageLabel ?? event.language}
                </span>
              </div>
              <div className="mt-0.5 flex flex-col gap-1">
                <div aria-hidden className="flex gap-1">
                  {Array.from({ length: segments }, (_, n) => (
                    <span
                      key={n}
                      className={`h-1.5 flex-1 rounded-full ${n < filled ? "bg-primary" : "bg-border"}`}
                    />
                  ))}
                </div>
                <span className="text-muted text-xs font-medium">
                  {spotsLeft > 0 ? t("card.spotsLeft", { count: spotsLeft }) : t("card.full")}
                </span>
              </div>
            </div>
          </div>
        </div>
      </Link>
    </li>
  );
}
