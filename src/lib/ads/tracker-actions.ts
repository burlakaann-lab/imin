"use server";

import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import {
  TRACKER_COOKIE,
  TRACKER_COOKIE_MAX_AGE,
  trackerCredentialsOk,
  trackerToken,
} from "./tracker-auth";

export type TrackerLoginState = { error?: "wrong"; login?: string } | null;

export async function trackerLoginAction(
  _prev: TrackerLoginState,
  formData: FormData,
): Promise<TrackerLoginState> {
  const login = String(formData.get("login") ?? "");
  const ok = trackerCredentialsOk(login, String(formData.get("password") ?? ""));
  const token = ok ? await trackerToken() : null;
  if (!token) {
    // Невелика пауза ускладнює підбір пароля.
    await new Promise((r) => setTimeout(r, 1000));
    return { error: "wrong", login };
  }
  (await cookies()).set(TRACKER_COOKIE, token, {
    path: "/",
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: TRACKER_COOKIE_MAX_AGE,
  });
  redirect("/tracker");
}

export async function trackerLogoutAction() {
  (await cookies()).delete(TRACKER_COOKIE);
  redirect("/tracker/login");
}
