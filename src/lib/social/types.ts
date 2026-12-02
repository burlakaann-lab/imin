import type { MessageExtras } from "@/lib/chat/types";

export type RequestStatus = "pending" | "accepted" | "declined" | "cancelled";

export type ChatRequest = {
  id: string;
  fromId: string;
  toId: string;
  message: string;
  status: RequestStatus;
  createdAt: string; // ISO
};

export type ChatMessage = {
  id: string;
  requestId: string;
  senderId: string;
  body: string;
  createdAt: string; // ISO
} & MessageExtras;

/** Те, що інші бачать про людину. Ніколи не містить дати народження, адреси чи контактів. */
export type PublicCard = {
  id: string;
  firstName: string;
  age: number;
  district: string | null;
  districts: string[];
  about: string | null;
  photoId: string | null;
  activities: string[];
  topics: string[];
  languages: string[];
};
