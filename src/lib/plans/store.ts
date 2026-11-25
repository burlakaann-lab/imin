import { mockAuthEnabled, supabaseConfigured } from "@/lib/auth/mode";
import type { PlanAccount, Subscription } from "./types";

export interface PlansStore {
  getAccount(userId: string): Promise<PlanAccount>;
  setPremium(userId: string, until: string | null): Promise<void>;
  /**
   * Атомарно видає номер засновника й Premium на `months` місяців.
   * Якщо номер уже є, повертає його, якщо ліміт вичерпано, повертає null.
   */
  claimFounder(userId: string, limit: number, months: number, now: Date): Promise<number | null>;
  founderCount(): Promise<number>;
  /** Скільки справжніх (не демо) профілів уже зареєстровано. Вони займають місця в акції «перші 200». */
  registeredCount(): Promise<number>;
  /** Порядковий номер реєстрації людини серед справжніх профілів. Якщо профілю ще немає, наступний за останнім. */
  registrationRank(userId: string): Promise<number>;
  getSubscription(userId: string): Promise<Subscription | null>;
  saveSubscription(subscription: Subscription): Promise<void>;
  listSubscriptions(): Promise<Subscription[]>;
}

export async function getPlansStore(): Promise<PlansStore> {
  if (supabaseConfigured) return (await import("./supabase-store")).supabasePlansStore();
  if (mockAuthEnabled) return (await import("./mock-store")).mockPlansStore();
  throw new Error("Плани недоступні: немає ключів Supabase");
}
