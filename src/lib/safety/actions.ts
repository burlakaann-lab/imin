"use server";

import { redirect } from "next/navigation";
import { revalidatePath } from "next/cache";
import { getCurrentUser } from "@/lib/auth/session";
import { requireActive } from "./guard";
import { blockUser, fileReport, type ReportResult } from "./service";
import { getSafetyStore } from "./store";

async function me() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  await requireActive(user);
  return user;
}

export async function reportAction(input: {
  targetType: string;
  targetId: string;
  reason: string;
  comment: string;
  context?: string | null;
}): Promise<ReportResult> {
  const user = await me();
  return fileReport({ store: await getSafetyStore() }, { reporterId: user.id, ...input });
}

export async function blockUserAction(targetId: string): Promise<{ ok: boolean }> {
  const user = await me();
  const result = await blockUser({ store: await getSafetyStore() }, user.id, targetId);
  revalidatePath("/", "layout");
  return result;
}

export async function unblockUserAction(targetId: string): Promise<{ ok: boolean }> {
  const user = await me();
  await (await getSafetyStore()).removeBlock(user.id, targetId);
  revalidatePath("/", "layout");
  return { ok: true };
}
