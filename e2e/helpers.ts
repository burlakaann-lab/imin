import { createClient } from "@supabase/supabase-js";

const created: string[] = [];

/** У живому режимі (E2E_LIVE=1) створює підтвердженого користувача. У мок-режимі нічого не робить. */
export async function ensureUser(email: string, password = "password123") {
  if (!process.env.E2E_LIVE) return;
  const admin = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    {
      auth: { persistSession: false },
    },
  );
  const { data, error } = await admin.auth.admin.createUser({
    email,
    password,
    email_confirm: true,
  });
  if (error) throw error;
  created.push(data.user.id);
}

export async function removeCreatedUsers() {
  if (!process.env.E2E_LIVE || created.length === 0) return;
  const admin = createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    {
      auth: { persistSession: false },
    },
  );
  for (const id of created.splice(0)) {
    const { data } = await admin.storage.from("profile-photos").list(id);
    if (data?.length)
      await admin.storage.from("profile-photos").remove(data.map((f) => `${id}/${f.name}`));
    await admin.auth.admin.deleteUser(id);
  }
}
