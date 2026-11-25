import type { CardOnFile } from "@/lib/payments/provider";
import type { EventImage, EventsStore } from "./store";
import type { Attendee, EventItem, HostReview, LedgerEntry } from "./types";

export type EventsData = {
  events: EventItem[];
  attendees: Attendee[];
  ledger: LedgerEntry[];
  cards: Record<string, CardOnFile>;
  reviews: HostReview[];
  names: Record<string, string>;
};

export const emptyEventsData = (): EventsData => ({
  events: [],
  attendees: [],
  ledger: [],
  cards: {},
  reviews: [],
  names: {},
});

const OPEN = ["joined", "attended", "no_show"];

/** Сховище поверх об'єкта в памʼяті. Мок-режим зберігає його у файл через onChange, тести просто читають data. */
export function memoryEventsStore(
  data: EventsData,
  onChange: () => Promise<void> | void = () => {},
): EventsStore {
  const images = new Map<string, EventImage>();
  const done = async <T>(value: T) => {
    await onChange();
    return value;
  };
  return {
    async listEvents() {
      return data.events;
    },
    async getEvent(id) {
      return data.events.find((e) => e.id === id) ?? null;
    },
    async insertEvent(event) {
      data.events.push(event);
      await done(null);
    },
    async updateEvent(id, patch) {
      const e = data.events.find((x) => x.id === id);
      if (e) Object.assign(e, patch);
      await done(null);
    },
    async listEventsByCommunity(communityId) {
      return data.events.filter((e) => e.communityId === communityId);
    },
    async listAttendeesForEvents(eventIds) {
      return data.attendees.filter((a) => eventIds.includes(a.eventId));
    },
    async listAttendees(eventId) {
      return data.attendees.filter((a) => a.eventId === eventId);
    },
    async listUserAttendees(userId) {
      return data.attendees.filter((a) => a.userId === userId);
    },
    async listPendingAttendees() {
      return data.attendees.filter(
        (a) =>
          a.status === "joined" && (a.depositState === "card_saved" || a.depositState === "held"),
      );
    },
    async getAttendee(id) {
      return data.attendees.find((a) => a.id === id) ?? null;
    },
    async insertAttendee(a) {
      const event = data.events.find((e) => e.id === a.eventId);
      const open = data.attendees.filter(
        (x) => x.eventId === a.eventId && x.status !== "cancelled",
      );
      if (open.some((x) => x.userId === a.userId && OPEN.includes(x.status))) return "duplicate";
      if (event && open.length >= event.capacity) return "full";
      data.attendees.push(a);
      return done("ok" as const);
    },
    async updateAttendee(id, patch) {
      const a = data.attendees.find((x) => x.id === id);
      if (a) Object.assign(a, patch);
      await done(null);
    },
    async addLedger(entry) {
      data.ledger.push(entry);
      await done(null);
    },
    async ledgerAll() {
      return data.ledger;
    },
    async ledgerForHost(hostId) {
      const mine = new Set(data.events.filter((e) => e.hostId === hostId).map((e) => e.id));
      return data.ledger.filter((l) => mine.has(l.eventId));
    },
    async addReview(review) {
      if (data.reviews.some((r) => r.eventId === review.eventId && r.authorId === review.authorId))
        return "duplicate";
      data.reviews.push(review);
      return done("ok" as const);
    },
    async reviewsForHost(hostId) {
      return data.reviews.filter((r) => r.hostId === hostId);
    },
    async reviewsForEvent(eventId) {
      return data.reviews.filter((r) => r.eventId === eventId);
    },
    async getCard(userId) {
      return data.cards[userId] ?? null;
    },
    async saveCard(userId, card) {
      data.cards[userId] = card;
      await done(null);
    },
    async removeCard(userId) {
      delete data.cards[userId];
      await done(null);
    },
    async saveImage(eventId, image) {
      images.set(eventId, image);
      const e = data.events.find((x) => x.id === eventId);
      if (e) e.imageType = image.contentType;
      await done(null);
    },
    async readImage(eventId) {
      return images.get(eventId) ?? null;
    },
    async firstNames(ids) {
      return Object.fromEntries(ids.map((id) => [id, data.names[id] ?? "?"]));
    },
  };
}
