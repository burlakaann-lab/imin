import { randomUUID } from "node:crypto";
import type { PaymentsProvider } from "./provider";

/**
 * Фейковий провайдер для розробки й тестів. Нічого не списує.
 * Для перевірки відмови використовуйте userId, що закінчується на `-decline`.
 */
export function mockProvider(): PaymentsProvider {
  const decline = (userId: string) => userId.endsWith("-decline");
  return {
    async hold(userId) {
      return decline(userId)
        ? { ok: false, reason: "declined" }
        : { ok: true, id: `mock_hold_${randomUUID()}` };
    },
    async release() {},
    async capture() {},
    async charge(userId) {
      return decline(userId)
        ? { ok: false, reason: "declined" }
        : { ok: true, id: `mock_pay_${randomUUID()}` };
    },
    async refund() {},
    async verifyCard(userId) {
      return decline(userId)
        ? { ok: false, reason: "declined" }
        : { ok: true, id: `mock_verify_${randomUUID()}` };
    },
  };
}
