import { randomUUID } from "node:crypto";
import { deliverAfter, isTypeEnabled } from "./rules";
import type { NotificationsStore } from "./store";
import { renderNotification } from "./text";
import type { Notification, NotificationType } from "./types";

type Deps = { store: NotificationsStore; now?: () => Date };
const nowOf = (d: Deps) => (d.now ? d.now() : new Date());

export type EnqueueInput = {
  userId: string;
  type: NotificationType;
  params?: Notification["params"];
  url: string;
  /** Не створювати друге сповіщення з тим самим ключем. */
  dedupeKey?: string;
  /** Для чатів: не створювати нове, поки попереднє з цим ключем непрочитане. Інакше кожне повідомлення дублювало б push. */
  coalesceWhileUnread?: boolean;
};

/**
 * Кладе сповіщення в inbox і ставить у чергу на push.
 * Вимкнений користувачем тип не створюється зовсім. У тихі години inbox заповнюється одразу, а push відкладається.
 */
export async function enqueue(d: Deps, input: EnqueueInput): Promise<Notification | null> {
  const prefs = await d.store.getPrefs(input.userId);
  if (!isTypeEnabled(prefs, input.type)) return null;

  const existing = input.dedupeKey
    ? await d.store.findByDedupe(input.userId, input.dedupeKey)
    : null;
  if (existing && !input.coalesceWhileUnread) return null;
  if (existing && existing.readAt === null) return null;

  const now = nowOf(d);
  if (existing) {
    // Чат: попереднє сповіщення прочитане, тож піднімаємо його як нове.
    return d.store.reopen(existing.id, {
      params: input.params ?? {},
      createdAt: now.toISOString(),
      deliverAfter: deliverAfter(now, prefs).toISOString(),
    });
  }
  const notification: Notification = {
    id: randomUUID(),
    userId: input.userId,
    type: input.type,
    params: input.params ?? {},
    url: input.url,
    createdAt: now.toISOString(),
    readAt: null,
    deliverAfter: deliverAfter(now, prefs).toISOString(),
    pushSentAt: null,
    dedupeKey: input.dedupeKey ?? null,
  };
  await d.store.insert(notification);
  return notification;
}

export type PushPayload = { title: string; body: string; url: string };
/** Повертає "gone", якщо підписка недійсна й її треба видалити. */
export type PushSender = (
  sub: { endpoint: string; p256dh: string; auth: string },
  payload: PushPayload,
) => Promise<"ok" | "gone" | "failed">;

/** Воркер: відправляє push тим, кому пора, і позначає їх обробленими. Запускається планувальником. */
export async function runWorker(d: Deps, send: PushSender) {
  const now = nowOf(d);
  let sent = 0;
  let skipped = 0;
  for (const n of await d.store.listDue(now.toISOString(), 200)) {
    const prefs = await d.store.getPrefs(n.userId);
    const subs = prefs.pushEnabled ? await d.store.listSubscriptions(n.userId) : [];
    if (subs.length === 0) {
      await d.store.markPushSent(n.id, now.toISOString());
      skipped += 1;
      continue;
    }
    const text = renderNotification(await d.store.localeOf(n.userId), n);
    for (const sub of subs) {
      const result = await send(sub, { ...text, url: n.url });
      if (result === "gone") await d.store.deleteSubscription(sub.endpoint);
      if (result === "ok") sent += 1;
    }
    await d.store.markPushSent(n.id, now.toISOString());
  }
  return { sent, skipped };
}
