export type Consent = "none" | "necessary" | "all";

const KEY = "imin-cookie-ok";
const listeners = new Set<() => void>();

export const subscribeConsent = (fn: () => void) => {
  listeners.add(fn);
  return () => void listeners.delete(fn);
};

/** Відповідь людини на банер. «1» лишилось від старого банера й означає лише необхідні. */
export function readConsent(): Consent {
  try {
    const v = localStorage.getItem(KEY);
    if (v === "all") return "all";
    return v === "1" || v === "necessary" ? "necessary" : "none";
  } catch {
    return "none";
  }
}

export function saveConsent(value: "necessary" | "all") {
  try {
    localStorage.setItem(KEY, value);
  } catch {
    // Без сховища банер просто повернеться при наступному відкритті.
  }
  listeners.forEach((fn) => fn());
}
