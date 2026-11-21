export const APP_NAME = process.env.NEXT_PUBLIC_APP_NAME ?? process.env.APP_NAME ?? "Imin";

export const locales = ["pl", "en", "uk"] as const;
export type Locale = (typeof locales)[number];
export const defaultLocale: Locale = "en";
export const LOCALE_COOKIE = "NEXT_LOCALE";

export function isLocale(value: string | undefined | null): value is Locale {
  return !!value && (locales as readonly string[]).includes(value);
}

/** Вибирає мову за заголовком Accept-Language. Повертає defaultLocale, якщо збігів немає. */
export function detectLocale(acceptLanguage: string | null | undefined): Locale {
  if (!acceptLanguage) return defaultLocale;
  const wanted = acceptLanguage
    .split(",")
    .map((part) => {
      const [tag, q] = part.trim().split(";q=");
      return { lang: tag.toLowerCase().split("-")[0], q: q ? Number(q) : 1 };
    })
    .sort((a, b) => b.q - a.q);
  for (const { lang } of wanted) {
    if (isLocale(lang)) return lang;
  }
  return defaultLocale;
}

export const CITY = { slug: "warsaw", name: "Warsaw", currency: "PLN" } as const;
