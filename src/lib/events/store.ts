import { mockAuthEnabled, supabaseConfigured } from "@/lib/auth/mode";
import type { CardOnFile } from "@/lib/payments/provider";
import type { Attendee, EventItem, HostReview, LedgerEntry } from "./types";

export type EventImage = { bytes: Uint8Array; contentType: string };

export type Venue = { name: string; address: string };

/** Прості операції з даними. Уся логіка живе в service.ts, тож її можна тестувати на сховищі в памʼяті. */
export interface EventsStore {
  listEvents(): Promise<EventItem[]>;
  getEvent(id: string): Promise<EventItem | null>;
  insertEvent(event: EventItem): Promise<void>;
  updateEvent(id: string, patch: Partial<EventItem>): Promise<void>;
  listAttendees(eventId: string): Promise<Attendee[]>;
  /** Події однієї спільноти: один запит замість вибірки всіх подій. */
  listEventsByCommunity(communityId: string): Promise<EventItem[]>;
  /** Учасники кількох подій одним запитом. */
  listAttendeesForEvents(eventIds: string[]): Promise<Attendee[]>;
  listUserAttendees(userId: string): Promise<Attendee[]>;
  listPendingAttendees(): Promise<Attendee[]>; // joined, із заставою card_saved або held (для планувальника)
  getAttendee(id: string): Promise<Attendee | null>;
  insertAttendee(a: Attendee): Promise<"ok" | "full" | "duplicate">;
  updateAttendee(id: string, patch: Partial<Attendee>): Promise<void>;
  addLedger(entry: LedgerEntry): Promise<void>;
  ledgerForHost(hostId: string): Promise<LedgerEntry[]>;
  /** Усі платіжні записи, зокрема тих, чиї організатори вже видалили акаунт. */
  ledgerAll(): Promise<LedgerEntry[]>;
  getCard(userId: string): Promise<CardOnFile | null>;
  saveCard(userId: string, card: CardOnFile): Promise<void>;
  removeCard(userId: string): Promise<void>;
  addReview(review: HostReview): Promise<"ok" | "duplicate">;
  reviewsForHost(hostId: string): Promise<HostReview[]>;
  reviewsForEvent(eventId: string): Promise<HostReview[]>;
  saveImage(eventId: string, image: EventImage): Promise<void>;
  readImage(eventId: string): Promise<EventImage | null>;
  /** Імена людей за id для списку учасників. */
  firstNames(ids: string[]): Promise<Record<string, string>>;
}

export async function getEventsStore(): Promise<EventsStore> {
  if (supabaseConfigured) return (await import("./supabase-store")).supabaseEventsStore();
  if (mockAuthEnabled) return (await import("./mock-store")).mockEventsStore();
  throw new Error("Події недоступні: немає ключів Supabase");
}
