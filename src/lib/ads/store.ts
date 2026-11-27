import { mkdir, readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { supabaseConfigured } from "@/lib/auth/mode";
import { loadProfile } from "@/lib/profile/supabase-store";
import { requiredStepsDone } from "@/lib/profile/steps";
import { createSupabaseAdminClient } from "@/lib/supabase/admin";
import type { AdPerson, DailySpend, QuizEvent } from "./report";

/** Дані трекера реклами. У мок-режимі лежать у .data/mock-ads.json, у живому режимі в Supabase. */
export interface AdsStore {
  recordQuizEvent(event: QuizEvent): Promise<void>;
  listQuizEvents(): Promise<QuizEvent[]>;
  people(): Promise<AdPerson[]>;
  spend(): Promise<Record<string, number>>;
  setSpend(campaign: string, grosze: number): Promise<void>;
  spendDaily(): Promise<DailySpend[]>;
  setSpendDay(day: string, key: string, grosze: number): Promise<void>;
}

type MockData = { events: QuizEvent[]; spend: Record<string, number>; daily: DailySpend[] };
const FILE = path.join(process.cwd(), ".data", "mock-ads.json");

async function readMock(): Promise<MockData> {
  try {
    return { events: [], spend: {}, daily: [], ...JSON.parse(await readFile(FILE, "utf8")) };
  } catch {
    return { events: [], spend: {}, daily: [] };
  }
}
async function writeMock(data: MockData) {
  await mkdir(path.dirname(FILE), { recursive: true });
  await writeFile(FILE, JSON.stringify(data));
}

function mockAdsStore(): AdsStore {
  return {
    async recordQuizEvent(event) {
      const data = await readMock();
      if (data.events.some((e) => e.session === event.session && e.step === event.step)) return;
      data.events.push({ ...event, at: event.at ?? new Date().toISOString() });
      await writeMock(data);
    },
    async listQuizEvents() {
      return (await readMock()).events;
    },
    async people() {
      const { readDb } = await import("@/lib/profile/mock-store");
      const { getPlansStore } = await import("@/lib/plans/store");
      const plans = await getPlansStore();
      const out: AdPerson[] = [];
      for (const [id, p] of Object.entries((await readDb()).profiles)) {
        if (!p.utmSource) continue;
        out.push({
          source: p.utmSource,
          campaign: p.utmCampaign ?? null,
          adset: p.utmAdset ?? null,
          ad: p.utmAd ?? null,
          at: new Date().toISOString(), // у мок-режимі дати реєстрації нема, беремо сьогодні
          profileReady: requiredStepsDone(p),
          claimed: (await plans.getAccount(id)).founderNo !== null,
        });
      }
      return out;
    },
    async spend() {
      return (await readMock()).spend;
    },
    async setSpend(campaign, grosze) {
      const data = await readMock();
      data.spend[campaign] = grosze;
      await writeMock(data);
    },
    async spendDaily() {
      return (await readMock()).daily;
    },
    async setSpendDay(day, key, grosze) {
      const data = await readMock();
      data.daily = data.daily.filter((d) => !(d.day === day && d.key === key));
      data.daily.push({ day, key, grosze });
      await writeMock(data);
    },
  };
}

function fail(context: string, error: { message: string } | null) {
  if (error) throw new Error(`${context}: ${error.message}`);
}

function supabaseAdsStore(): AdsStore {
  const db = () => createSupabaseAdminClient();
  return {
    async recordQuizEvent(event) {
      const { error } = await db()
        .from("quiz_events")
        .upsert(
          {
            session_id: event.session,
            step: event.step,
            utm_source: event.source,
            utm_campaign: event.campaign,
            utm_adset: event.adset ?? null,
            utm_ad: event.ad ?? null,
          },
          { onConflict: "session_id,step", ignoreDuplicates: true },
        );
      fail("quiz event", error);
    },
    async listQuizEvents() {
      const { data, error } = await db()
        .from("quiz_events")
        .select("session_id, step, utm_source, utm_campaign, utm_adset, utm_ad, created_at")
        .limit(100000);
      fail("quiz events", error);
      return (data ?? []).map((r) => ({
        session: r.session_id as string,
        step: r.step as string,
        source: (r.utm_source as string) ?? null,
        campaign: (r.utm_campaign as string) ?? null,
        adset: (r.utm_adset as string) ?? null,
        ad: (r.utm_ad as string) ?? null,
        at: r.created_at as string,
      }));
    },
    async people() {
      const admin = db();
      const { data, error } = await admin
        .from("profiles")
        .select("id, utm_source, utm_campaign, utm_adset, utm_ad, founder_no, created_at")
        .eq("is_demo", false)
        .not("utm_source", "is", null)
        .limit(2000);
      fail("ad people", error);
      return Promise.all(
        (data ?? []).map(async (r) => ({
          source: r.utm_source as string,
          campaign: (r.utm_campaign as string) ?? null,
          adset: (r.utm_adset as string) ?? null,
          ad: (r.utm_ad as string) ?? null,
          at: r.created_at as string,
          profileReady: requiredStepsDone(await loadProfile(admin, r.id as string)),
          claimed: r.founder_no !== null,
        })),
      );
    },
    async spend() {
      const { data, error } = await db().from("ad_spend").select("campaign, spend_grosze");
      fail("ad spend", error);
      return Object.fromEntries(
        (data ?? []).map((r) => [r.campaign as string, r.spend_grosze as number]),
      );
    },
    async spendDaily() {
      const { data, error } = await db()
        .from("ad_spend_daily")
        .select("day, campaign, spend_grosze")
        .limit(100000);
      // Поки міграцію не запущено, таблиці нема: звіт просто без денних витрат.
      if (error) return [];
      return (data ?? []).map((r) => ({
        day: r.day as string,
        key: r.campaign as string,
        grosze: r.spend_grosze as number,
      }));
    },
    async setSpendDay(day, key, grosze) {
      const { error } = await db()
        .from("ad_spend_daily")
        .upsert({ day, campaign: key, spend_grosze: grosze, updated_at: new Date().toISOString() });
      fail("set spend day", error);
    },
    async setSpend(campaign, grosze) {
      const { error } = await db()
        .from("ad_spend")
        .upsert({ campaign, spend_grosze: grosze, updated_at: new Date().toISOString() });
      fail("set spend", error);
    },
  };
}

export function getAdsStore(): AdsStore {
  return supabaseConfigured ? supabaseAdsStore() : mockAdsStore();
}
