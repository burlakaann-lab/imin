import { createClient } from "@supabase/supabase-js";

/**
 * Клієнт із service role обходить RLS. Використовуємо лише на сервері й лише там,
 * де потрібні дані інших людей (підбір, фото), і завжди віддаємо назовні відфільтровані поля.
 */
export function createSupabaseAdminClient() {
  const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!key) throw new Error("SUPABASE_SERVICE_ROLE_KEY не задано");
  return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, key, {
    auth: { persistSession: false, autoRefreshToken: false },
  });
}
