/** Публічний id пікселя Meta. Можна замінити змінною середовища без зміни коду. */
export const META_PIXEL_ID = process.env.NEXT_PUBLIC_META_PIXEL_ID || "1626679045399706";

/**
 * Чи вантажити піксель лише після згоди «Прийняти всі». Для тестів і демо вимкнено: піксель працює в усіх.
 * Перед справжнім запуском реклами в ЄС постав NEXT_PUBLIC_PIXEL_REQUIRES_CONSENT=true.
 */
export const PIXEL_REQUIRES_CONSENT = process.env.NEXT_PUBLIC_PIXEL_REQUIRES_CONSENT === "true";
