/** Ціни й ліміти в одному місці. Копія лежить у таблиці app_config, щоб міняти без коду. */
export const PLANS = {
  free: {
    eventJoinsPerMonth: 3,
    activeOutgoingRequests: 1,
    matchesPerDay: 20,
    advancedFilters: false,
  },
  premium: {
    pricePerMonthPln: 29,
    eventJoinsPerMonth: Infinity,
    activeOutgoingRequests: 5,
    matchesPerDay: 100,
    advancedFilters: true,
  },
} as const;

export const DEPOSIT_PLN = 20;
export const PAID_EVENT_COMMISSION = 0.15;
export const REQUEST_EXPIRY_HOURS = 24;
export const HOST_CHECKIN_GRACE_HOURS = 48;
export const FOUNDERS = { limit: 200, premiumMonths: 3 } as const;

export const DEPOSIT_HOLD_DAYS_BEFORE = 6;
export const FREE_CANCEL_HOURS = 24;
export const PAID_REFUND_HOURS = 48;
export const WARSAW_TZ = "Europe/Warsaw";
