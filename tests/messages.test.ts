import { describe, expect, it } from "vitest";
import en from "../messages/en.json";
import pl from "../messages/pl.json";
import uk from "../messages/uk.json";

function keys(obj: Record<string, unknown>, prefix = ""): string[] {
  return Object.entries(obj).flatMap(([key, value]) =>
    typeof value === "object" && value !== null
      ? keys(value as Record<string, unknown>, `${prefix}${key}.`)
      : [`${prefix}${key}`],
  );
}

describe("переклади", () => {
  const base = keys(en).sort();
  it("pl має ті самі ключі, що en", () => expect(keys(pl).sort()).toEqual(base));
  it("uk має ті самі ключі, що en", () => expect(keys(uk).sort()).toEqual(base));
  it("жоден переклад не порожній", () => {
    for (const messages of [en, pl, uk]) {
      for (const key of keys(messages)) {
        const value = key
          .split(".")
          .reduce<unknown>((o, k) => (o as Record<string, unknown>)[k], messages);
        expect(String(value).trim().length).toBeGreaterThan(0);
      }
    }
  });
});
