import { createBrowserClient } from "@supabase/ssr";

/** Клієнт для браузера. Потрібен лише для Realtime: усі дані й дії йдуть через сервер. */
export function createSupabaseBrowserClient() {
  return createBrowserClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY!,
  );
}
