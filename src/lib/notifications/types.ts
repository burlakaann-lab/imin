export const NOTIFICATION_TYPES = [
  "request_received",
  "request_accepted",
  "request_expiring",
  "chat_message",
  "event_match",
  "event_reminder_24h",
  "event_reminder_2h",
  "deposit_released",
  "deposit_charged",
  "checkin_available",
  "founder",
  "premium",
] as const;

export type NotificationType = (typeof NOTIFICATION_TYPES)[number];

export type Notification = {
  id: string;
  userId: string;
  type: NotificationType;
  params: Record<string, string | number>;
  url: string;
  createdAt: string; // ISO
  readAt: string | null;
  deliverAfter: string; // не раніше цього моменту відправляємо push (тихі години)
  pushSentAt: string | null;
  dedupeKey: string | null;
};

export type NotificationPrefs = {
  /** Тип без запису вважається увімкненим. */
  types: Partial<Record<NotificationType, boolean>>;
  pushEnabled: boolean;
  /** Листи на пошту про запити й повідомлення. */
  emailEnabled: boolean;
  quietEnabled: boolean;
  quietStart: string; // "HH:MM" за Варшавою
  quietEnd: string;
};

export type PushSubscriptionRecord = {
  userId: string;
  endpoint: string;
  p256dh: string;
  auth: string;
};

export const DEFAULT_PREFS: NotificationPrefs = {
  types: {},
  pushEnabled: true,
  emailEnabled: true,
  quietEnabled: true,
  quietStart: "22:00",
  quietEnd: "08:00",
};
