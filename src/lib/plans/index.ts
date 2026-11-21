import { getEventsStore } from "@/lib/events/store";
import { getPayments } from "@/lib/payments/provider";
import { claimFounder, planOf } from "./service";
import { getPlansStore } from "./store";
import type { PlanName } from "./types";

/** Діючий план людини (з урахуванням дати завершення Premium). */
export async function getPlan(userId: string): Promise<PlanName> {
  return planOf({ store: await getPlansStore() }, userId);
}

export async function claimFounderFor(userId: string) {
  return claimFounder({ store: await getPlansStore() }, userId);
}

export async function planDeps() {
  const events = await getEventsStore();
  return {
    store: await getPlansStore(),
    payments: await getPayments(),
    getCard: (id: string) => events.getCard(id),
  };
}
