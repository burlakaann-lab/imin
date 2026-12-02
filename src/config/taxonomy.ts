/** Усі варіанти вибору в анкеті. Підписи беруться з messages/*.json за ключами, тут лише ключі. */

export const ACTIVITY_GROUPS = {
  sports: [
    "padel",
    "tennis",
    "running",
    "volleyball",
    "basketball",
    "climbing",
    "gym",
    "cycling",
    "yoga",
    "football",
    "swimming",
    "badminton",
    "tabletennis",
    "boxing",
    "martialarts",
    "dance",
    "pilates",
    "crossfit",
    "skiing",
    "skating",
    "golf",
    "bowling",
    "frisbee",
  ],
  games: [
    "chess",
    "boardgames",
    "billiards",
    "videogames",
    "quizzes",
    "poker",
    "darts",
    "escaperooms",
    "karaoke",
    "rpg",
    "puzzles",
  ],
  social: [
    "coffee",
    "dinners",
    "drinks",
    "speakingclubs",
    "languageexchange",
    "brunch",
    "wine",
    "craftbeer",
    "streetfood",
    "picnic",
    "cookingtogether",
  ],
  culture: [
    "cinema",
    "theatre",
    "museums",
    "concerts",
    "bookclub",
    "standup",
    "galleries",
    "festivals",
    "opera",
  ],
  creative: [
    "crafts",
    "photography",
    "workshops",
    "painting",
    "makingmusic",
    "writing",
    "pottery",
    "knitting",
    "cooking",
  ],
  outdoors: ["hiking", "trips", "walks", "camping", "kayaking", "fishing", "gardening", "sup"],
  community: ["volunteering", "networking", "parents", "dogwalks", "expats"],
} as const;

export type ActivityGroup = keyof typeof ACTIVITY_GROUPS;
export type Activity = (typeof ACTIVITY_GROUPS)[ActivityGroup][number];
export const ACTIVITIES = Object.values(ACTIVITY_GROUPS).flat() as Activity[];
/** Для цих занять питаємо рівень. */
export const SPORT_ACTIVITIES: readonly Activity[] = ACTIVITY_GROUPS.sports;

export const SKILL_LEVELS = ["beginner", "intermediate", "strong"] as const;
export type SkillLevel = (typeof SKILL_LEVELS)[number];

export const TOPICS = [
  "tech",
  "startups",
  "books",
  "films",
  "travel",
  "music",
  "psychology",
  "food",
  "pets",
  "gaming",
  "finance",
  "art",
  "fitness",
  "careers",
  "ai",
  "science",
  "history",
  "philosophy",
  "sustainability",
  "fashion",
  "design",
  "wellness",
  "languages",
  "parenting",
  "series",
  "podcasts",
  "cooking",
  "architecture",
  "nightlife",
] as const;
export type Topic = (typeof TOPICS)[number];
export const MAX_TOPICS = 8;

export const MAX_DISTRICTS = 3;

export const DISTRICTS = [
  "srodmiescie",
  "mokotow",
  "wola",
  "ochota",
  "zoliborz",
  "praga-polnoc",
  "praga-poludnie",
  "ursynow",
  "bielany",
  "bemowo",
  "targowek",
  "wilanow",
  "wlochy",
  "ursus",
  "rembertow",
  "wawer",
  "wesola",
  "bialoleka",
] as const;
export type District = (typeof DISTRICTS)[number];

export const GENDERS = ["woman", "man", "other", "prefer_not"] as const;
export type Gender = (typeof GENDERS)[number];

export const LANGUAGE_LEVELS = ["native", "fluent", "intermediate", "learning"] as const;
export type LanguageLevel = (typeof LANGUAGE_LEVELS)[number];

/** Мови, які вміє пошук. Назви беруться з Intl.DisplayNames для мови інтерфейсу. */
export const LANGUAGE_CODES = [
  "en",
  "pl",
  "uk",
  "ru",
  "be",
  "de",
  "fr",
  "es",
  "it",
  "pt",
  "nl",
  "sv",
  "no",
  "da",
  "fi",
  "is",
  "cs",
  "sk",
  "sl",
  "hr",
  "sr",
  "bs",
  "mk",
  "bg",
  "ro",
  "hu",
  "el",
  "tr",
  "et",
  "lv",
  "lt",
  "sq",
  "mt",
  "ga",
  "cy",
  "ca",
  "eu",
  "gl",
  "lb",
  "ka",
  "hy",
  "az",
  "kk",
  "uz",
  "ky",
  "tg",
  "mn",
  "ar",
  "he",
  "fa",
  "ps",
  "ku",
  "ur",
  "hi",
  "bn",
  "pa",
  "gu",
  "mr",
  "ta",
  "te",
  "kn",
  "ml",
  "ne",
  "si",
  "zh",
  "ja",
  "ko",
  "vi",
  "th",
  "lo",
  "km",
  "my",
  "id",
  "ms",
  "fil",
  "sw",
  "am",
  "ha",
  "yo",
  "ig",
  "zu",
  "xh",
  "af",
  "so",
  "mg",
  "yi",
  "eo",
  "la",
] as const;

export const TIME_IN_CITY = ["lt3m", "m3to12", "y1to3", "longterm", "local"] as const;
export type TimeInCity = (typeof TIME_IN_CITY)[number];
export const REASONS = ["work", "study", "family", "other"] as const;
export type Reason = (typeof REASONS)[number];

export const LOOKING_FOR = [
  "regular_friends",
  "company_today",
  "one_on_one",
  "shared_interests",
] as const;
export type LookingFor = (typeof LOOKING_FOR)[number];

export const DAYS = ["weekday", "weekend"] as const;
export const SLOTS = ["morning", "afternoon", "evening"] as const;
export type Day = (typeof DAYS)[number];
export type Slot = (typeof SLOTS)[number];

export const FREQUENCIES = ["monthly", "weekly", "twice_plus"] as const;
export type Frequency = (typeof FREQUENCIES)[number];

export const GROUP_SIZES = ["one_on_one", "g3_5", "g6_10", "g10_plus"] as const;
export type GroupSize = (typeof GROUP_SIZES)[number];
export const FORMATS = ["offline", "online", "both"] as const;
export type Format = (typeof FORMATS)[number];

export const ALCOHOL = ["drink", "sometimes", "none"] as const;
export type Alcohol = (typeof ALCOHOL)[number];

export const MATTERS = [
  "humor",
  "deep_conversations",
  "sporting_results",
  "new_places",
  "calm",
  "ambition",
] as const;
export type Matter = (typeof MATTERS)[number];
export const MAX_MATTERS = 3;

export const MAX_PHOTOS = 3;
export const MIN_AGE = 18;
export const ABOUT_MAX = 300;

/** Що показуємо одразу. Решту людина знаходить пошуком. */
export const POPULAR_ACTIVITIES: readonly Activity[] = [
  "padel",
  "running",
  "yoga",
  "gym",
  "football",
  "hiking",
  "boardgames",
  "chess",
  "coffee",
  "dinners",
  "languageexchange",
  "cinema",
  "concerts",
  "photography",
  "walks",
  "networking",
];
export const POPULAR_TOPICS: readonly Topic[] = [
  "travel",
  "music",
  "books",
  "films",
  "tech",
  "food",
  "fitness",
  "startups",
  "art",
  "psychology",
  "pets",
  "careers",
];

/** Звідки людина дізналась про Imin. Питаємо один раз у першому кроці анкети. */
export const REFERRAL_SOURCES = [
  "instagram",
  "tiktok",
  "facebook",
  "telegram",
  "google",
  "friend",
  "event",
  "other",
] as const;
export type ReferralSource = (typeof REFERRAL_SOURCES)[number];
export const REFERRAL_OTHER_MAX = 100;
