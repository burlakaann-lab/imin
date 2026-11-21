import { mockAuthEnabled, supabaseConfigured } from "@/lib/auth/mode";
import type { ProfileData } from "./types";

export type PhotoFile = { bytes: Uint8Array; contentType: string };

/** Де лежать дані профілю. Є дві реалізації: Supabase і локальний мок для розробки без ключів. */
export interface ProfileStore {
  get(userId: string): Promise<ProfileData>;
  /** patch містить лише поля профілю (camelCase), які змінює крок. Масиви замінюються повністю. */
  save(userId: string, patch: Record<string, unknown>): Promise<void>;
  addPhoto(userId: string, file: PhotoFile): Promise<{ id: string } | "limit">;
  deletePhoto(userId: string, photoId: string): Promise<void>;
  readPhoto(userId: string, photoId: string): Promise<PhotoFile | null>;
}

export async function getStore(): Promise<ProfileStore> {
  if (supabaseConfigured) return (await import("./supabase-store")).supabaseStore();
  if (mockAuthEnabled) return (await import("./mock-store")).mockStore();
  throw new Error("Профіль недоступний: немає ключів Supabase");
}
