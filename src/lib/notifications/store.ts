import { mockAuthEnabled, supabaseConfigured } from "@/lib/auth/mode";
import type { Notification, NotificationPrefs, PushSubscriptionRecord } from "./types";

export interface NotificationsStore {
  insert(n: Notification): Promise<void>;
  listRecent(limit: number): Promise<Notification[]>;
  listForUser(userId: string, limit: number): Promise<Notification[]>;
  unreadCount(userId: string): Promise<number>;
  markRead(userId: string, id: string, now: string): Promise<Notification | null>;
  markAllRead(userId: string, now: string): Promise<void>;
  /** Знову робить прочитане сповіщення новим (для чатів): ключ дедуплікації унікальний, тож новий рядок не створюємо. */
  reopen(
    id: string,
    patch: Pick<Notification, "params" | "createdAt" | "deliverAfter">,
  ): Promise<Notification>;
  findByDedupe(userId: string, key: string): Promise<Notification | null>;
  /** Прибирає сповіщення зовсім, наприклад про запит, який скасували. */
  deleteByDedupe(userId: string, key: string): Promise<void>;
  /** Позначає прочитаними сповіщення, що ведуть на цю сторінку (людина вже там). */
  markReadByUrl(userId: string, url: string, now: string): Promise<void>;
  /** Сповіщення, яким пора надсилати push: deliverAfter настав, push ще не відправлено. */
  listDue(now: string, limit: number): Promise<Notification[]>;
  markPushSent(id: string, now: string): Promise<void>;
  getPrefs(userId: string): Promise<NotificationPrefs>;
  savePrefs(userId: string, prefs: NotificationPrefs): Promise<void>;
  saveSubscription(sub: PushSubscriptionRecord): Promise<void>;
  listSubscriptions(userId: string): Promise<PushSubscriptionRecord[]>;
  deleteSubscription(endpoint: string): Promise<void>;
  /** Мова користувача для тексту push. */
  localeOf(userId: string): Promise<string>;
}

export async function getNotificationsStore(): Promise<NotificationsStore> {
  if (supabaseConfigured) return (await import("./supabase-store")).supabaseNotificationsStore();
  if (mockAuthEnabled) return (await import("./mock-store")).mockNotificationsStore();
  throw new Error("Сповіщення недоступні: немає ключів Supabase");
}
