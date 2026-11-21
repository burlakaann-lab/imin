# Що налаштувати вручну

Без цього застосунок працює в dev/mock-режимі. Ключі в репозиторій не кладемо: вони йдуть у `.env.local` (локально) і в змінні проєкту Vercel.

- [ ] **GitHub:** створити приватний репозиторій `imin`, далі в папці проєкту:
  ```bash
  git remote add origin git@github.com:<твій-акаунт>/imin.git
  git push -u origin main
  ```
- [ ] **Vercel:** імпортувати репозиторій, додати змінні з `.env.example`.
- [ ] **Supabase:** новий проєкт, регіон EU (Frankfurt). Скопіювати URL і ключі в `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`.
- [ ] **База даних:** у проєкті Supabase відкрити SQL Editor і виконати файли з `supabase/migrations` по порядку (зараз один: `20261121000000_init_profiles.sql`). Або через Supabase CLI: `supabase db push`.
- [ ] **Auth у Supabase:** Authentication > Providers: ввімкнути Email (з підтвердженням пошти), Phone і Google. У Authentication > URL Configuration додати адресу сайту й `<адреса>/auth/callback` у Redirect URLs.
- [ ] **Google OAuth:** клієнт у Google Cloud Console, redirect URL з Supabase (Auth > Providers > Google).
- [ ] **SMS для телефонного входу:** Twilio Verify або інший провайдер, підключається в Supabase (Auth > Providers > Phone). У розробці використовуємо тестові номери Supabase.
- [ ] **Stripe:** лише тестові ключі в `STRIPE_SECRET_KEY`, `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY`, `STRIPE_WEBHOOK_SECRET`.
- [ ] **VAPID для push:** `npx web-push generate-vapid-keys`, значення в `NEXT_PUBLIC_VAPID_PUBLIC_KEY` і `VAPID_PRIVATE_KEY`.
- [ ] **CRON_SECRET:** будь-який довгий випадковий рядок для запланованих задач.
