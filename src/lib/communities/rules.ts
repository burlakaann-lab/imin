import { z } from "zod";
import { ACTIVITIES, LANGUAGE_CODES } from "@/config/taxonomy";
import type { Member } from "./types";

export const COMMUNITY_MESSAGE_MAX = 1000;

export const communityInputSchema = z.object({
  name: z.string().trim().min(3).max(60),
  description: z.string().trim().min(10).max(500),
  activity: z
    .union([z.enum(ACTIVITIES as [string, ...string[]]), z.literal("")])
    .transform((v) => v || null),
  language: z.enum(LANGUAGE_CODES as unknown as [string, ...string[]]),
});

export const roleOf = (members: Member[], userId: string) =>
  members.find((m) => m.userId === userId)?.role ?? null;
export const isMember = (members: Member[], userId: string) => roleOf(members, userId) !== null;
export const isAdmin = (members: Member[], userId: string) => roleOf(members, userId) === "admin";

/** Адмін видаляє учасників, але не себе й не інших адмінів. */
export function canRemoveMember(members: Member[], actorId: string, targetId: string): boolean {
  if (actorId === targetId || !isAdmin(members, actorId)) return false;
  return roleOf(members, targetId) === "member";
}

/** Вийти може учасник. Адмін ні: без нього спільнота лишилася б без керування. */
export const canLeave = (members: Member[], userId: string) => roleOf(members, userId) === "member";
