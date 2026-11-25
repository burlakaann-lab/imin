import { randomUUID } from "node:crypto";
import type { PaymentsProvider } from "./provider";

/** Код «з банку» у тестовому режимі. */
export const MOCK_BANK_CODE = "123456";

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
    async startCardVerification(userId) {
      return decline(userId)
        ? { ok: false, reason: "declined" }
        : { ok: true, id: `mock_verify_${userId}_${randomUUID()}` };
    },
    async confirmCardVerification(userId, id, bankCode) {
      // Мок імітує підтвердження в банку: правильний код і перевірка належить цій людині.
      return bankCode === MOCK_BANK_CODE && id.startsWith(`mock_verify_${userId}_`)
        ? { ok: true, id }
        : { ok: false, reason: "declined" };
    },
  };
}
