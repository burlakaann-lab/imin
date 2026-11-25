import { getCurrentUser } from "@/lib/auth/session";
import { canSeeVenue } from "@/lib/events/rules";
import { eventIcs } from "@/lib/events/ics";
import { getEventsStore } from "@/lib/events/store";

/** Календарний файл події для тих, хто записаний або організує її. Решта отримує 404. */
export async function GET(request: Request, ctx: RouteContext<"/api/events/[id]/calendar">) {
  const user = await getCurrentUser();
  if (!user) return new Response("Unauthorized", { status: 401 });
  const { id } = await ctx.params;
  const store = await getEventsStore();
  const event = await store.getEvent(id);
  if (!event || event.status !== "published") return new Response("Not found", { status: 404 });
  const attendees = await store.listAttendees(id);
  const mine = attendees.some((a) => a.userId === user.id && a.status !== "cancelled");
  if (!mine && event.hostId !== user.id) return new Response("Not found", { status: 404 });
  const origin =
    process.env.NEXT_PUBLIC_SITE_URL?.replace(/\/$/, "") ?? new URL(request.url).origin;
  const ics = eventIcs(event, `${origin}/events/${id}`, canSeeVenue(event, user.id, attendees));
  return new Response(ics, {
    headers: {
      "Content-Type": "text/calendar; charset=utf-8",
      "Content-Disposition": `attachment; filename="imin-${id}.ics"`,
      "Cache-Control": "private, no-store",
    },
  });
}
