import { getNotificationsStore } from "./store";
import { enqueue, type EnqueueInput } from "./service";

/** Кладе сповіщення в чергу. Помилка тут ніколи не ламає основну дію (запит, чат, оплату). */
export async function notify(input: EnqueueInput): Promise<void> {
  try {
    await enqueue({ store: await getNotificationsStore() }, input);
  } catch (error) {
    console.error("notify failed", error);
  }
}
