import { getCurrentUser } from "@/lib/auth/session";
import { getCommunitiesStore } from "@/lib/communities/store";
import { sharesCommunity } from "@/lib/communities/service";
import { isVisibleInMatching } from "@/lib/profile/steps";
import { getStore } from "@/lib/profile/store";
import { getSocialStore } from "@/lib/social/store";

/** Фото бачить власник, а чужі фото лише тих, хто видимий у підборі. Решта отримує 404. */
export async function GET(_request: Request, ctx: RouteContext<"/api/photos/[id]">) {
  const user = await getCurrentUser();
  if (!user) return new Response("Unauthorized", { status: 401 });
  const { id } = await ctx.params;
  const social = await getSocialStore();
  const owner = await social.photoOwner(id);
  if (!owner) return new Response("Not found", { status: 404 });
  if (owner !== user.id) {
    const profile = await social.profileOf(owner);
    const shared = await sharesCommunity({ store: await getCommunitiesStore() }, user.id, owner);
    if (!profile || (!isVisibleInMatching(profile) && !shared))
      return new Response("Not found", { status: 404 });
  }
  const photo = await (await getStore()).readPhoto(owner, id);
  if (!photo) return new Response("Not found", { status: 404 });
  return new Response(photo.bytes as BodyInit, {
    headers: {
      "Content-Type": photo.contentType,
      "Cache-Control": "private, max-age=3600",
      "X-Content-Type-Options": "nosniff",
    },
  });
}
