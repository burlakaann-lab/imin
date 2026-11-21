import { getCurrentUser } from "@/lib/auth/session";
import { getStore } from "@/lib/profile/store";

/** Віддає фото лише його власнику. Права для інших користувачів додаємо разом зі збігами (M3). */
export async function GET(_request: Request, ctx: RouteContext<"/api/photos/[id]">) {
  const user = await getCurrentUser();
  if (!user) return new Response("Unauthorized", { status: 401 });
  const { id } = await ctx.params;
  const photo = await (await getStore()).readPhoto(user.id, id);
  if (!photo) return new Response("Not found", { status: 404 });
  return new Response(photo.bytes as BodyInit, {
    headers: {
      "Content-Type": photo.contentType,
      "Cache-Control": "private, max-age=3600",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
