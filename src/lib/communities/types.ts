import type { Activity } from "@/config/taxonomy";
import type { MessageExtras } from "@/lib/chat/types";

export type Community = {
  id: string;
  name: string;
  description: string;
  activity: Activity | null;
  language: string;
  createdBy: string | null; // null для стартових спільнот
  isSeed: boolean;
  /** Закріплена спільнота стоїть першою у списку. */
  isPinned?: boolean;
  createdAt: string;
};

export type MemberRole = "admin" | "member";

export type Member = { communityId: string; userId: string; role: MemberRole; joinedAt: string };

export type CommunityMessage = {
  id: string;
  communityId: string;
  senderId: string;
  body: string;
  createdAt: string;
} & MessageExtras;
