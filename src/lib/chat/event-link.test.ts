import { describe, expect, it } from "vitest";
import { splitEventLink, withEventLink } from "./event-link";

const ID = "0f8fad5b-d9cb-469f-a165-70867728950e";

describe("подія в повідомленні", () => {
  it("відділяє посилання від тексту", () => {
    const body = withEventLink("Чекаємо вас!", ID);
    expect(body).toBe(`Чекаємо вас!\n/events/${ID}`);
    expect(splitEventLink(body)).toEqual({ text: "Чекаємо вас!", eventId: ID });
  });
  it("розпізнає повну адресу й посилання без тексту", () => {
    expect(splitEventLink(`https://imin-lilac.vercel.app/events/${ID}`)).toEqual({
      text: "",
      eventId: ID,
    });
  });
  it("посилання посеред тексту не чіпає", () => {
    const body = `дивись /events/${ID} цікаво`;
    expect(splitEventLink(body)).toEqual({ text: body, eventId: null });
  });
});
