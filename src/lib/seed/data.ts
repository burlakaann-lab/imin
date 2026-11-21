// Демо-дані для показу. Файл без залежностей від застосунку, щоб його міг запускати й скрипт Node, і тести.
// Усі люди вигадані. Адреси й місця теж умовні.

export const DEMO_DOMAIN = "imin.demo";
export const DEMO_USERS = 30;
export const DEMO_EVENTS = 15;

const NAMES = [
  ["Ola", "woman"],
  ["Marek", "man"],
  ["Kasia", "woman"],
  ["Tomek", "man"],
  ["Natalia", "woman"],
  ["Piotr", "man"],
  ["Sofia", "woman"],
  ["Daniel", "man"],
  ["Iryna", "woman"],
  ["Maksym", "man"],
  ["Zuzia", "woman"],
  ["Bartek", "man"],
  ["Emma", "woman"],
  ["Lukas", "man"],
  ["Maria", "woman"],
  ["Jakub", "man"],
  ["Anya", "woman"],
  ["Oleh", "man"],
  ["Hania", "woman"],
  ["Kuba", "man"],
  ["Laura", "woman"],
  ["Adam", "man"],
  ["Dasha", "woman"],
  ["Michał", "man"],
  ["Julia", "woman"],
  ["Sam", "other"],
  ["Ewa", "woman"],
  ["Paweł", "man"],
  ["Alina", "woman"],
  ["Mateusz", "man"],
] as const;

const DISTRICTS = [
  "srodmiescie",
  "mokotow",
  "wola",
  "ochota",
  "zoliborz",
  "praga-polnoc",
  "ursynow",
  "bielany",
  "bemowo",
  "praga-poludnie",
] as const;
const ACTIVITIES = [
  "padel",
  "tennis",
  "running",
  "chess",
  "boardgames",
  "coffee",
  "dinners",
  "hiking",
  "yoga",
  "climbing",
  "cinema",
  "bookclub",
  "languageexchange",
  "photography",
  "cycling",
] as const;
const TOPICS = [
  "tech",
  "books",
  "films",
  "travel",
  "music",
  "food",
  "pets",
  "art",
  "fitness",
  "startups",
] as const;
const LEVELS = ["beginner", "intermediate", "strong"] as const;
const LOOKING = ["regular_friends", "company_today", "one_on_one", "shared_interests"] as const;
const MATTERS = [
  "humor",
  "deep_conversations",
  "new_places",
  "calm",
  "ambition",
  "sporting_results",
] as const;
const ABOUT = [
  "Moved here last year and still discovering the city.",
  "Happy with a long walk and a good coffee.",
  "Always up for a game, any game.",
  "Looking for people to try new places with.",
  "Introvert who warms up fast with the right people.",
  "Weekend hiker, weekday desk person.",
];

/** Проста детермінована «випадковість»: однакові дані при кожному запуску. */
const pick = <T>(list: readonly T[], i: number, step = 1): T => list[(i * step) % list.length];

export type DemoPerson = {
  email: string;
  profile: Record<string, unknown>;
  color: [number, number, number];
};

export function buildPeople(today: Date = new Date()): DemoPerson[] {
  return Array.from({ length: DEMO_USERS }, (_, i) => {
    const [firstName, gender] = NAMES[i];
    const year = today.getFullYear() - (22 + ((i * 7) % 24));
    const month = String(1 + ((i * 5) % 12)).padStart(2, "0");
    const day = String(1 + ((i * 11) % 27)).padStart(2, "0");
    const activities = [0, 3, 7].slice(0, 2 + (i % 2)).map((offset, n) => ({
      key: pick(ACTIVITIES, i + offset, 1),
      level: pick(LEVELS, i + n),
    }));
    const languages: { code: string; level: string }[] = [
      { code: "en", level: i % 4 === 0 ? "native" : "fluent" },
    ];
    if (i % 2 === 0) languages.push({ code: "pl", level: i % 3 === 0 ? "native" : "intermediate" });
    if (i % 5 === 0) languages.push({ code: "uk", level: "native" });
    return {
      email: `demo${i + 1}@${DEMO_DOMAIN}`,
      color: [60 + ((i * 37) % 160), 90 + ((i * 53) % 130), 80 + ((i * 29) % 150)],
      profile: {
        locale: i % 5 === 0 ? "uk" : i % 2 === 0 ? "pl" : "en",
        firstName,
        birthDate: `${year}-${month}-${day}`,
        gender,
        district: pick(DISTRICTS, i, 3),
        languages,
        timeInCity: pick(["lt3m", "m3to12", "y1to3", "longterm"] as const, i),
        reason: pick(["work", "study", "family", "other"] as const, i),
        lookingFor: [pick(LOOKING, i), pick(LOOKING, i + 2)].filter(
          (v, n, a) => a.indexOf(v) === n,
        ),
        activities,
        topics: [pick(TOPICS, i), pick(TOPICS, i + 3), pick(TOPICS, i + 6)].filter(
          (v, n, a) => a.indexOf(v) === n,
        ),
        availability: [
          { day: "weekday", slot: "evening" },
          ...(i % 2 === 0
            ? [{ day: "weekend", slot: "morning" }]
            : [{ day: "weekend", slot: "afternoon" }]),
        ],
        frequency: pick(["monthly", "weekly", "twice_plus"] as const, i),
        groupSizes: [pick(["one_on_one", "g3_5", "g6_10"] as const, i)],
        format: "offline",
        styleCalm: 20 + ((i * 13) % 70),
        styleSocial: 25 + ((i * 17) % 65),
        stylePlan: 15 + ((i * 19) % 75),
        alcohol: pick(["drink", "sometimes", "none"] as const, i),
        alcoholComfortable: true,
        matters: [pick(MATTERS, i), pick(MATTERS, i + 2)].filter((v, n, a) => a.indexOf(v) === n),
        womenOnlyGroups: gender === "woman" && i % 6 === 0,
        comfortConfirmed: true,
        about: pick(ABOUT, i),
        idealEvening: null,
      },
    };
  });
}

const EVENT_TITLES: [string, (typeof ACTIVITIES)[number], number][] = [
  ["Padel for beginners", "padel", 0],
  ["Sunday long run along the Vistula", "running", 0],
  ["Chess and coffee", "chess", 0],
  ["Board game night", "boardgames", 0],
  ["Language exchange: English and Polish", "languageexchange", 0],
  ["Weekend hike near Warsaw", "hiking", 3000],
  ["Morning yoga in the park", "yoga", 0],
  ["Bouldering intro session", "climbing", 5500],
  ["Newcomers coffee", "coffee", 0],
  ["Photo walk in Praga", "photography", 0],
  ["Book club: first meeting", "bookclub", 0],
  ["Casual tennis doubles", "tennis", 0],
  ["Dinner with new people", "dinners", 4500],
  ["Cinema night and chat", "cinema", 0],
  ["Evening bike ride", "cycling", 0],
];

export type DemoEvent = {
  title: string;
  activity: string;
  hostIndex: number;
  daysAhead: number;
  district: string;
  capacity: number;
  priceGrosze: number;
  language: string;
  guestIndexes: number[];
  checkinCode: string;
  venueName: string;
  venueAddress: string;
  communityIndex: number | null;
};

export function buildEvents(): DemoEvent[] {
  return EVENT_TITLES.map(([title, activity, priceGrosze], i) => {
    const hostIndex = (i * 2) % DEMO_USERS;
    const capacity = 4 + ((i * 3) % 9);
    const guests = Array.from(
      { length: Math.min(capacity - 1, 2 + (i % 4)) },
      (_, n) => (hostIndex + 3 + n * 4 + i) % DEMO_USERS,
    ).filter((g, n, all) => g !== hostIndex && all.indexOf(g) === n);
    return {
      title,
      activity,
      hostIndex,
      daysAhead: 1 + i * 1.4,
      district: pick(DISTRICTS, i, 7),
      capacity,
      priceGrosze,
      language: i % 3 === 0 ? "pl" : "en",
      guestIndexes: guests,
      checkinCode: String(100000 + ((i * 7919) % 900000)),
      venueName: `Demo venue ${i + 1}`,
      venueAddress: `ul. Przykładowa ${i + 1}, Warszawa`,
      communityIndex: i % 5 === 1 ? 1 : null,
    };
  });
}

/** Кому в яку спільноту вступити: стартові спільноти (за порядком у seeds.ts), у кожній 8–12 демо-людей. */
export function buildMemberships(): { communityIndex: number; personIndex: number }[] {
  const out: { communityIndex: number; personIndex: number }[] = [];
  for (let c = 0; c < 4; c++)
    for (let p = c; p < DEMO_USERS; p += 3 + c) out.push({ communityIndex: c, personIndex: p });
  return out;
}

export const COMMUNITY_CHAT = [
  "Hi everyone, glad to be here!",
  "Anyone up for something this weekend?",
  "I can bring a spare set if someone needs one.",
];

/** Одноколірне PNG-зображення 64×64 для аватара. Без залежностей: ручна збірка PNG. */
export async function solidPng(color: [number, number, number]): Promise<Uint8Array> {
  const { deflateSync } = await import("node:zlib");
  const size = 64;
  const row = Buffer.concat([
    Buffer.from([0]),
    Buffer.from(Array.from({ length: size }, () => color).flat()),
  ]);
  const raw = Buffer.concat(Array.from({ length: size }, () => row));
  const crcTable = Array.from({ length: 256 }, (_, n) => {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    return c >>> 0;
  });
  const crc = (buf: Buffer) => {
    let c = 0xffffffff;
    for (const b of buf) c = crcTable[(c ^ b) & 0xff] ^ (c >>> 8);
    return (c ^ 0xffffffff) >>> 0;
  };
  const chunk = (type: string, data: Buffer) => {
    const len = Buffer.alloc(4);
    len.writeUInt32BE(data.length);
    const body = Buffer.concat([Buffer.from(type), data]);
    const sum = Buffer.alloc(4);
    sum.writeUInt32BE(crc(body));
    return Buffer.concat([len, body, sum]);
  };
  const head = Buffer.alloc(13);
  head.writeUInt32BE(size, 0);
  head.writeUInt32BE(size, 4);
  head[8] = 8;
  head[9] = 2; // RGB
  return new Uint8Array(
    Buffer.concat([
      Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
      chunk("IHDR", head),
      chunk("IDAT", deflateSync(raw)),
      chunk("IEND", Buffer.alloc(0)),
    ]),
  );
}
