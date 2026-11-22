import { cache } from "react";
import { cookies } from "next/headers";
import { createSupabaseServerClient } from "@/lib/supabase/server";
import { MOCK_COOKIE, mockAuthEnabled, supabaseConfigured } from "./mode";
import type { CurrentUser } from "./types";

type MockUser = { email: string | null; phone: string | null };

export async function readMockUser(): Promise<MockUser | null> {
  const raw = (await cookies()).get(MOCK_COOKIE)?.value;
  if (!raw) return null;
  try {
    const parsed = JSON.parse(decodeURIComponent(raw)) as MockUser;
    return { email: parsed.email ?? null, phone: parsed.phone ?? null };
  } catch {
    return null;
  }
}

function mockId(user: MockUser) {
  return `mock-${(user.email ?? user.phone ?? "user").replace(/[^a-z0-9]/gi, "_")}`;
}

/** Один запит до бази автентифікації на один HTTP-запит, хоч її питають і layout, і сторінка. */
export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  if (supabaseConfigured) {
    const supabase = await createSupabaseServerClient();
    const { data } = await supabase.auth.getUser();
    const user = data.user;
    if (!user) return null;
    return {
      id: user.id,
      email: user.email ?? null,
      phone: user.phone || null,
      emailConfirmed: Boolean(user.email_confirmed_at),
      phoneConfirmed: Boolean(user.phone_confirmed_at),
      mock: false,
    };
  }
  if (mockAuthEnabled) {
    const mock = await readMockUser();
    if (!mock) return null;
    return {
      id: mockId(mock),
      email: mock.email,
      phone: mock.phone,
      emailConfirmed: Boolean(mock.email),
      phoneConfirmed: Boolean(mock.phone),
      mock: true,
    };
  }
  return null;
});
