# Що налаштувати вручну

Без цього застосунок працює в dev/mock-режимі. Ключі в репозиторій не кладемо: вони йдуть у `.env.local` (локально) і в змінні проєкту Vercel.

- [ ] **GitHub:** створити приватний репозиторій `imin`, далі в папці проєкту:
  ```bash
  git remote add origin git@github.com:<твій-акаунт>/imin.git
  git push -u origin main
  ```
- [ ] **Vercel:** імпортувати репозиторій, додати змінні з `.env.example`.
- [ ] **Supabase:** новий проєкт, регіон EU (Frankfurt). Скопіювати URL і ключі в `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`.
- [ ] **База даних:** у проєкті Supabase відкрити SQL Editor і виконати файли з `supabase/migrations` по порядку, кожен окремо (зараз їх дев'ять, до `20261121100000_keep_payment_records.sql`). Або через Supabase CLI: `supabase db push`.
- [ ] **Auth у Supabase:** Authentication > Providers: ввімкнути Email (з підтвердженням пошти), Phone і Google. У Authentication > URL Configuration додати адресу сайту й `<адреса>/auth/callback` у Redirect URLs.
- [ ] **Google OAuth:** клієнт у Google Cloud Console, redirect URL з Supabase (Auth > Providers > Google).
- [ ] **SMS для телефонного входу:** Twilio Verify або інший провайдер, підключається в Supabase (Auth > Providers > Phone). У розробці використовуємо тестові номери Supabase.
- [ ] **Stripe:** лише тестові ключі в `STRIPE_SECRET_KEY`, `NEXT_PUBLIC_STRIPE_PUBLISHABLE_KEY`, `STRIPE_WEBHOOK_SECRET`.
- [ ] **VAPID для push:** `npx web-push generate-vapid-keys`, значення в `NEXT_PUBLIC_VAPID_PUBLIC_KEY` і `VAPID_PRIVATE_KEY`.
- [ ] **CRON_SECRET:** будь-який довгий випадковий рядок для запланованих задач.
- [ ] **Увімкнути підтвердження пошти** (Authentication > Providers > Email > Confirm email). У розробці воно вимкнене, перед справжніми користувачами його треба ввімкнути.
- [ ] **Адміністратор:** у `.env.local` і змінних Vercel `ADMIN_EMAILS=твоя-пошта`. Тоді відкривається `/admin`.
- [ ] **Планувальник:** `vercel.json` викликає `/api/cron/events` (застави й підписки) щодня о 03:00 UTC та `/api/cron/notifications` (нагадування й push) щодня о 08:00 UTC (після тихих годин у Варшаві, інакше листи-нагадування не надсилаються). Обидва потребують `CRON_SECRET`. Безкоштовний Vercel Hobby дозволяє крон лише раз на добу. Для щогодинного запуску (нагадування за 2 години, точні застави) або перейти на Pro і поставити `0 * * * *`, або безкоштовно викликати ці адреси щогодини зовнішнім планувальником (наприклад cron-job.org) із заголовком `Authorization: Bearer <CRON_SECRET>`.
- [ ] **Юридичні тексти:** дати юристу перевірити Умови, Конфіденційність і Cookie, вписати назву компанії й контакти, потім `NEXT_PUBLIC_LEGAL_DRAFT=false`.
- [ ] **Демо-дані:** `npm run seed` (мок) або `npm run seed:live` (справжній Supabase, демо-акаунти з випадковими паролями). Прибрати: `npm run seed:purge` / `seed:purge:live`. Перед справжнім запуском демо з бази прибрати.
- [ ] **Stripe:** підключити Stripe Elements для збереження картки й перевірити `StripeProvider` у тестовому режимі (зараз це не перевірено).
- [ ] **PWA:** працює лише на HTTPS (Vercel дає його). Service worker реєструється в production.
- [ ] **Листи адміну про скарги:** створити безкоштовний акаунт на resend.com, взяти API-ключ і додати у Vercel `RESEND_API_KEY` (і за потреби `MAIL_FROM`). Одержувачі беруться з `ADMIN_EMAILS`. Поки домен не підтверджений у Resend, лист можна надсилати лише на пошту власника акаунта Resend. Без ключа листи не йдуть, а скарги однаково видно в `/admin`.
- [ ] **Відновлення пароля:** лист надсилає сам Supabase. Стандартний поштовий сервіс Supabase має дуже малий ліміт (кілька листів на годину), тож для справжніх користувачів у Supabase (Authentication > SMTP Settings) підключи свій SMTP, наприклад Resend. Також адреса сайту має бути в Redirect URLs (див. вище).
