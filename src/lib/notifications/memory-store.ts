import {
  DEFAULT_PREFS,
  type Notification,
  type NotificationPrefs,
  type PushSubscriptionRecord,
} from "./types";
import type { NotificationsStore } from "./store";

export type NotificationsData = {
  notifications: Notification[];
  prefs: Record<string, NotificationPrefs>;
  subscriptions: PushSubscriptionRecord[];
  locales: Record<string, string>;
};

export const emptyNotificationsData = (): NotificationsData => ({
  notifications: [],
  prefs: {},
  subscriptions: [],
  locales: {},
});

export function memoryNotificationsStore(
  data: NotificationsData,
  onChange: () => Promise<void> | void = () => {},
): NotificationsStore {
  return {
    async insert(n) {
      data.notifications.push(n);
      await onChange();
    },
    async listRecent(limit) {
      return [...data.notifications]
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
        .slice(0, limit);
    },
    async listForUser(userId, limit) {
      return data.notifications
        .filter((n) => n.userId === userId)
        .sort((a, b) => b.createdAt.localeCompare(a.createdAt))
        .slice(0, limit);
    },
    async unreadCount(userId) {
      return data.notifications.filter((n) => n.userId === userId && n.readAt === null).length;
    },
    async markRead(userId, id, now) {
      const n = data.notifications.find((x) => x.id === id && x.userId === userId);
      if (!n) return null;
      n.readAt ??= now;
      await onChange();
      return n;
    },
    async markAllRead(userId, now) {
      for (const n of data.notifications) if (n.userId === userId) n.readAt ??= now;
      await onChange();
    },
    async reopen(id, patch) {
      const n = data.notifications.find((x) => x.id === id)!;
      Object.assign(n, patch, { readAt: null, pushSentAt: null });
      await onChange();
      return n;
    },
    async findByDedupe(userId, key) {
      return data.notifications.find((n) => n.userId === userId && n.dedupeKey === key) ?? null;
    },
    async deleteByDedupe(userId, key) {
      data.notifications = data.notifications.filter(
        (n) => !(n.userId === userId && n.dedupeKey === key),
      );
      await onChange();
    },
    async markReadByUrl(userId, url, now) {
      for (const n of data.notifications)
        if (n.userId === userId && n.url === url) n.readAt ??= now;
      await onChange();
    },
    async listDue(now, limit) {
      return data.notifications
        .filter((n) => n.pushSentAt === null && n.deliverAfter <= now)
        .slice(0, limit);
    },
    async markPushSent(id, now) {
      const n = data.notifications.find((x) => x.id === id);
      if (n) n.pushSentAt = now;
      await onChange();
    },
    async getPrefs(userId) {
      return { ...DEFAULT_PREFS, ...data.prefs[userId], types: { ...data.prefs[userId]?.types } };
    },
    async savePrefs(userId, prefs) {
      data.prefs[userId] = prefs;
      await onChange();
    },
    async saveSubscription(sub) {
      data.subscriptions = data.subscriptions.filter((s) => s.endpoint !== sub.endpoint);
      data.subscriptions.push(sub);
      await onChange();
    },
    async listSubscriptions(userId) {
      return data.subscriptions.filter((s) => s.userId === userId);
    },
    async deleteSubscription(endpoint) {
      data.subscriptions = data.subscriptions.filter((s) => s.endpoint !== endpoint);
      await onChange();
    },
    async localeOf(userId) {
      return data.locales[userId] ?? "en";
    },
  };
}
