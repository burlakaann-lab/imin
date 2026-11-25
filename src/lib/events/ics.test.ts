import { describe, expect, it } from "vitest";
import { eventIcs } from "./ics";
import type { EventItem } from "./types";

const event = {
  id: "abc",
  title: "Padel, Mokotów; wieczór",
  startsAt: "2026-12-01T17:00:00Z",
  durationMin: 90,
  venueName: "Klub",
  venueAddress: "ul. Testowa 1",
} as EventItem;

describe("eventIcs", () => {
  it("містить час початку й кінця в UTC та екранує текст", () => {
    const ics = eventIcs(event, "https://imin.test/events/abc", true);
    expect(ics).toContain("DTSTART:20261201T170000Z");
    expect(ics).toContain("DTEND:20261201T183000Z");
    expect(ics).toContain("SUMMARY:Padel\\, Mokotów\; wieczór");
    expect(ics).toContain("LOCATION:Klub\\, ul. Testowa 1");
    expect(ics).toContain("TRIGGER:-PT2H");
  });
  it("не показує адресу, якщо її приховано", () => {
    expect(eventIcs(event, "https://imin.test/events/abc", false)).not.toContain("LOCATION");
  });
});
