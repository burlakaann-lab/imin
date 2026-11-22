import { getCurrentUser } from "@/lib/auth/session";
import { getEventsStore } from "@/lib/events/store";

/** Обкладинку бачать люди, що увійшли, а гості лише платних подій. Скасовану подію з картинкою бачить лише організатор. */
export async function GET(_request: Request, ctx: RouteContext<"/api/event-images/[id]">) {
  const user = await getCurrentUser();
  const { id } = await ctx.params;
  const store = await getEventsStore();
  const event = await store.getEvent(id);
  if (!event?.imageType || (event.status === "cancelled" && event.hostId !== user?.id))
    return new Response("Not found", { status: 404 });
  // Гості бачать обкладинки лише платних подій, як і самі події.
  if (!user && event.priceGrosze === 0) return new Response("Unauthorized", { status: 401 });
  const image = await store.readImage(id);
  if (!image) return new Response("Not found", { status: 404 });
  return new Response(image.bytes as BodyInit, {
    headers: {
      "Content-Type": image.contentType,
      "Cache-Control": "private, max-age=3600",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
