// Додає розділи safety, admin, account, legal у messages/{en,pl,uk}.json.
import fs from "node:fs";

const L = {
  en: {
    auth: { termsLink: "Terms", privacyLink: "Privacy" },
    chat: {
      blockedByMe: "You blocked this person. You can’t exchange messages.",
      blockedChat: "This chat is closed.",
    },
    safety: {
      report: {
        user: "Report or block",
        event: "Report this event",
        community: "Report this community",
        message: "Report this message",
      },
      reason: "Reason",
      comment: "Details (optional)",
      send: "Send report",
      block: "Block this person",
      unblock: "Unblock",
      reported: "Thanks. We’ll review it.",
      blockedDone: "Blocked. You won’t see each other any more.",
      reasons: {
        spam: "Spam or ads",
        harassment: "Harassment or rudeness",
        fake: "Fake profile or scam",
        unsafe: "Feels unsafe",
        inappropriate: "Inappropriate content",
        other: "Something else",
      },
      errors: {
        invalid: "Something went wrong. Try again.",
        self: "You can’t report yourself.",
        tooLong: "The comment is too long.",
        limit: "You’ve sent a lot of reports today. Try again tomorrow.",
        duplicate: "You already reported this. We’re looking at it.",
      },
      suspended: {
        title: "Your account is paused",
        body: "We paused your account after a report. You can still export or delete your data.",
        settings: "Go to settings",
      },
      reminder: {
        text: "Meeting someone new? Choose a public place and tell a friend where you’ll be.",
        link: "Safety tips",
      },
      tips: {
        title: "Safety tips",
        intro: "Imin is for friendship. A few habits make every meetup easier.",
        public: {
          title: "Meet in public",
          body: "Pick a café, a sports hall or a busy park for the first meetup.",
        },
        friend: {
          title: "Tell a friend",
          body: "Share where you’re going and when you plan to be back.",
        },
        own: {
          title: "Get there on your own",
          body: "Travel separately so you can leave whenever you want.",
        },
        money: {
          title: "Never send money",
          body: "No one in Imin will ask you for money outside a paid event.",
        },
        report: {
          title: "Report anything odd",
          body: "Use Report on a profile, chat, event or community. Block anyone who makes you uncomfortable.",
        },
      },
    },
    admin: {
      title: "Admin",
      stats: "Overview",
      founders: "Founders",
      grossTotal: "Paid events, gross",
      commissionTotal: "Commission (15%)",
      openReports: "Open reports",
      reports: "Reports",
      noReports: "No open reports.",
      targets: { user: "Person", event: "Event", community: "Community", message: "Message" },
      reasons: {
        spam: "Spam",
        harassment: "Harassment",
        fake: "Fake or scam",
        unsafe: "Unsafe",
        inappropriate: "Inappropriate",
        other: "Other",
      },
      resolve: "Resolve",
      dismiss: "Dismiss",
      users: "People",
      search: "Search by name, email or id",
      find: "Find",
      suspended: "paused",
      suspend: "Pause",
      unsuspend: "Restore",
      events: "Events",
      communities: "Communities",
      remove: "Remove",
      seed: "starter",
      notificationLog: "Notification log",
      pushSent: "push sent",
      pushPending: "push pending",
      auditLog: "Admin actions",
    },
    account: {
      title: "Your data",
      exportHint: "Download everything we store about you as a file.",
      export: "Download my data",
      deleteTitle: "Delete my account",
      deleteHint:
        "This permanently removes your profile, photos, chats and notifications. Held deposits are returned by the usual rules. This can’t be undone.",
      deleteConfirm: "Type DELETE to confirm",
      deleteButton: "Delete my account permanently",
      terms: "Terms of Service",
      privacy: "Privacy Policy",
      errors: {
        confirm: "Type DELETE to confirm.",
        hostsEvents:
          "You host an upcoming event with guests. Cancel it first, then delete your account.",
        failed: "Could not delete the account. Try again.",
      },
    },
    legal: {
      draft: "DRAFT: needs legal review",
      updated: "Draft version, not legally binding.",
      banner: {
        label: "Cookies",
        text: "We only use cookies that the app needs to work: sign-in and language.",
        more: "Details",
        accept: "OK",
      },
      terms: {
        title: "Terms of Service",
        sections: [
          {
            title: "1. What Imin is",
            body: "Imin helps adults in Warsaw find friends and activity partners. It is not a dating service. Romantic or sexual solicitation is not allowed.",
          },
          {
            title: "2. Who can use it",
            body: "You must be 18 or older and provide true information. One person, one account.",
          },
          {
            title: "3. Your behaviour",
            body: "Be respectful. Harassment, spam, fake profiles, selling or asking for money outside paid events are not allowed and may lead to a paused account.",
          },
          {
            title: "4. Events and deposits",
            body: "Free events require a 20 PLN card deposit that is released when you attend or cancel in time, and charged if you don’t show up. Paid events charge the ticket price. Imin keeps a 15% commission on paid events.",
          },
          {
            title: "5. Premium",
            body: "Premium costs 29 PLN per month, renews monthly and can be cancelled at any time. Access continues until the end of the paid period.",
          },
          {
            title: "6. Liability",
            body: "Meetings happen between users. Take sensible precautions. Imin is not responsible for what happens at meetups, to the extent allowed by law.",
          },
          {
            title: "7. Changes and contact",
            body: "We may update these terms and will tell you about important changes. Contact: support@imin.example (placeholder).",
          },
        ],
      },
      privacy: {
        title: "Privacy Policy",
        sections: [
          {
            title: "1. Who we are",
            body: "The controller is the Imin operator (placeholder: company name, address, contact). This policy follows GDPR (EU) 2016/679.",
          },
          {
            title: "2. What we collect",
            body: "Account data (email or phone), profile answers, photos, requests and messages, event and payment status, notification settings, and technical data needed to run the service.",
          },
          {
            title: "3. Why and on what basis",
            body: "To provide the service (contract), to keep users safe and prevent abuse (legitimate interest), to send notifications you enabled (consent) and to meet legal duties.",
          },
          {
            title: "4. Who sees it",
            body: "Other users see only your public card: first name, age, district, photo, interests and languages. Never your birth date, email or phone. Service providers process data for us: hosting and database (Supabase, Vercel) and payments (Stripe).",
          },
          {
            title: "5. How long",
            body: "We keep data while your account exists. After you delete it, we remove your data, except what the law requires us to keep, such as payment records.",
          },
          {
            title: "6. Your rights",
            body: "You can access and download your data and delete your account in Settings. You can also ask us to correct or restrict processing, object to it, or complain to the Polish data protection authority (UODO).",
          },
          { title: "7. Children", body: "Imin is only for people aged 18 and over." },
        ],
      },
      cookies: {
        title: "Cookies",
        sections: [
          {
            title: "What we use",
            body: "Only strictly necessary storage: a sign-in session, your language choice and your answer to this notice. We don’t use advertising or tracking cookies.",
          },
          {
            title: "Your choice",
            body: "You can clear cookies in your browser. Signing in and the language choice will then be forgotten.",
          },
        ],
      },
    },
  },
  pl: {
    auth: { termsLink: "Regulamin", privacyLink: "Prywatność" },
    chat: {
      blockedByMe: "Zablokowano tę osobę. Nie możecie wymieniać wiadomości.",
      blockedChat: "Ten czat jest zamknięty.",
    },
    safety: {
      report: {
        user: "Zgłoś lub zablokuj",
        event: "Zgłoś to wydarzenie",
        community: "Zgłoś tę społeczność",
        message: "Zgłoś tę wiadomość",
      },
      reason: "Powód",
      comment: "Szczegóły (opcjonalnie)",
      send: "Wyślij zgłoszenie",
      block: "Zablokuj tę osobę",
      unblock: "Odblokuj",
      reported: "Dziękujemy. Sprawdzimy to.",
      blockedDone: "Zablokowano. Nie będziecie się już widzieć.",
      reasons: {
        spam: "Spam lub reklamy",
        harassment: "Nękanie lub chamstwo",
        fake: "Fałszywy profil lub oszustwo",
        unsafe: "Czuję się niebezpiecznie",
        inappropriate: "Nieodpowiednie treści",
        other: "Coś innego",
      },
      errors: {
        invalid: "Coś poszło nie tak. Spróbuj ponownie.",
        self: "Nie możesz zgłosić siebie.",
        tooLong: "Komentarz jest za długi.",
        limit: "Wysłano dziś dużo zgłoszeń. Spróbuj jutro.",
        duplicate: "Już to zgłoszono. Sprawdzamy.",
      },
      suspended: {
        title: "Twoje konto jest wstrzymane",
        body: "Wstrzymaliśmy konto po zgłoszeniu. Nadal możesz pobrać lub usunąć swoje dane.",
        settings: "Przejdź do ustawień",
      },
      reminder: {
        text: "Spotykasz kogoś nowego? Wybierz publiczne miejsce i powiedz znajomej osobie, gdzie będziesz.",
        link: "Zasady bezpieczeństwa",
      },
      tips: {
        title: "Zasady bezpieczeństwa",
        intro: "Imin służy do poznawania przyjaciół. Kilka nawyków ułatwia każde spotkanie.",
        public: {
          title: "Spotykaj się w publicznych miejscach",
          body: "Na pierwsze spotkanie wybierz kawiarnię, halę sportową lub ruchliwy park.",
        },
        friend: {
          title: "Powiedz komuś bliskiemu",
          body: "Podaj, dokąd idziesz i kiedy planujesz wrócić.",
        },
        own: { title: "Dojedź sam(a)", body: "Podróżuj osobno, żeby móc wyjść, kiedy chcesz." },
        money: {
          title: "Nigdy nie wysyłaj pieniędzy",
          body: "Nikt w Imin nie poprosi Cię o pieniądze poza płatnym wydarzeniem.",
        },
        report: {
          title: "Zgłaszaj wszystko, co dziwne",
          body: "Użyj Zgłoś przy profilu, czacie, wydarzeniu lub społeczności. Zablokuj każdego, kto Cię krępuje.",
        },
      },
    },
    admin: {
      title: "Admin",
      stats: "Przegląd",
      founders: "Założyciele",
      grossTotal: "Wydarzenia płatne, brutto",
      commissionTotal: "Prowizja (15%)",
      openReports: "Otwarte zgłoszenia",
      reports: "Zgłoszenia",
      noReports: "Brak otwartych zgłoszeń.",
      targets: {
        user: "Osoba",
        event: "Wydarzenie",
        community: "Społeczność",
        message: "Wiadomość",
      },
      reasons: {
        spam: "Spam",
        harassment: "Nękanie",
        fake: "Fałszywe lub oszustwo",
        unsafe: "Niebezpieczne",
        inappropriate: "Nieodpowiednie",
        other: "Inne",
      },
      resolve: "Rozwiąż",
      dismiss: "Odrzuć",
      users: "Osoby",
      search: "Szukaj po imieniu, e-mailu lub id",
      find: "Szukaj",
      suspended: "wstrzymane",
      suspend: "Wstrzymaj",
      unsuspend: "Przywróć",
      events: "Wydarzenia",
      communities: "Społeczności",
      remove: "Usuń",
      seed: "startowa",
      notificationLog: "Dziennik powiadomień",
      pushSent: "push wysłany",
      pushPending: "push oczekuje",
      auditLog: "Działania administratorów",
    },
    account: {
      title: "Twoje dane",
      exportHint: "Pobierz plik ze wszystkim, co o Tobie przechowujemy.",
      export: "Pobierz moje dane",
      deleteTitle: "Usuń moje konto",
      deleteHint:
        "To trwale usuwa Twój profil, zdjęcia, czaty i powiadomienia. Kaucje zostaną zwrócone według zwykłych zasad. Tego nie da się cofnąć.",
      deleteConfirm: "Wpisz DELETE, aby potwierdzić",
      deleteButton: "Usuń moje konto na stałe",
      terms: "Regulamin",
      privacy: "Polityka prywatności",
      errors: {
        confirm: "Wpisz DELETE, aby potwierdzić.",
        hostsEvents:
          "Organizujesz nadchodzące wydarzenie z gośćmi. Najpierw je anuluj, potem usuń konto.",
        failed: "Nie udało się usunąć konta. Spróbuj ponownie.",
      },
    },
    legal: {
      draft: "WERSJA ROBOCZA: wymaga przeglądu prawnego",
      updated: "Wersja robocza, nie jest wiążąca prawnie.",
      banner: {
        label: "Pliki cookie",
        text: "Używamy tylko plików cookie potrzebnych do działania aplikacji: logowanie i język.",
        more: "Szczegóły",
        accept: "OK",
      },
      terms: {
        title: "Regulamin",
        sections: [
          {
            title: "1. Czym jest Imin",
            body: "Imin pomaga dorosłym osobom w Warszawie znajdować przyjaciół i partnerów do aktywności. To nie jest serwis randkowy. Zachowania o charakterze romantycznym lub seksualnym są zakazane.",
          },
          {
            title: "2. Kto może korzystać",
            body: "Musisz mieć ukończone 18 lat i podawać prawdziwe dane. Jedna osoba, jedno konto.",
          },
          {
            title: "3. Twoje zachowanie",
            body: "Szanuj innych. Nękanie, spam, fałszywe profile oraz sprzedaż lub prośby o pieniądze poza płatnymi wydarzeniami są zabronione i mogą skutkować wstrzymaniem konta.",
          },
          {
            title: "4. Wydarzenia i kaucje",
            body: "Wydarzenia bezpłatne wymagają kaucji 20 zł z karty, zwalnianej po obecności lub terminowej rezygnacji, a pobieranej przy nieobecności. Wydarzenia płatne pobierają cenę biletu. Imin pobiera 15% prowizji od wydarzeń płatnych.",
          },
          {
            title: "5. Premium",
            body: "Premium kosztuje 29 zł miesięcznie, odnawia się co miesiąc i można je anulować w każdej chwili. Dostęp trwa do końca opłaconego okresu.",
          },
          {
            title: "6. Odpowiedzialność",
            body: "Spotkania odbywają się między użytkownikami. Zachowaj rozsądne środki ostrożności. W granicach prawa Imin nie odpowiada za to, co dzieje się podczas spotkań.",
          },
          {
            title: "7. Zmiany i kontakt",
            body: "Możemy zmieniać regulamin i poinformujemy o ważnych zmianach. Kontakt: support@imin.example (tymczasowy).",
          },
        ],
      },
      privacy: {
        title: "Polityka prywatności",
        sections: [
          {
            title: "1. Kim jesteśmy",
            body: "Administratorem jest operator Imin (do uzupełnienia: nazwa firmy, adres, kontakt). Polityka opiera się na RODO (UE) 2016/679.",
          },
          {
            title: "2. Co zbieramy",
            body: "Dane konta (e-mail lub telefon), odpowiedzi w profilu, zdjęcia, prośby i wiadomości, status wydarzeń i płatności, ustawienia powiadomień oraz dane techniczne potrzebne do działania usługi.",
          },
          {
            title: "3. Po co i na jakiej podstawie",
            body: "Aby świadczyć usługę (umowa), dbać o bezpieczeństwo i zapobiegać nadużyciom (uzasadniony interes), wysyłać powiadomienia, które włączasz (zgoda) oraz wypełniać obowiązki prawne.",
          },
          {
            title: "4. Kto to widzi",
            body: "Inni użytkownicy widzą tylko publiczną kartę: imię, wiek, dzielnicę, zdjęcie, zainteresowania i języki. Nigdy daty urodzenia, e-maila ani telefonu. Dane przetwarzają dla nas dostawcy: hosting i baza (Supabase, Vercel) oraz płatności (Stripe).",
          },
          {
            title: "5. Jak długo",
            body: "Dane przechowujemy, dopóki istnieje konto. Po jego usunięciu kasujemy dane, poza tymi, które prawo każe zachować, np. rejestrami płatności.",
          },
          {
            title: "6. Twoje prawa",
            body: "W Ustawieniach możesz pobrać swoje dane i usunąć konto. Możesz też żądać sprostowania lub ograniczenia przetwarzania, sprzeciwić się mu albo złożyć skargę do Prezesa UODO.",
          },
          { title: "7. Dzieci", body: "Imin jest tylko dla osób w wieku 18 lat i więcej." },
        ],
      },
      cookies: {
        title: "Pliki cookie",
        sections: [
          {
            title: "Czego używamy",
            body: "Tylko niezbędnych danych: sesji logowania, wyboru języka i odpowiedzi na to powiadomienie. Nie używamy reklamowych ani śledzących plików cookie.",
          },
          {
            title: "Twój wybór",
            body: "Możesz wyczyścić pliki cookie w przeglądarce. Logowanie i wybór języka zostaną wtedy zapomniane.",
          },
        ],
      },
    },
  },
  uk: {
    auth: { termsLink: "Умови", privacyLink: "Конфіденційність" },
    chat: {
      blockedByMe: "Ти заблокував(ла) цю людину. Обмінюватись повідомленнями не можна.",
      blockedChat: "Цей чат закритий.",
    },
    safety: {
      report: {
        user: "Поскаржитись або заблокувати",
        event: "Поскаржитись на подію",
        community: "Поскаржитись на спільноту",
        message: "Поскаржитись на повідомлення",
      },
      reason: "Причина",
      comment: "Деталі (необов’язково)",
      send: "Надіслати скаргу",
      block: "Заблокувати цю людину",
      unblock: "Розблокувати",
      reported: "Дякуємо. Ми перевіримо.",
      blockedDone: "Заблоковано. Ви більше не бачитимете одне одного.",
      reasons: {
        spam: "Спам або реклама",
        harassment: "Переслідування чи грубість",
        fake: "Фальшивий профіль або шахрайство",
        unsafe: "Почуваюсь небезпечно",
        inappropriate: "Недоречний вміст",
        other: "Щось інше",
      },
      errors: {
        invalid: "Щось пішло не так. Спробуй ще раз.",
        self: "Не можна поскаржитись на себе.",
        tooLong: "Коментар задовгий.",
        limit: "Сьогодні вже багато скарг. Спробуй завтра.",
        duplicate: "Ти вже скаржився(лась). Ми розглядаємо.",
      },
      suspended: {
        title: "Твій акаунт призупинено",
        body: "Ми призупинили акаунт після скарги. Ти все ще можеш завантажити чи видалити свої дані.",
        settings: "До налаштувань",
      },
      reminder: {
        text: "Зустрічаєшся з новою людиною? Обери публічне місце й скажи другові, де ти будеш.",
        link: "Поради з безпеки",
      },
      tips: {
        title: "Поради з безпеки",
        intro: "Imin для дружби. Кілька звичок роблять кожну зустріч спокійнішою.",
        public: {
          title: "Зустрічайтесь у публічних місцях",
          body: "Для першої зустрічі обери кав’ярню, спортзал чи людний парк.",
        },
        friend: {
          title: "Скажи комусь із близьких",
          body: "Напиши, куди йдеш і коли плануєш повернутись.",
        },
        own: { title: "Добирайся сам(а)", body: "Їдь окремо, щоб могти піти, коли захочеш." },
        money: {
          title: "Ніколи не надсилай гроші",
          body: "Ніхто в Imin не проситиме в тебе гроші поза платною подією.",
        },
        report: {
          title: "Скаржся на все дивне",
          body: "Користуйся кнопкою «Поскаржитись» на профілі, чаті, події чи спільноті. Блокуй кожного, з ким некомфортно.",
        },
      },
    },
    admin: {
      title: "Адмін",
      stats: "Огляд",
      founders: "Засновники",
      grossTotal: "Платні події, брутто",
      commissionTotal: "Комісія (15%)",
      openReports: "Відкриті скарги",
      reports: "Скарги",
      noReports: "Відкритих скарг немає.",
      targets: { user: "Людина", event: "Подія", community: "Спільнота", message: "Повідомлення" },
      reasons: {
        spam: "Спам",
        harassment: "Переслідування",
        fake: "Фальшивка чи шахрайство",
        unsafe: "Небезпечно",
        inappropriate: "Недоречно",
        other: "Інше",
      },
      resolve: "Вирішено",
      dismiss: "Відхилити",
      users: "Люди",
      search: "Пошук за іменем, поштою чи id",
      find: "Знайти",
      suspended: "призупинено",
      suspend: "Призупинити",
      unsuspend: "Відновити",
      events: "Події",
      communities: "Спільноти",
      remove: "Прибрати",
      seed: "стартова",
      notificationLog: "Журнал сповіщень",
      pushSent: "push надіслано",
      pushPending: "push очікує",
      auditLog: "Дії адміністраторів",
    },
    account: {
      title: "Твої дані",
      exportHint: "Завантаж файл з усім, що ми про тебе зберігаємо.",
      export: "Завантажити мої дані",
      deleteTitle: "Видалити мій акаунт",
      deleteHint:
        "Це назавжди прибере твій профіль, фото, чати й сповіщення. Застави повернуться за звичайними правилами. Скасувати не можна.",
      deleteConfirm: "Введи DELETE для підтвердження",
      deleteButton: "Видалити акаунт назавжди",
      terms: "Умови користування",
      privacy: "Політика конфіденційності",
      errors: {
        confirm: "Введи DELETE для підтвердження.",
        hostsEvents:
          "Ти організовуєш майбутню подію з гістьми. Спершу скасуй її, потім видаляй акаунт.",
        failed: "Не вдалося видалити акаунт. Спробуй ще раз.",
      },
    },
    legal: {
      draft: "ЧЕРНЕТКА: потрібна перевірка юриста",
      updated: "Чернетка, юридичної сили не має.",
      banner: {
        label: "Cookie",
        text: "Ми використовуємо лише cookie, потрібні для роботи застосунку: вхід і мова.",
        more: "Докладніше",
        accept: "Гаразд",
      },
      terms: {
        title: "Умови користування",
        sections: [
          {
            title: "1. Що таке Imin",
            body: "Imin допомагає дорослим у Варшаві знаходити друзів і партнерів для занять. Це не сервіс знайомств. Романтичні чи сексуальні пропозиції заборонені.",
          },
          {
            title: "2. Хто може користуватись",
            body: "Тобі має бути 18 або більше, а дані правдивими. Одна людина, один акаунт.",
          },
          {
            title: "3. Твоя поведінка",
            body: "Поважай інших. Переслідування, спам, фальшиві профілі, продаж чи прохання про гроші поза платними подіями заборонені й можуть призвести до призупинення акаунта.",
          },
          {
            title: "4. Події та застави",
            body: "Безкоштовні події потребують застави 20 zł на картці: її знімають, якщо ти прийшов(ла) або вчасно скасував(ла), і списують, якщо не з’явився(лась). Платні події стягують ціну квитка. Imin утримує 15% комісії з платних подій.",
          },
          {
            title: "5. Premium",
            body: "Premium коштує 29 zł на місяць, поновлюється щомісяця й скасовується будь-коли. Доступ триває до кінця оплаченого періоду.",
          },
          {
            title: "6. Відповідальність",
            body: "Зустрічі відбуваються між користувачами. Дотримуйся розумної обережності. У межах закону Imin не відповідає за те, що відбувається на зустрічах.",
          },
          {
            title: "7. Зміни й контакти",
            body: "Ми можемо змінювати умови й повідомлятимемо про важливі зміни. Контакт: support@imin.example (тимчасовий).",
          },
        ],
      },
      privacy: {
        title: "Політика конфіденційності",
        sections: [
          {
            title: "1. Хто ми",
            body: "Контролер даних це оператор Imin (заповнити: назва компанії, адреса, контакт). Політика базується на GDPR (ЄС) 2016/679.",
          },
          {
            title: "2. Що ми збираємо",
            body: "Дані акаунта (пошта чи телефон), відповіді в профілі, фото, запити й повідомлення, статус подій і платежів, налаштування сповіщень і технічні дані, потрібні для роботи сервісу.",
          },
          {
            title: "3. Навіщо й на якій підставі",
            body: "Щоб надавати сервіс (договір), дбати про безпеку й запобігати зловживанням (законний інтерес), надсилати сповіщення, які ти ввімкнув(ла) (згода), і виконувати вимоги закону.",
          },
          {
            title: "4. Хто це бачить",
            body: "Інші користувачі бачать лише публічну картку: ім’я, вік, район, фото, інтереси й мови. Ніколи дату народження, пошту чи телефон. Дані для нас обробляють постачальники: хостинг і база (Supabase, Vercel) та платежі (Stripe).",
          },
          {
            title: "5. Як довго",
            body: "Ми зберігаємо дані, поки існує акаунт. Після видалення прибираємо їх, окрім того, що закон вимагає зберігати, наприклад платіжних записів.",
          },
          {
            title: "6. Твої права",
            body: "У налаштуваннях можна завантажити свої дані й видалити акаунт. Також можна вимагати виправлення чи обмеження обробки, заперечити проти неї або поскаржитись до польського органу захисту даних (UODO).",
          },
          { title: "7. Діти", body: "Imin лише для людей від 18 років." },
        ],
      },
      cookies: {
        title: "Cookie",
        sections: [
          {
            title: "Що ми використовуємо",
            body: "Лише необхідне сховище: сесію входу, вибір мови й твою відповідь на це повідомлення. Рекламних чи стежних cookie ми не використовуємо.",
          },
          {
            title: "Твій вибір",
            body: "Cookie можна очистити в браузері. Тоді вхід і вибір мови буде забуто.",
          },
        ],
      },
    },
  },
};

for (const [lang, d] of Object.entries(L)) {
  const file = `messages/${lang}.json`;
  const json = JSON.parse(fs.readFileSync(file, "utf8"));
  Object.assign(json.auth, d.auth);
  Object.assign(json.chat, d.chat);
  json.safety = d.safety;
  json.admin = d.admin;
  json.account = d.account;
  json.legal = d.legal;
  fs.writeFileSync(file, JSON.stringify(json, null, 2) + "\n");
}
console.log("ok");
