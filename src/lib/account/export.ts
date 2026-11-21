import { getCommunitiesStore } from "@/lib/communities/store";
import { getEventsStore } from "@/lib/events/store";
import { getNotificationsStore } from "@/lib/notifications/store";
import { getPlansStore } from "@/lib/plans/store";
import { getStore as getProfileStore } from "@/lib/profile/store";
import { getSafetyStore } from "@/lib/safety/store";
import { getSocialStore } from "@/lib/social/store";
import type { CurrentUser } from "@/lib/auth/types";

/**
 * Усе, що ми знаємо про людину (право доступу за GDPR). Чужі повідомлення в чатах не входять:
 * це дані співрозмовника. Службові ключі й платіжні токени теж не віддаємо.
 */
export async function buildExport(user: CurrentUser) {
  const social = await getSocialStore();
  const events = await getEventsStore();
  const communities = await getCommunitiesStore();
  const notifications = await getNotificationsStore();
  const plans = await getPlansStore();
  const safety = await getSafetyStore();

  const requests = await social.requestsOf(user.id);
  const myMessages: unknown[] = [];
  for (const r of requests.filter((x) => x.status === "accepted")) {
    for (const m of await social.messages(user.id, r.id))
      if (m.senderId === user.id)
        myMessages.push({ requestId: r.id, body: m.body, createdAt: m.createdAt });
  }
  const attendances = await events.listUserAttendees(user.id);
  const memberships = await communities.userMemberships(user.id);
  const communityMessages = (
    await Promise.all(memberships.map((m) => communities.messages(m.communityId)))
  )
    .flat()
    .filter((m) => m.senderId === user.id);
  const blocks = (await safety.blocksOf(user.id)).filter((b) => b.blockerId === user.id);

  return {
    exportedAt: new Date().toISOString(),
    account: { id: user.id, email: user.email, phone: user.phone },
    profile: await (await getProfileStore()).get(user.id),
    plan: {
      account: await plans.getAccount(user.id),
      subscription: await plans.getSubscription(user.id),
    },
    requests: requests.map(({ id, fromId, toId, message, status, createdAt }) => ({
      id,
      direction: fromId === user.id ? "sent" : "received",
      with: fromId === user.id ? toId : fromId,
      message: fromId === user.id ? message : undefined,
      status,
      createdAt,
    })),
    messages: myMessages,
    events: {
      hosted: (await events.listEvents()).filter((e) => e.hostId === user.id),
      attended: attendances.map(({ eventId, status, depositState, joinedAt }) => ({
        eventId,
        status,
        depositState,
        joinedAt,
      })),
    },
    communities: { memberships, messages: communityMessages },
    notifications: {
      preferences: await notifications.getPrefs(user.id),
      inbox: await notifications.listForUser(user.id, 500),
    },
    safety: { blocked: blocks, reportsFiled: await safety.reportsBy(user.id) },
  };
}
