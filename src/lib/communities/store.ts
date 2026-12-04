import { mockAuthEnabled, supabaseConfigured } from "@/lib/auth/mode";
import type { Community, CommunityMessage, Member } from "./types";

export interface CommunitiesStore {
  list(): Promise<Community[]>;
  get(id: string): Promise<Community | null>;
  /** Створює спільноту й одразу робить автора адміном. */
  create(community: Community, adminId: string): Promise<void>;
  remove(id: string): Promise<void>;
  members(communityId: string): Promise<Member[]>;
  userMemberships(userId: string): Promise<Member[]>;
  /** Усі учасники всіх спільнот для лічильників на списку. */
  memberCounts(): Promise<Record<string, number>>;
  addMember(member: Member): Promise<"ok" | "duplicate">;
  removeMember(communityId: string, userId: string): Promise<void>;
  messages(communityId: string): Promise<CommunityMessage[]>;
  /** Найновіші повідомлення в наданих спільнотах, нові першими. */
  recentMessages(communityIds: string[], limit: number): Promise<CommunityMessage[]>;
  addMessage(message: CommunityMessage): Promise<void>;
  getMessage(id: string): Promise<CommunityMessage | null>;
  firstNames(ids: string[]): Promise<Record<string, string>>;
  /** Перше фото кожної людини (id людини → id фото), якщо воно є. */
  firstPhotos(ids: string[]): Promise<Record<string, string>>;
}

export async function getCommunitiesStore(): Promise<CommunitiesStore> {
  if (supabaseConfigured) return (await import("./supabase-store")).supabaseCommunitiesStore();
  if (mockAuthEnabled) return (await import("./mock-store")).mockCommunitiesStore();
  throw new Error("Спільноти недоступні: немає ключів Supabase");
}
