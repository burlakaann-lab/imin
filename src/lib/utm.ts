export const UTM_COOKIE = "imin-utm";

/** Залишає в мітці лише безпечні символи й обрізає до 50. Порожнє значення дає null. */
export function cleanUtm(value: string | null | undefined): string | null {
  const v = (value ?? "")
    .toLowerCase()
    .replace(/[^a-z0-9._-]/g, "")
    .slice(0, 50);
  return v || null;
}

export const packUtm = (source: string, campaign: string | null) => `${source}|${campaign ?? ""}`;

export function unpackUtm(
  raw: string | undefined,
): { source: string; campaign: string | null } | null {
  if (!raw) return null;
  const [s, c] = raw.split("|");
  const source = cleanUtm(s);
  return source ? { source, campaign: cleanUtm(c) } : null;
}
