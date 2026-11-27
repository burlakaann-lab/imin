export const UTM_COOKIE = "imin-utm";

/** Залишає в мітці лише безпечні символи й обрізає до 50. Пробіли стають підкресленням (Facebook підставляє назви з пробілами). Порожнє значення дає null. */
export function cleanUtm(value: string | null | undefined): string | null {
  const v = (value ?? "")
    .trim()
    .toLowerCase()
    .replace(/\s+/g, "_")
    .replace(/[^a-z0-9._-]/g, "")
    .slice(0, 50);
  return v || null;
}

export type Utm = {
  source: string;
  campaign: string | null;
  adset: string | null;
  ad: string | null;
};

export const packUtm = (u: {
  source: string;
  campaign: string | null;
  adset?: string | null;
  ad?: string | null;
}) => [u.source, u.campaign ?? "", u.adset ?? "", u.ad ?? ""].join("|");

export function unpackUtm(raw: string | undefined): Utm | null {
  if (!raw) return null;
  const [s, c, a, d] = raw.split("|");
  const source = cleanUtm(s);
  return source ? { source, campaign: cleanUtm(c), adset: cleanUtm(a), ad: cleanUtm(d) } : null;
}

/** Ключ витрат: «кампанія / адсет / оголошення», кожна частина очищена окремо. */
export function cleanSpendKey(value: string): string | null {
  const parts = value
    .split("/")
    .map((p) => cleanUtm(p))
    .filter((p): p is string => Boolean(p))
    .slice(0, 3);
  return parts.length ? parts.join(" / ") : null;
}
