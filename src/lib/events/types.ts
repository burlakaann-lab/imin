import type { Activity, District } from "@/config/taxonomy";

export type EventStatus = "published" | "cancelled";

export type EventItem = {
  id: string;
  hostId: string;
  title: string;
  activity: Activity;
  description: string;
  district: District;
  venueName: string;
  venueAddress: string;
  startsAt: string; // ISO
  durationMin: number;
  capacity: number;
  language: string;
  priceGrosze: number; // 0 = безкоштовна зустріч із заставою
  status: EventStatus;
  communityId?: string | null;
  checkinCode: string; // 6 цифр, показує організатор
  imageType?: string | null; // тип обкладинки, якщо вона є
  createdAt: string;
};

export type AttendeeStatus = "joined" | "cancelled" | "attended" | "no_show";

/** Стани застави: див. ARCHITECTURE.md. */
export type DepositState = "none" | "card_saved" | "held" | "released" | "captured" | "failed";

export type Attendee = {
  id: string;
  eventId: string;
  userId: string;
  status: AttendeeStatus;
  depositState: DepositState;
  depositRef: string | null; // id утримання в платіжному провайдері
  ticketRef: string | null; // id платежу за квиток
  joinedAt: string;
  decidedAt: string | null; // коли організатор позначив присутність
};

export type HostReview = {
  id: string;
  eventId: string;
  hostId: string;
  authorId: string;
  rating: number; // 1–5
  comment: string | null;
  createdAt: string; // ISO
};

export type LedgerKind = "ticket_sale" | "ticket_refund" | "deposit_captured";

export type LedgerEntry = {
  id: string;
  eventId: string;
  attendeeId: string;
  kind: LedgerKind;
  grossGrosze: number; // зі знаком: повернення від'ємне
  commissionGrosze: number;
  hostNetGrosze: number;
  createdAt: string;
};
