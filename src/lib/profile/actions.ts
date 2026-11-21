"use server";

import { redirect } from "next/navigation";
import { getCurrentUser } from "@/lib/auth/session";
import { FOUNDERS } from "@/config/plans";
import { notify } from "@/lib/notifications";
import { claimFounderFor } from "@/lib/plans";
import { MAX_PHOTO_BYTES, sniffImageType } from "./image";
import { requiredStepsDone } from "./steps";
import { parseStep } from "./schema";
import { getStore } from "./store";
import type { ProfileData } from "./types";

export type StepActionResult =
  | { ok: true; profile: ProfileData }
  | { ok: false; error: "underage" | "invalid" | "unauthorized" | "failed" };

async function userId() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  return user.id;
}

export async function saveStepAction(step: number, input: unknown): Promise<StepActionResult> {
  const id = await userId();
  const parsed = parseStep(step, input);
  if (!parsed.ok) return { ok: false, error: parsed.error };
  try {
    const store = await getStore();
    await store.save(id, parsed.patch);
    const profile = await store.get(id);
    // Перші 200 людей із заповненим профілем отримують Premium на 3 місяці. Невдача тут не ламає збереження анкети.
    if (requiredStepsDone(profile)) {
      const no = await claimFounderFor(id).catch(() => null);
      if (no !== null)
        await notify({
          userId: id,
          type: "founder",
          params: { no, months: FOUNDERS.premiumMonths },
          url: "/premium",
          dedupeKey: "founder",
        });
    }
    return { ok: true, profile };
  } catch {
    return { ok: false, error: "failed" };
  }
}

export type PhotoActionResult =
  | { ok: true; photos: ProfileData["photos"] }
  | { ok: false; error: "invalidImage" | "tooLarge" | "photoLimit" | "failed" };

export async function uploadPhotoAction(formData: FormData): Promise<PhotoActionResult> {
  const id = await userId();
  const file = formData.get("photo");
  if (!(file instanceof File) || file.size === 0) return { ok: false, error: "invalidImage" };
  if (file.size > MAX_PHOTO_BYTES) return { ok: false, error: "tooLarge" };
  const bytes = new Uint8Array(await file.arrayBuffer());
  const contentType = sniffImageType(bytes);
  if (!contentType) return { ok: false, error: "invalidImage" };
  try {
    const store = await getStore();
    const added = await store.addPhoto(id, { bytes, contentType });
    if (added === "limit") return { ok: false, error: "photoLimit" };
    return { ok: true, photos: (await store.get(id)).photos };
  } catch {
    return { ok: false, error: "failed" };
  }
}

export async function deletePhotoAction(photoId: string): Promise<PhotoActionResult> {
  const id = await userId();
  try {
    const store = await getStore();
    await store.deletePhoto(id, photoId);
    return { ok: true, photos: (await store.get(id)).photos };
  } catch {
    return { ok: false, error: "failed" };
  }
}
