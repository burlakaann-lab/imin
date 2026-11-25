import { addMonths } from "./rules";
import type { PlansStore } from "./store";
import type { PlanAccount, Subscription } from "./types";

export type PlansData = {
  accounts: Record<string, PlanAccount>;
  subscriptions: Subscription[];
  /** Справжні (не демо) профілі в порядку реєстрації. У мок-режимі їх підставляє сховище профілів. */
  registered: string[];
};
export const emptyPlansData = (): PlansData => ({
  accounts: {},
  subscriptions: [],
  registered: [],
});

const blank = (): PlanAccount => ({ plan: "free", premiumUntil: null, founderNo: null });

export function memoryPlansStore(
  data: PlansData,
  onChange: () => Promise<void> | void = () => {},
  registered: () => Promise<string[]> = async () => data.registered,
): PlansStore {
  const account = (id: string) => (data.accounts[id] ??= blank());
  return {
    async getAccount(userId) {
      return { ...(data.accounts[userId] ?? blank()) };
    },
    async setPremium(userId, until) {
      Object.assign(account(userId), { plan: "premium", premiumUntil: until });
      await onChange();
    },
    async claimFounder(userId, limit, months, now) {
      const a = account(userId);
      if (a.founderNo !== null) return a.founderNo;
      const used = Object.values(data.accounts).filter((x) => x.founderNo !== null);
      if (used.length >= limit) return null;
      a.founderNo = Math.max(0, ...used.map((x) => x.founderNo as number)) + 1;
      const base =
        a.premiumUntil && new Date(a.premiumUntil) > now ? new Date(a.premiumUntil) : now;
      Object.assign(a, { plan: "premium", premiumUntil: addMonths(base, months).toISOString() });
      await onChange();
      return a.founderNo;
    },
    async founderCount() {
      return Object.values(data.accounts).filter((x) => x.founderNo !== null).length;
    },
    async registeredCount() {
      return (await registered()).length;
    },
    async registrationRank(userId) {
      const ids = await registered();
      const i = ids.indexOf(userId);
      return i >= 0 ? i + 1 : ids.length + 1;
    },
    async getSubscription(userId) {
      return data.subscriptions.find((s) => s.userId === userId) ?? null;
    },
    async saveSubscription(subscription) {
      const i = data.subscriptions.findIndex((s) => s.userId === subscription.userId);
      if (i >= 0) data.subscriptions[i] = subscription;
      else data.subscriptions.push(subscription);
      await onChange();
    },
    async listSubscriptions() {
      return data.subscriptions;
    },
  };
}
