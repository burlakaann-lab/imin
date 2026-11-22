import { mockAuthEnabled, supabaseConfigured } from "@/lib/auth/mode";
import type { ProfileData } from "@/lib/profile/types";
import type { MessageExtras } from "@/lib/chat/types";
import type { ChatMessage, ChatRequest } from "./types";

export interface SocialStore {
  /** Усі інші люди з профілем, який може потрапити в підбір. Фільтрує й оцінює викликач. */
  candidates(viewerId: string): Promise<{ id: string; profile: ProfileData }[]>;
  profileOf(id: string): Promise<ProfileData | null>;
  requestsOf(userId: string): Promise<ChatRequest[]>;
  getRequest(userId: string, requestId: string): Promise<ChatRequest | null>;
  createRequest(fromId: string, toId: string, message: string): Promise<ChatRequest>;
  setRequestStatus(
    userId: string,
    requestId: string,
    status: "accepted" | "declined" | "cancelled",
  ): Promise<void>;
  messages(userId: string, requestId: string): Promise<ChatMessage[]>;
  addMessage(
    userId: string,
    requestId: string,
    body: string,
    extras?: MessageExtras & { id?: string },
  ): Promise<ChatMessage>;
  /** Найновіші повідомлення в наданих чатах, нові першими. Для списку чатів і лічильників. */
  recentMessages(userId: string, requestIds: string[], limit: number): Promise<ChatMessage[]>;
  /** Повідомлення за id без прив'язки до людини: права перевіряє викликач. */
  messageById(id: string): Promise<ChatMessage | null>;
  /** Власник фото, щоб вирішити, чи можна його показати. */
  photoOwner(photoId: string): Promise<string | null>;
}

export async function getSocialStore(): Promise<SocialStore> {
  if (supabaseConfigured) return (await import("./supabase-store")).supabaseSocialStore();
  if (mockAuthEnabled) return (await import("./mock-store")).mockSocialStore();
  throw new Error("Соціальні функції недоступні: немає ключів Supabase");
}
