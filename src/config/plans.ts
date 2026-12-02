/** Ціни й ліміти в одному місці. Копія лежить у таблиці app_config, щоб міняти без коду. */
export const PLANS = {
  free: {
    /** Безкоштовних записів на профіль за весь час, а не на місяць. */
    freeEventJoins: 1,
    activeOutgoingRequests: 1,
    matchesPerDay: 20,
    advancedFilters: false,
  },
  premium: {
    pricePerMonthPln: 29,
    freeEventJoins: Infinity,
    activeOutgoingRequests: 5,
    matchesPerDay: 100,
    advancedFilters: true,
  },
} as const;

/** Тарифи Premium: чим довший період, тим дешевше за місяць. Ціни в злотих за весь період. */
export const PREMIUM_PERIODS = {
  month: { months: 1, pricePln: 29 },
  quarter: { months: 3, pricePln: 69 },
  year: { months: 12, pricePln: 199 },
} as const;
export type PremiumPeriod = keyof typeof PREMIUM_PERIODS;
export const PREMIUM_PERIOD_KEYS = Object.keys(PREMIUM_PERIODS) as PremiumPeriod[];

/** Знижка періоду відносно місячної ціни, у відсотках. */
export const periodSavingPercent = (period: PremiumPeriod) => {
  const { months, pricePln } = PREMIUM_PERIODS[period];
  return Math.round((1 - pricePln / (PREMIUM_PERIODS.month.pricePln * months)) * 100);
};

export const DEPOSIT_PLN = 20;
/** Застава 20 зл за безкоштовні події. У MVP вимкнена, вмикається DEPOSIT_ENABLED=true. */
export const depositEnabled = () => process.env.DEPOSIT_ENABLED === "true";
export const PAID_EVENT_COMMISSION = 0.15;
export const REQUEST_EXPIRY_HOURS = 24;
export const HOST_CHECKIN_GRACE_HOURS = 48;
export const FOUNDERS = { limit: 200, premiumMonths: 3 } as const;

export const DEPOSIT_HOLD_DAYS_BEFORE = 6;
export const FREE_CANCEL_HOURS = 24;
export const PAID_REFUND_HOURS = 48;
export const WARSAW_TZ = "Europe/Warsaw";
