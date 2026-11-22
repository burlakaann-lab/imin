import { getCurrentUser } from "@/lib/auth/session";
import { getChatExtrasStore } from "@/lib/chat/extras-store";
import { isMember } from "@/lib/communities/rules";
import { getCommunitiesStore } from "@/lib/communities/store";
import { getSocialStore } from "@/lib/social/store";

/** Фото з чату бачать лише учасники цього чату. Решта отримує 404, щоб не видавати, що файл існує. */
export async function GET(_request: Request, ctx: RouteContext<"/api/chat-images/[scope]/[id]">) {
  const user = await getCurrentUser();
  if (!user) return new Response("Unauthorized", { status: 401 });
  const { scope, id } = await ctx.params;

  let imageType: string | null | undefined = null;
  if (scope === "community") {
    const store = await getCommunitiesStore();
    const message = await store.getMessage(id);
    if (message && isMember(await store.members(message.communityId), user.id))
      imageType = message.imageType;
  } else if (scope === "request") {
    const social = await getSocialStore();
    const message = await social.messageById(id);
    const request = message ? await social.getRequest(user.id, message.requestId) : null;
    if (message && request?.status === "accepted") imageType = message.imageType;
  }
  if (!imageType) return new Response("Not found", { status: 404 });

  const image = await (await getChatExtrasStore()).readImage(id, imageType);
  if (!image) return new Response("Not found", { status: 404 });
  return new Response(image.bytes as BodyInit, {
    headers: {
      "Content-Type": image.contentType,
      "Cache-Control": "private, max-age=3600",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
