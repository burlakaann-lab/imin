import { hiddenDemoIds } from "@/lib/demo";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import type { CardOnFile } from "@/lib/payments/provider";
import type { EventImage, EventsStore } from "./store";
import type { Attendee, EventItem, HostReview, LedgerEntry } from "./types";

// Події, записи, застави й ledger читаються й змінюються через service role.
// Права перевіряє сервіс і дії перед викликом, а RLS у базі лишається другою лінією захисту
// для прямих запитів із браузера.

type Row = Record<string, unknown>;

function fail(context: string, error: { message: string } | null) {
  if (error) throw new Error(`${context}: ${error.message}`);
}

const toReview = (r: Row): HostReview => ({
  id: r.id as string,
  eventId: r.event_id as string,
  hostId: r.host_id as string,
  authorId: r.author_id as string,
  rating: r.rating as number,
  comment: (r.comment as string | null) ?? null,
  createdAt: new Date(r.created_at as string).toISOString(),
});
const toLedger = (r: Row): LedgerEntry => ({
  id: r.id as string,
  eventId: r.event_id as string,
  attendeeId: r.attendee_id as string,
  kind: r.kind as LedgerEntry["kind"],
  grossGrosze: r.gross_grosze as number,
  commissionGrosze: r.commission_grosze as number,
  hostNetGrosze: r.host_net_grosze as number,
  createdAt: new Date(r.created_at as string).toISOString(),
});

const toEvent = (r: Row, venue?: Row, code?: Row): EventItem => ({
  id: r.id as string,
  hostId: r.host_id as string,
  title: r.title as string,
  activity: r.activity as EventItem["activity"],
  description: r.description as string,
  district: r.district as EventItem["district"],
  venueName: (venue?.name as string) ?? "",
  venueAddress: (venue?.address as string) ?? "",
  startsAt: new Date(r.starts_at as string).toISOString(),
  durationMin: r.duration_min as number,
  capacity: r.capacity as number,
  language: r.language as string,
  priceGrosze: r.price_grosze as number,
  status: r.status as EventItem["status"],
  communityId: (r.community_id as string) ?? null,
  checkinCode: (code?.checkin_code as string) ?? "",
  imageType: (r.image_type as string) ?? null,
  createdAt: r.created_at as string,
});

const toAttendee = (r: Row): Attendee => ({
  id: r.id as string,
  eventId: r.event_id as string,
  userId: r.user_id as string,
  status: r.status as Attendee["status"],
  depositState: r.deposit_state as Attendee["depositState"],
  depositRef: (r.deposit_ref as string) ?? null,
  ticketRef: (r.ticket_ref as string) ?? null,
  joinedAt: new Date(r.joined_at as string).toISOString(),
  decidedAt: r.decided_at ? new Date(r.decided_at as string).toISOString() : null,
});

const EVENT_COLUMNS: Record<string, string> = {
  title: "title",
  description: "description",
  status: "status",
  capacity: "capacity",
};

export function supabaseEventsStore(): EventsStore {
  const db = () => createSupabaseAdminClient();
  return {
    async listEvents() {
      const admin = db();
      const { data, error } = await admin.from("events").select("*").order("starts_at");
      fail("events", error);
      const ids = (data ?? []).map((e) => e.id as string);
      const [venues, codes] = await Promise.all([
        admin.from("event_venues").select("*").in("event_id", ids),
        admin.from("event_secrets").select("*").in("event_id", ids),
      ]);
      const venueOf = new Map((venues.data ?? []).map((v) => [v.event_id as string, v as Row]));
      const codeOf = new Map((codes.data ?? []).map((c) => [c.event_id as string, c as Row]));
      const hidden = await hiddenDemoIds();
      return (data ?? [])
        .filter((e) => !hidden.has(e.host_id as string))
        .map((e) => toEvent(e, venueOf.get(e.id as string), codeOf.get(e.id as string)));
    },
    async getEvent(id) {
      const admin = db();
      const { data } = await admin.from("events").select("*").eq("id", id).maybeSingle();
      if (!data || (await hiddenDemoIds()).has(data.host_id as string)) return null;
      const [venue, code] = await Promise.all([
        admin.from("event_venues").select("*").eq("event_id", id).maybeSingle(),
        admin.from("event_secrets").select("*").eq("event_id", id).maybeSingle(),
      ]);
      return toEvent(data, venue.data ?? undefined, code.data ?? undefined);
    },
    async insertEvent(e) {
      const admin = db();
      const { data: city } = await admin
        .from("cities")
        .select("id")
        .eq("slug", "warsaw")
        .maybeSingle();
      const ins = await admin.from("events").insert({
        id: e.id,
        city_id: city?.id ?? null,
        host_id: e.hostId,
        community_id: e.communityId ?? null,
        title: e.title,
        activity: e.activity,
        description: e.description,
        district: e.district,
        starts_at: e.startsAt,
        duration_min: e.durationMin,
        capacity: e.capacity,
        language: e.language,
        price_grosze: e.priceGrosze,
        status: e.status,
      });
      fail("insert event", ins.error);
      const v = await admin
        .from("event_venues")
        .insert({ event_id: e.id, name: e.venueName, address: e.venueAddress });
      fail("insert venue", v.error);
      const c = await admin
        .from("event_secrets")
        .insert({ event_id: e.id, checkin_code: e.checkinCode });
      fail("insert code", c.error);
    },
    async updateEvent(id, patch) {
      const scalars: Row = {};
      for (const [k, v] of Object.entries(patch))
        if (EVENT_COLUMNS[k]) scalars[EVENT_COLUMNS[k]] = v;
      if (Object.keys(scalars).length) {
        const { error } = await db().from("events").update(scalars).eq("id", id);
        fail("update event", error);
      }
    },
    async saveImage(eventId, image) {
      const admin = db();
      const up = await admin.storage
        .from("event-images")
        .upload(eventId, image.bytes, { contentType: image.contentType, upsert: true });
      fail("upload event image", up.error);
      const { error } = await admin
        .from("events")
        .update({ image_type: image.contentType })
        .eq("id", eventId);
      fail("event image type", error);
    },
    async readImage(eventId): Promise<EventImage | null> {
      const admin = db();
      const { data } = await admin
        .from("events")
        .select("image_type")
        .eq("id", eventId)
        .maybeSingle();
      if (!data?.image_type) return null;
      const file = await admin.storage.from("event-images").download(eventId);
      if (file.error || !file.data) return null;
      return {
        bytes: new Uint8Array(await file.data.arrayBuffer()),
        contentType: data.image_type as string,
      };
    },
    async listEventsByCommunity(communityId) {
      const admin = db();
      const { data, error } = await admin
        .from("events")
        .select("*")
        .eq("community_id", communityId)
        .order("starts_at");
      fail("community events", error);
      const ids = (data ?? []).map((e) => e.id as string);
      if (!ids.length) return [];
      const [venues, codes] = await Promise.all([
        admin.from("event_venues").select("*").in("event_id", ids),
        admin.from("event_secrets").select("*").in("event_id", ids),
      ]);
      const venueOf = new Map((venues.data ?? []).map((v) => [v.event_id as string, v as Row]));
      const codeOf = new Map((codes.data ?? []).map((c) => [c.event_id as string, c as Row]));
      const hidden = await hiddenDemoIds();
      return (data ?? [])
        .filter((e) => !hidden.has(e.host_id as string))
        .map((e) => toEvent(e, venueOf.get(e.id as string), codeOf.get(e.id as string)));
    },
    async listAttendeesForEvents(eventIds) {
      if (!eventIds.length) return [];
      const { data, error } = await db()
        .from("event_attendees")
        .select("*")
        .in("event_id", eventIds);
      fail("attendees", error);
      return (data ?? []).map(toAttendee);
    },
    async listAttendees(eventId) {
      const { data, error } = await db()
        .from("event_attendees")
        .select("*")
        .eq("event_id", eventId);
      fail("attendees", error);
      return (data ?? []).map(toAttendee);
    },
    async listUserAttendees(userId) {
      const { data, error } = await db().from("event_attendees").select("*").eq("user_id", userId);
      fail("user attendees", error);
      return (data ?? []).map(toAttendee);
    },
    async listPendingAttendees() {
      const { data, error } = await db()
        .from("event_attendees")
        .select("*")
        .eq("status", "joined")
        .in("deposit_state", ["card_saved", "held"]);
      fail("pending attendees", error);
      return (data ?? []).map(toAttendee);
    },
    async getAttendee(id) {
      const { data } = await db().from("event_attendees").select("*").eq("id", id).maybeSingle();
      return data ? toAttendee(data) : null;
    },
    async insertAttendee(a) {
      const { error } = await db().from("event_attendees").insert({
        id: a.id,
        event_id: a.eventId,
        user_id: a.userId,
        status: a.status,
        deposit_state: a.depositState,
        deposit_ref: a.depositRef,
        ticket_ref: a.ticketRef,
        joined_at: a.joinedAt,
      });
      if (!error) return "ok";
      if (error.message.includes("full")) return "full";
      if (error.message.includes("duplicate") || error.message.includes("one_live"))
        return "duplicate";
      throw new Error(`insert attendee: ${error.message}`);
    },
    async updateAttendee(id, patch) {
      const row: Row = {};
      if (patch.status !== undefined) row.status = patch.status;
      if (patch.depositState !== undefined) row.deposit_state = patch.depositState;
      if (patch.depositRef !== undefined) row.deposit_ref = patch.depositRef;
      if (patch.ticketRef !== undefined) row.ticket_ref = patch.ticketRef;
      if (patch.decidedAt !== undefined) row.decided_at = patch.decidedAt;
      const { error } = await db().from("event_attendees").update(row).eq("id", id);
      fail("update attendee", error);
    },
    async addLedger(l: LedgerEntry) {
      // Запис несе власного організатора й назву події, щоб пережити видалення акаунта (облік).
      const { data: event } = await db()
        .from("events")
        .select("host_id, title")
        .eq("id", l.eventId)
        .maybeSingle();
      const { error } = await db()
        .from("ledger")
        .insert({
          id: l.id,
          host_id: event?.host_id ?? null,
          event_title: event?.title ?? null,
          event_id: l.eventId,
          attendee_id: l.attendeeId,
          kind: l.kind,
          gross_grosze: l.grossGrosze,
          commission_grosze: l.commissionGrosze,
          host_net_grosze: l.hostNetGrosze,
          created_at: l.createdAt,
        });
      fail("ledger", error);
    },
    async ledgerForHost(hostId) {
      const { data, error } = await db().from("ledger").select("*").eq("host_id", hostId);
      fail("ledger", error);
      return (data ?? []).map(toLedger);
    },
    async ledgerAll() {
      const { data, error } = await db().from("ledger").select("*");
      fail("ledger", error);
      return (data ?? []).map(toLedger);
    },
    async getCard(userId) {
      const { data } = await db()
        .from("payment_methods")
        .select("brand, last4, verified_at")
        .eq("user_id", userId)
        .maybeSingle();
      return data
        ? ({
            brand: data.brand,
            last4: data.last4,
            verifiedAt: data.verified_at ? new Date(data.verified_at).toISOString() : null,
          } as CardOnFile)
        : null;
    },
    async saveCard(userId, card) {
      const { error } = await db()
        .from("payment_methods")
        .upsert({
          user_id: userId,
          provider: "mock",
          brand: card.brand,
          last4: card.last4,
          // Без явного значення зберігаємо вже наявну перевірку.
          ...(card.verifiedAt !== undefined ? { verified_at: card.verifiedAt } : {}),
        });
      fail("save card", error);
    },
    async removeCard(userId) {
      const { error } = await db().from("payment_methods").delete().eq("user_id", userId);
      fail("remove card", error);
    },
    async addReview(review) {
      const { error } = await db().from("host_reviews").insert({
        id: review.id,
        event_id: review.eventId,
        host_id: review.hostId,
        author_id: review.authorId,
        rating: review.rating,
        comment: review.comment,
      });
      if (error?.code === "23505") return "duplicate";
      fail("add review", error);
      return "ok";
    },
    async reviewsForHost(hostId) {
      const { data, error } = await db()
        .from("host_reviews")
        .select("*")
        .eq("host_id", hostId)
        .order("created_at", { ascending: false });
      fail("host reviews", error);
      return (data ?? []).map(toReview);
    },
    async reviewsForEvent(eventId) {
      const { data, error } = await db().from("host_reviews").select("*").eq("event_id", eventId);
      fail("event reviews", error);
      return (data ?? []).map(toReview);
    },
    async firstNames(ids) {
      if (!ids.length) return {};
      const { data } = await db().from("profiles").select("id, first_name").in("id", ids);
      return Object.fromEntries(
        (data ?? []).map((p) => [p.id as string, (p.first_name as string) ?? "?"]),
      );
    },
  };
}
