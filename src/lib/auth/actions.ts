"use server";

import { cookies, headers } from "next/headers";
import { redirect } from "next/navigation";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { MOCK_COOKIE, MOCK_OTP_CODE, mockAuthEnabled, supabaseConfigured } from "./mode";
import { readMockUser } from "./session";
import type { AuthState } from "./types";
import { emailSchema, normalizePhone, otpSchema, passwordSchema, safeNext } from "./validation";

const MOCK_COOKIE_OPTIONS = {
  path: "/",
  httpOnly: true,
  sameSite: "lax",
  maxAge: 60 * 60 * 24 * 7,
} as const;

async function setMockUser(user: { email: string | null; phone: string | null }) {
  (await cookies()).set(MOCK_COOKIE, encodeURIComponent(JSON.stringify(user)), MOCK_COOKIE_OPTIONS);
}

async function siteUrl() {
  if (process.env.NEXT_PUBLIC_SITE_URL) return process.env.NEXT_PUBLIC_SITE_URL.replace(/\/$/, "");
  const h = await headers();
  const host = h.get("x-forwarded-host") ?? h.get("host") ?? "localhost:3000";
  const proto = h.get("x-forwarded-proto") ?? (host.startsWith("localhost") ? "http" : "https");
  return `${proto}://${host}`;
}

function notAvailable(): AuthState | null {
  return supabaseConfigured || mockAuthEnabled ? null : { error: "notConfigured" };
}

/** Перекладає помилки Supabase на ключі повідомлень. */
function errorKey(error: { code?: string; message?: string }): string {
  const code = error.code ?? "";
  if (code === "invalid_credentials") return "invalidCredentials";
  if (code === "email_not_confirmed") return "emailNotConfirmed";
  if (code === "user_already_exists" || code === "email_exists") return "emailTaken";
  if (
    code === "over_request_rate_limit" ||
    code === "over_sms_send_rate_limit" ||
    code === "over_email_send_rate_limit"
  )
    return "rateLimited";
  if (code === "otp_expired" || code === "invalid_otp") return "wrongCode";
  if (code === "phone_exists") return "phoneTaken";
  return "generic";
}

export async function signInWithEmail(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const blocked = notAvailable();
  if (blocked) return blocked;
  const email = emailSchema.safeParse(formData.get("email"));
  const password = passwordSchema.safeParse(formData.get("password"));
  const typed = String(formData.get("email") ?? "");
  if (!email.success) return { error: "invalidEmail", email: typed };
  if (!password.success) return { error: "weakPassword", email: typed };

  if (supabaseConfigured) {
    const supabase = await createSupabaseServerClient();
    const { error } = await supabase.auth.signInWithPassword({
      email: email.data,
      password: password.data,
    });
    if (error) return { error: errorKey(error), email: typed };
  } else {
    await setMockUser({ email: email.data, phone: null });
  }
  redirect(safeNext(String(formData.get("next") ?? "")));
}

export async function signUpWithEmail(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const blocked = notAvailable();
  if (blocked) return blocked;
  const email = emailSchema.safeParse(formData.get("email"));
  const password = passwordSchema.safeParse(formData.get("password"));
  const typed = String(formData.get("email") ?? "");
  if (!email.success) return { error: "invalidEmail", email: typed };
  if (!password.success) return { error: "weakPassword", email: typed };
  if (formData.get("consent") !== "on") return { error: "consentRequired", email: typed };

  if (supabaseConfigured) {
    const supabase = await createSupabaseServerClient();
    const { data, error } = await supabase.auth.signUp({
      email: email.data,
      password: password.data,
      options: { emailRedirectTo: `${await siteUrl()}/auth/callback` },
    });
    if (error) return { error: errorKey(error), email: typed };
    // Якщо підтвердження пошти вимкнене, Supabase одразу дає сесію.
    if (data.session) redirect("/onboarding?registered=1");
    return { notice: "checkEmail", email: typed };
  }
  await setMockUser({ email: email.data, phone: null });
  redirect("/onboarding?registered=1");
}

export async function requestPhoneCode(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const blocked = notAvailable();
  if (blocked) return blocked;
  const typedPhone = String(formData.get("phone") ?? "");
  const phone = normalizePhone(typedPhone);
  if (!phone) return { error: "invalidPhone", phone: typedPhone };
  if (formData.get("consent") !== "on") return { error: "consentRequired", phone: typedPhone };

  if (supabaseConfigured) {
    const supabase = await createSupabaseServerClient();
    const { error } = await supabase.auth.signInWithOtp({ phone });
    if (error) return { error: errorKey(error) };
  }
  return { step: "code", phone };
}

export async function verifyPhoneCode(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const blocked = notAvailable();
  if (blocked) return blocked;
  const phone = normalizePhone(String(formData.get("phone") ?? ""));
  const code = otpSchema.safeParse(formData.get("code"));
  if (!phone) return { error: "invalidPhone" };
  if (!code.success) return { error: "wrongCode", step: "code", phone };

  if (supabaseConfigured) {
    const supabase = await createSupabaseServerClient();
    const { error } = await supabase.auth.verifyOtp({ phone, token: code.data, type: "sms" });
    if (error) return { error: errorKey(error), step: "code", phone };
  } else {
    if (code.data !== MOCK_OTP_CODE) return { error: "wrongCode", step: "code", phone };
    await setMockUser({ email: null, phone });
  }
  redirect(safeNext(String(formData.get("next") ?? "")));
}

export async function signInWithGoogle(formData: FormData) {
  if (supabaseConfigured) {
    const supabase = await createSupabaseServerClient();
    const next = safeNext(String(formData.get("next") ?? ""));
    const { data, error } = await supabase.auth.signInWithOAuth({
      provider: "google",
      options: { redirectTo: `${await siteUrl()}/auth/callback?next=${encodeURIComponent(next)}` },
    });
    if (error || !data.url) redirect("/login?error=generic");
    redirect(data.url);
  }
  if (mockAuthEnabled) {
    await setMockUser({ email: "demo@imin.local", phone: null });
    redirect("/");
  }
  redirect("/login?error=notConfigured");
}

export async function signOut() {
  if (supabaseConfigured) {
    const supabase = await createSupabaseServerClient();
    await supabase.auth.signOut();
  }
  (await cookies()).delete(MOCK_COOKIE);
  redirect("/login");
}

/** Прив'язка телефону до наявного акаунта (налаштування). */
export async function linkPhoneRequest(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const phone = normalizePhone(String(formData.get("phone") ?? ""));
  if (!phone) return { error: "invalidPhone" };

  if (supabaseConfigured) {
    const supabase = await createSupabaseServerClient();
    const { error } = await supabase.auth.updateUser({ phone });
    if (error) return { error: errorKey(error) };
  } else if (!mockAuthEnabled) {
    return { error: "notConfigured" };
  }
  return { step: "code", phone };
}

export async function linkPhoneVerify(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const phone = normalizePhone(String(formData.get("phone") ?? ""));
  const code = otpSchema.safeParse(formData.get("code"));
  if (!phone) return { error: "invalidPhone" };
  if (!code.success) return { error: "wrongCode", step: "code", phone };

  if (supabaseConfigured) {
    const supabase = await createSupabaseServerClient();
    const { error } = await supabase.auth.verifyOtp({
      phone,
      token: code.data,
      type: "phone_change",
    });
    if (error) return { error: errorKey(error), step: "code", phone };
  } else if (mockAuthEnabled) {
    if (code.data !== MOCK_OTP_CODE) return { error: "wrongCode", step: "code", phone };
    const current = await readMockUser();
    await setMockUser({ email: current?.email ?? null, phone });
  } else {
    return { error: "notConfigured" };
  }
  redirect("/settings");
}

/** Лист для відновлення пароля. Відповідь завжди однакова, щоб не показувати, чи існує така пошта. */
export async function requestPasswordReset(
  _prev: AuthState,
  formData: FormData,
): Promise<AuthState> {
  const blocked = notAvailable();
  if (blocked) return blocked;
  const typed = String(formData.get("email") ?? "");
  const email = emailSchema.safeParse(typed);
  if (!email.success) return { error: "invalidEmail", email: typed };

  if (supabaseConfigured) {
    const supabase = await createSupabaseServerClient();
    const { error } = await supabase.auth.resetPasswordForEmail(email.data, {
      redirectTo: `${await siteUrl()}/auth/callback?next=/reset-password`,
    });
    if (error && errorKey(error) === "rateLimited") return { error: "rateLimited", email: typed };
  }
  return { notice: "resetSent", email: typed };
}

/** Новий пароль після переходу за посиланням із листа (сесію вже створив /auth/callback). */
export async function updatePassword(_prev: AuthState, formData: FormData): Promise<AuthState> {
  const password = passwordSchema.safeParse(formData.get("password"));
  if (!password.success) return { error: "weakPassword" };
  if (formData.get("confirm") !== formData.get("password")) return { error: "passwordMismatch" };

  if (supabaseConfigured) {
    const supabase = await createSupabaseServerClient();
    const { error } = await supabase.auth.updateUser({ password: password.data });
    if (error) return { error: error.code === "same_password" ? "samePassword" : "generic" };
  } else if (!mockAuthEnabled) {
    return { error: "notConfigured" };
  }
  redirect("/?passwordChanged=1");
}
