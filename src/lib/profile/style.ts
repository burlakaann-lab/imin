/**
 * Три відповіді на питання про стиль зберігаються як точки шкали 0–100, як раніше повзунки:
 * так збіги рахуються однаково, а старі анкети не треба переносити.
 */
export const STYLE_VALUES = [15, 50, 85] as const;

/** Яка з трьох відповідей найближча до збереженого значення. */
export function styleChoiceOf(value: number | null): 0 | 1 | 2 | null {
  if (value === null) return null;
  if (value < 33) return 0;
  return value < 67 ? 1 : 2;
}
