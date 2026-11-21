import type { Community } from "./types";

/** Чотири стартові спільноти. Ті самі id вставляє SQL-міграція. */
export const SEED_COMMUNITIES: Community[] = [
  {
    id: "00000000-0000-4000-8000-00000000c001",
    name: "Newcomers in Warsaw",
    description:
      "For people who just moved to Warsaw. Ask questions, share tips and find company for your first weeks.",
    activity: "coffee",
    language: "en",
    createdBy: null,
    isSeed: true,
    createdAt: "2026-11-21T00:00:00.000Z",
  },
  {
    id: "00000000-0000-4000-8000-00000000c002",
    name: "Padel Warsaw",
    description: "Find partners for padel games at every level, from first rackets to tournaments.",
    activity: "padel",
    language: "en",
    createdBy: null,
    isSeed: true,
    createdAt: "2026-11-21T00:00:00.000Z",
  },
  {
    id: "00000000-0000-4000-8000-00000000c003",
    name: "Chess club",
    description: "Casual chess evenings in cafés around the city. Bring a board or just yourself.",
    activity: "chess",
    language: "en",
    createdBy: null,
    isSeed: true,
    createdAt: "2026-11-21T00:00:00.000Z",
  },
  {
    id: "00000000-0000-4000-8000-00000000c004",
    name: "English speaking club",
    description: "Practise English with locals and expats over coffee. All levels welcome.",
    activity: "speakingclubs",
    language: "en",
    createdBy: null,
    isSeed: true,
    createdAt: "2026-11-21T00:00:00.000Z",
  },
];
