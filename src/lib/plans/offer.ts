import { FOUNDERS } from "@/config/plans";
import { requiredStepsDone } from "@/lib/profile/steps";
import type { ProfileData } from "@/lib/profile/types";
import type { PlansStore } from "./store";

export type OfferState =
  | { status: "claimed"; until: string | null }
  | { status: "available" }
  | { status: "incomplete" }
  | { status: "soldOut" };

/** Що показати людині про 3 місяці Premium: уже забрала, можна забрати, спершу анкета, місця закінчились. */
export async function offerState(
  store: Pick<PlansStore, "getAccount" | "registrationRank">,
  userId: string,
  profile: ProfileData,
): Promise<OfferState> {
  const account = await store.getAccount(userId);
  if (account.founderNo !== null) return { status: "claimed", until: account.premiumUntil };
  if ((await store.registrationRank(userId)) > FOUNDERS.limit) return { status: "soldOut" };
  return requiredStepsDone(profile) ? { status: "available" } : { status: "incomplete" };
}
