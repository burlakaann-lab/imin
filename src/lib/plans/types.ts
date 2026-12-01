import type { PremiumPeriod } from "@/config/plans";

export type PlanName = "free" | "premium";

export type PlanAccount = {
  plan: PlanName;
  premiumUntil: string | null; // ISO. null разом з plan=premium означає безстроково (видає адмін)
  founderNo: number | null;
};

export type SubscriptionStatus = "active" | "cancelled" | "expired";

export type Subscription = {
  userId: string;
  status: SubscriptionStatus;
  currentPeriodEnd: string; // ISO
  providerRef: string | null;
  period?: PremiumPeriod; // без значення це місяць (старі підписки)
};
