# Архітектура Imin

Один застосунок Next.js (App Router) є і сайтом, і встановлюваним PWA. База одна (Supabase, регіон EU Франкфурт), тому логін на сайті працює і в PWA.

## Компоненти

```mermaid
flowchart LR
  U[Користувач: браузер або PWA] --> N[Next.js на Vercel]
  N --> SA[Supabase Auth]
  N --> DB[(Supabase Postgres + RLS)]
  N --> RT[Supabase Realtime: чат]
  N --> ST[Supabase Storage: фото]
  N --> PAY[PaymentsProvider]
  PAY --> STR[Stripe, тестовий режим]
  PAY --> MOCK[Mock-провайдер]
  CRON[Vercel Cron / Edge Function] --> N
  N --> WP[Web Push, VAPID]
  STR -- webhook --> N
```

## Схема даних (початок)

`cities`, `profiles` (locale, birth_date, gender, district, looking_for, style, verification, plan, founder_no), `profile_languages`, `profile_activities` (з рівнем), `profile_topics`, `availability`, `photos`, `match_requests`, `chats`, `messages`, `events`, `event_attendees`, `deposits`, `tickets`, `ledger`, `communities`, `community_members`, `notifications`, `push_subscriptions`, `reports`, `blocks`, `subscriptions`, `audit_log`, `app_config`.

Кожен користувач, подія і спільнота мають `city_id`. Видно лише Варшаву. У `events` є `is_online`, але в інтерфейсі він прихований. Row Level Security увімкнена на кожній таблиці.

## Схема входу

```mermaid
sequenceDiagram
  participant U as Користувач
  participant N as Next.js
  participant A as Supabase Auth
  U->>N: email+пароль, телефон OTP або Google
  N->>A: signIn / verifyOtp / OAuth
  A-->>N: сесія (cookie)
  N->>N: proxy.ts перевіряє сесію на захищених маршрутах
  N-->>U: перенаправлення в онбординг, якщо анкета не заповнена
```

Ідентичності зв'язуються за збігом email чи телефону. Вік 18+ перевіряється в онбордингу.

## Стани застави (free-зустріч, 20 зл)

```mermaid
stateDiagram-v2
  [*] --> card_saved: запис на подію далі ніж за 6 днів (SetupIntent)
  [*] --> held: запис за 6 днів або ближче (manual capture)
  card_saved --> held: cron ставить hold за T-6 днів
  held --> released: хост відмітив "був" / скасування ≥24 год / хост скасував подію
  held --> captured: хост відмітив "не був" / скасування пізніше 24 год
  held --> released: хост нічого не відмітив 48 год після події
  card_saved --> cancelled: скасування до холду
  released --> [*]
  captured --> [*]
  cancelled --> [*]
```

Hold у Stripe живе приблизно 7 днів, тому для далеких подій картку лише зберігаємо, а hold ставить запланована задача.

## Платні квитки

Оплата карткою при бронюванні (тестовий режим). Комісія платформи 15% записується в `ledger`. Повернення повне, якщо подію скасував хост або до початку лишається не менше 48 годин. Виплати хостам у Phase 2: поки лише показуємо їхній заробіток.

## Сповіщення

```mermaid
flowchart LR
  EV[Подія в застосунку] --> Q[(notifications queue)]
  Q --> W[Воркер: cron або Edge Function]
  W --> QH{Тиха година?}
  QH -- ні --> PUSH[Web Push]
  QH -- так --> WAIT[Відкласти до кінця тихих годин]
  W --> INBOX[In-app inbox]
```

Налаштування по типах і тихі години (за замовчуванням 22:00–08:00) читаються з профілю.

## Конфіг

Ціни й ліміти лежать в одному файлі `src/config/plans.ts` і дублюються в `app_config`, щоб їх можна було змінювати без коду.

## Застава на безкоштовних зустрічах

Утримання картки Stripe живе близько 7 днів, тому застава проходить окремі стани.

```mermaid
stateDiagram-v2
  [*] --> held: запис за 6 днів до початку або ближче (утримання одразу)
  [*] --> card_saved: запис раніше (зберігаємо лише картку)
  card_saved --> held: планувальник за 6 днів до початку
  card_saved --> failed: картка відхилила утримання, місце звільняється
  held --> released: організатор позначив присутнім
  held --> captured: організатор позначив відсутнім
  held --> released: учасник скасував за 24 год і раніше
  held --> captured: учасник скасував пізніше (це неявка)
  held --> released: організатор скасував подію (завжди)
  held --> released: 48 год після завершення, нічого не позначено
  released --> [*]
  captured --> [*]
  failed --> [*]
```

`card_saved` має ті самі виходи, що й `held`. Кінцеві стани (`released`, `captured`, `failed`) не змінюються, тому повторна дія не рухає гроші вдруге.

Платні події не мають застави: квиток списується під час запису, у `ledger` пишеться продаж із комісією 15%, а при поверненні дзеркальний запис зі знаком мінус. Застава, яку списали за неявку, лишається платформі (`deposit_captured`, комісія дорівнює сумі).

Планувальник `GET /api/cron/events` (заголовок `Authorization: Bearer CRON_SECRET`) викликається раз на годину: ставить утримання за 6 днів і звільняє застави без позначки через 48 годин. Адресу події й код check-in зберігають окремі таблиці з власними правилами доступу, щоб вони не потрапляли у відкритий список подій.

## Модулі (стан після M9)

Кожен домен має інтерфейс сховища, файлову мок-реалізацію (`.data/*.json`, лише для розробки) і Supabase-реалізацію: `profile`, `social` (запити й чат), `events`, `communities`, `plans`, `notifications`, `safety`. Чужі дані читаються на сервері через service role, а права перевіряють сервіси й дії; RLS у базі лишається другою лінією захисту.

- **Сповіщення:** `notify()` кладе запис у таблицю, воркер (`/api/cron/notifications`) відправляє push після тихих годин і створює нагадування про події.
- **Плани:** `effectivePlan` рахує план з `plan` і `premium_until`; номер засновника видає SQL-функція `claim_founder` під блокуванням.
- **Безпека:** блокування діє в обидва боки, призупинення (`suspended_at`) закриває дії, кожна дія адміна пишеться в `audit_log`.
- **Демо-дані:** `src/lib/seed/data.ts` (детермінована генерація) і `scripts/seed.mjs`.
