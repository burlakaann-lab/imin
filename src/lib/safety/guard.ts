import { redirect } from "next/navigation";
import type { CurrentUser } from "@/lib/auth/types";
import { getSafetyStore } from "./store";

export async function isSuspended(userId: string): Promise<boolean> {
  try {
    return await (await getSafetyStore()).isSuspended(userId);
  } catch {
    return false;
  }
}

/** Призупинений акаунт не може діяти: його веде на сторінку з поясненням. */
export async function requireActive(user: CurrentUser) {
  if (await isSuspended(user.id)) redirect("/suspended");
}
