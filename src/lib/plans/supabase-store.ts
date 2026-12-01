import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import type { PlansStore } from "./store";
import type { PlanAccount, Subscription } from "./types";

// План, засновник і підписка змінюються лише на сервері (service role): це гроші й доступ.
// Користувач через RLS лише читає свій профіль і свою підписку.

const fail = (context: string, error: { message: string } | null) => {
  if (error) throw new Error(`${context}: ${error.message}`);
};

const toSubscription = (r: Record<string, unknown>): Subscription => ({
  userId: r.user_id as string,
  status: r.status as Subscription["status"],
  currentPeriodEnd: new Date(r.current_period_end as string).toISOString(),
  providerRef: (r.provider_ref as string) ?? null,
  period: (r.period as Subscription["period"]) ?? "month",
});

export function supabasePlansStore(): PlansStore {
  const db = () => createSupabaseAdminClient();
  return {
    async getAccount(userId): Promise<PlanAccount> {
      const { data } = await db()
        .from("profiles")
        .select("plan, premium_until, founder_no")
        .eq("id", userId)
        .maybeSingle();
      return {
        plan: (data?.plan as PlanAccount["plan"]) ?? "free",
        premiumUntil: data?.premium_until
          ? new Date(data.premium_until as string).toISOString()
          : null,
        founderNo: (data?.founder_no as number) ?? null,
      };
    },
    async setPremium(userId, until) {
      const { error } = await db()
        .from("profiles")
        .update({ plan: "premium", premium_until: until })
        .eq("id", userId);
      fail("set premium", error);
    },
    async claimFounder(userId, limit, months) {
      const { data, error } = await db().rpc("claim_founder", {
        p_user: userId,
        p_limit: limit,
        p_months: months,
      });
      fail("claim founder", error);
      return (data as number | null) ?? null;
    },
    async founderCount() {
      const { count, error } = await db()
        .from("profiles")
        .select("id", { count: "exact", head: true })
        .not("founder_no", "is", null);
      fail("founder count", error);
      return count ?? 0;
    },
    async registeredCount() {
      const { count, error } = await db()
        .from("profiles")
        .select("id", { count: "exact", head: true })
        .eq("is_demo", false);
      fail("registered count", error);
      return count ?? 0;
    },
    async registrationRank(userId) {
      const { data: me } = await db()
        .from("profiles")
        .select("created_at")
        .eq("id", userId)
        .maybeSingle();
      const base = db()
        .from("profiles")
        .select("id", { count: "exact", head: true })
        .eq("is_demo", false);
      // Є профіль: рахуємо тих, хто зареєструвався не пізніше. Немає: наступний після всіх.
      const { count, error } = me
        ? await base.lte("created_at", me.created_at as string)
        : await base;
      fail("registration rank", error);
      return me ? (count ?? 1) : (count ?? 0) + 1;
    },
    async getSubscription(userId) {
      const { data } = await db()
        .from("subscriptions")
        .select("*")
        .eq("user_id", userId)
        .maybeSingle();
      return data ? toSubscription(data) : null;
    },
    async saveSubscription(s) {
      const row = {
        user_id: s.userId,
        status: s.status,
        current_period_end: s.currentPeriodEnd,
        provider: "mock",
        provider_ref: s.providerRef,
        updated_at: new Date().toISOString(),
      };
      let { error } = await db()
        .from("subscriptions")
        .upsert({ ...row, period: s.period ?? "month" });
      // Колонки period може ще не бути, якщо міграцію не запущено: зберігаємо без неї.
      if (error && /period/i.test(error.message)) {
        ({ error } = await db().from("subscriptions").upsert(row));
      }
      fail("save subscription", error);
    },
    async listSubscriptions() {
      const { data, error } = await db().from("subscriptions").select("*");
      fail("subscriptions", error);
      return (data ?? []).map(toSubscription);
    },
  };
}
