import { mockAuthEnabled, supabaseConfigured } from "@/lib/auth/mode";
import type { ChatImage, ChatScope } from "./types";

/** Спільне для всіх чатів: статуси прочитання, голоси й файли фото. Права перевіряє той, хто викликає. */
export interface ChatExtrasStore {
  reads(scope: ChatScope, scopeId: string): Promise<Record<string, string>>;
  /** Коли людина востаннє відкривала кожен свій чат цього типу: id чату → час. */
  readsOfUser(scope: ChatScope, userId: string): Promise<Record<string, string>>;
  markRead(scope: ChatScope, scopeId: string, userId: string, at: string): Promise<void>;
  votes(messageIds: string[]): Promise<Record<string, Record<string, number>>>;
  setVote(messageId: string, userId: string, option: number): Promise<void>;
  reactions(messageIds: string[]): Promise<Record<string, Record<string, string[]>>>;
  /** Ставить реакцію або знімає, якщо така вже є. */
  toggleReaction(messageId: string, userId: string, emoji: string): Promise<void>;
  saveImage(messageId: string, image: ChatImage): Promise<void>;
  readImage(messageId: string, contentType: string): Promise<ChatImage | null>;
}

export async function getChatExtrasStore(): Promise<ChatExtrasStore> {
  if (supabaseConfigured) return (await import("./supabase-extras")).supabaseChatExtras();
  if (mockAuthEnabled) return (await import("./mock-extras")).mockChatExtras();
  throw new Error("Чат недоступний: немає ключів Supabase");
}
