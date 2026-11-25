// Одноразово додає тексти квіз-воронки (розділ `quiz`) у messages/*.json.
import { readFileSync, writeFileSync } from "node:fs";

const uk = {
  meta: {
    title: "Знайди своїх людей у Варшаві | Imin",
    description:
      "Короткий квіз і 3 місяці Premium безкоштовно, без картки. Знаходь людей за інтересами у Варшаві.",
  },
  back: "Назад",
  next: "Далі",
  multiHint: "Можна обрати кілька",
  progress: "Питання {current} із {total}",
  intro: {
    badge: "Варшава · 1 хвилина",
    title: "Чи є з ким піти, коли хочеться кудись піти?",
    text: "Дев'ять коротких питань про твої вечори у Варшаві. Наприкінці покажемо, що з цим можна зробити.",
    start: "Почати",
    time: "Займе близько хвилини. Без реєстрації.",
  },
  q: {
    time: {
      title: "Як давно ти у Варшаві?",
      options: { m3: "До 3 місяців", m12: "3–12 місяців", y3: "1–3 роки", y3plus: "Понад 3 роки" },
    },
    wanted: {
      title:
        "Чи траплялось, що хотілося кудись піти (концерт, кіно, падел, кава), але не було з ким?",
      options: {
        often: "Так, майже щотижня",
        sometimes: "Так, раз-два на місяць",
        rare: "Рідко",
        never: "Ні, завжди є компанія",
      },
    },
    result: {
      title: "Чим це зазвичай закінчувалось?",
      options: {
        home: "Лишився(лась) вдома, і вечір пропав",
        alone: "Пішов(ла) сам(а), але без настрою",
        cancel: "Скасував(ла) плани",
        found: "Компанію знайшов(ла), але довго шукав(ла)",
      },
    },
    blockers: {
      title: "Що найбільше заважає знайти компанію?",
      options: {
        time: "Нема часу все організовувати",
        nobody: "Не знаю нових людей",
        shy: "Соромно писати першим",
        events: "Мало цікавих подій",
        trust: "Не довіряю незнайомцям",
        language: "Мовний бар'єр",
      },
    },
    coffee: {
      title: "Скільки людей у Варшаві ти можеш покликати на каву сьогодні ввечері?",
      options: { zero: "Нікого", few: "1–2", some: "3–5", many: "Більше п'яти" },
    },
    match: {
      title: "Було б круто знаходити людей за інтересами, а не випадково?",
      options: { very: "Так, дуже", rather: "Скоріше так", dontcare: "Мені байдуже" },
    },
    interests: {
      title: "На які зустрічі ти б ходив(ла)?",
      options: {
        sport: "Спорт: падел, теніс, біг",
        language: "Мовна практика",
        coffee: "Кава й розмова",
        games: "Настолки й квізи",
        workshop: "Майстер-класи",
        concert: "Концерти й кіно",
        walk: "Прогулянки",
      },
    },
    group: {
      title: "Який формат тобі комфортний?",
      options: { one: "Один на один", small: "Група 3–5 людей", big: "Більша компанія, 6–10" },
    },
    safety: {
      title: "Що б додало тобі довіри до незнайомих людей?",
      options: {
        verified: "Підтверджені профілі",
        public: "Зустрічі в публічних місцях",
        reviews: "Відгуки після зустрічей",
        women: "Групи лише для жінок",
      },
    },
  },
  insight: {
    survey: {
      title: "Це знайомо багатьом",
      text: "11 із 13 людей, яких ми опитали у Варшаві, хоч раз хотіли кудись піти, але не було з ким.",
      source: "Наше інтерв'ю з 13 мешканцями Варшави. Вибірка мала, але картина чітка.",
    },
    plan: {
      title: "Друзі не з'являються самі",
      text: "Потрібні спільні заняття й регулярність. 11 із 13 опитаних готові ходити на 2–3 зустрічі на місяць і повернутись уже за тиждень, якщо перша сподобалась.",
      source: "Наше інтерв'ю з 13 мешканцями Варшави.",
    },
  },
  mirror: {
    title: "Ось що ми почули",
    evenings: "≈ {count} вечорів на рік",
    eveningsText:
      "стільки вечорів ти можеш проводити не вдома, а з людьми, якщо знайдеш свою компанію.",
    none: "У тебе все добре з компанією",
    noneText: "Тоді Imin допоможе знайти нових людей за інтересами й розширити коло.",
    solves: "Ось як Imin закриває те, що тобі заважає:",
    pain: {
      nobody: "Не знаю нових людей",
      shy: "Соромно писати першим",
      time: "Нема часу все організовувати",
      events: "Мало цікавих подій",
      trust: "Не довіряю незнайомцям",
      language: "Мовний бар'єр",
    },
    fix: {
      nobody: "Підбір за інтересами, мовою й віком: ти бачиш людей, яким справді є що сказати.",
      shy: "Пишеш лише тим, кому підходиш, і з готової зустрічі. Першим кроком може бути просто «я в ділі».",
      time: "Готові події поруч: обираєш і приєднуєшся в один дотик. Організовувати нічого не треба.",
      events: "Події й спільноти у Варшаві за твоїми інтересами, плюс нові щотижня.",
      trust:
        "Підтверджені контакти, перевірені організатори, відгуки після зустрічей, публічні місця.",
      language: "Бачиш мови зустрічі й спільні мови з кожною людиною ще до знайомства.",
    },
    interests: "Твої інтереси",
    question: "Хочеш, щоб наступний вільний вечір був з людьми?",
    cta: "Так, показати як",
  },
  offer: {
    spots: "Спеціальна пропозиція · залишилось {left} з {limit} місць",
    title: "{months} місяці Premium у подарунок",
    titleSoldOut: "Premium для кожного, хто хоче більше",
    priceLabel: "Було {old} зл, тепер 0 зл за {months} місяці",
    forMonths: "за {months} міс.",
    soldOutText:
      "Місця за акцією закінчились. Premium коштує {price} зл на місяць, а безкоштовний план лишається з обмеженнями.",
    perks: {
      events: "Необмежено безкоштовних подій щомісяця",
      requests: "До 5 активних запитів одночасно",
      matches: "До 100 збігів на день",
      filters: "Розширені фільтри й пріоритетне розміщення",
    },
    noCard: "Без картки. Лише реєстрація, і доступ відкривається одразу.",
    cta: "Отримати {months} місяці безкоштовно",
    ctaSignedIn: "Забрати пропозицію",
    ctaSignUp: "Створити акаунт",
    fine: "Через {months} місяці Premium вимикається сам, нічого не списується: у тебе лишається безкоштовний план.",
    login: "Вже є акаунт? Увійти",
  },
};

const en = {
  meta: {
    title: "Find your people in Warsaw | Imin",
    description:
      "A short quiz and 3 months of Premium free, no card needed. Find people in Warsaw by shared interests.",
  },
  back: "Back",
  next: "Next",
  multiHint: "You can pick several",
  progress: "Question {current} of {total}",
  intro: {
    badge: "Warsaw · 1 minute",
    title: "Got someone to go with when you want to go out?",
    text: "Nine short questions about your evenings in Warsaw. At the end we’ll show what you can do about it.",
    start: "Start",
    time: "Takes about a minute. No sign-up needed.",
  },
  q: {
    time: {
      title: "How long have you been in Warsaw?",
      options: {
        m3: "Under 3 months",
        m12: "3–12 months",
        y3: "1–3 years",
        y3plus: "Over 3 years",
      },
    },
    wanted: {
      title:
        "Has it happened that you wanted to go somewhere (a concert, cinema, padel, coffee) but had no one to go with?",
      options: {
        often: "Yes, almost every week",
        sometimes: "Yes, once or twice a month",
        rare: "Rarely",
        never: "No, I always have company",
      },
    },
    result: {
      title: "How did it usually end?",
      options: {
        home: "I stayed home and the evening was lost",
        alone: "I went alone, but it wasn’t the same",
        cancel: "I cancelled my plans",
        found: "I found company, but it took a while",
      },
    },
    blockers: {
      title: "What gets in the way of finding company the most?",
      options: {
        time: "No time to organise everything",
        nobody: "I don’t know new people",
        shy: "I’m shy to message first",
        events: "Not enough interesting events",
        trust: "I don’t trust strangers",
        language: "Language barrier",
      },
    },
    coffee: {
      title: "How many people in Warsaw could you invite for coffee tonight?",
      options: { zero: "No one", few: "1–2", some: "3–5", many: "More than five" },
    },
    match: {
      title: "Would it be great to meet people by interests instead of by chance?",
      options: { very: "Yes, very much", rather: "Rather yes", dontcare: "I don’t mind" },
    },
    interests: {
      title: "What would you go to meetups for?",
      options: {
        sport: "Sport: padel, tennis, running",
        language: "Language practice",
        coffee: "Coffee and a chat",
        games: "Board games and quizzes",
        workshop: "Workshops",
        concert: "Concerts and cinema",
        walk: "Walks",
      },
    },
    group: {
      title: "Which format feels comfortable?",
      options: { one: "One to one", small: "A group of 3–5", big: "A bigger group, 6–10" },
    },
    safety: {
      title: "What would make you trust strangers more?",
      options: {
        verified: "Verified profiles",
        public: "Meetings in public places",
        reviews: "Reviews after meetups",
        women: "Women-only groups",
      },
    },
  },
  insight: {
    survey: {
      title: "A lot of people know this",
      text: "11 of 13 people we interviewed in Warsaw have wanted to go somewhere at least once but had no one to go with.",
      source: "Our interviews with 13 people in Warsaw. A small sample, but a clear picture.",
    },
    plan: {
      title: "Friends don’t appear on their own",
      text: "You need shared activities and regularity. 11 of 13 interviewees are ready to attend 2–3 meetups a month and come back within a week if the first one goes well.",
      source: "Our interviews with 13 people in Warsaw.",
    },
  },
  mirror: {
    title: "Here’s what we heard",
    evenings: "≈ {count} evenings a year",
    eveningsText:
      "that’s how many evenings you could spend out with people instead of at home, once you find your crowd.",
    none: "You’re doing great with company",
    noneText: "Then Imin helps you meet new people by interests and widen your circle.",
    solves: "Here’s how Imin deals with what holds you back:",
    pain: {
      nobody: "I don’t know new people",
      shy: "I’m shy to message first",
      time: "No time to organise everything",
      events: "Not enough interesting events",
      trust: "I don’t trust strangers",
      language: "Language barrier",
    },
    fix: {
      nobody:
        "Matching by interests, language and age: you see people you actually have something to talk about with.",
      shy: "You only write to people who fit you, or join a ready-made meetup. The first step can be just “I’m in”.",
      time: "Ready-made events nearby: pick one and join with a tap. Nothing to organise.",
      events: "Events and communities in Warsaw by your interests, with new ones every week.",
      trust: "Verified contacts, verified hosts, reviews after meetups, public places.",
      language:
        "You see each meetup’s language and your shared languages with each person before meeting.",
    },
    interests: "Your interests",
    question: "Want your next free evening to be with people?",
    cta: "Yes, show me how",
  },
  offer: {
    spots: "Special offer · {left} of {limit} spots left",
    title: "{months} months of Premium as a gift",
    titleSoldOut: "Premium for everyone who wants more",
    priceLabel: "Was {old} zł, now 0 zł for {months} months",
    forMonths: "for {months} months",
    soldOutText:
      "The offer spots are gone. Premium costs {price} zł a month, and the free plan stays with its limits.",
    perks: {
      events: "Unlimited free events every month",
      requests: "Up to 5 active requests at once",
      matches: "Up to 100 matches a day",
      filters: "Advanced filters and priority placement",
    },
    noCard: "No card. Just sign up and get access right away.",
    cta: "Get {months} months free",
    ctaSignedIn: "Claim the offer",
    ctaSignUp: "Create an account",
    fine: "After {months} months Premium simply turns off and nothing is charged: you keep the free plan.",
    login: "Already have an account? Log in",
  },
};

const pl = {
  meta: {
    title: "Znajdź swoich ludzi w Warszawie | Imin",
    description:
      "Krótki quiz i 3 miesiące Premium za darmo, bez karty. Znajduj ludzi o podobnych zainteresowaniach w Warszawie.",
  },
  back: "Wstecz",
  next: "Dalej",
  multiHint: "Możesz wybrać kilka",
  progress: "Pytanie {current} z {total}",
  intro: {
    badge: "Warszawa · 1 minuta",
    title: "Masz z kim wyjść, gdy masz ochotę gdzieś pójść?",
    text: "Dziewięć krótkich pytań o twoje wieczory w Warszawie. Na końcu pokażemy, co z tym zrobić.",
    start: "Zaczynamy",
    time: "Zajmie około minuty. Bez rejestracji.",
  },
  q: {
    time: {
      title: "Jak długo jesteś w Warszawie?",
      options: {
        m3: "Do 3 miesięcy",
        m12: "3–12 miesięcy",
        y3: "1–3 lata",
        y3plus: "Ponad 3 lata",
      },
    },
    wanted: {
      title:
        "Czy zdarzyło się, że chciałaś/chciałeś gdzieś pójść (koncert, kino, padel, kawa), ale nie było z kim?",
      options: {
        often: "Tak, prawie co tydzień",
        sometimes: "Tak, raz–dwa razy w miesiącu",
        rare: "Rzadko",
        never: "Nie, zawsze mam towarzystwo",
      },
    },
    result: {
      title: "Jak to zwykle się kończyło?",
      options: {
        home: "Zostawałam/em w domu i wieczór przepadał",
        alone: "Szłam/szedłem sama/sam, ale bez humoru",
        cancel: "Odwoływałam/em plany",
        found: "Towarzystwo się znalazło, ale długo szukałam/em",
      },
    },
    blockers: {
      title: "Co najbardziej przeszkadza w znalezieniu towarzystwa?",
      options: {
        time: "Brak czasu na organizację",
        nobody: "Nie znam nowych ludzi",
        shy: "Wstydzę się pisać pierwsza/y",
        events: "Mało ciekawych wydarzeń",
        trust: "Nie ufam nieznajomym",
        language: "Bariera językowa",
      },
    },
    coffee: {
      title: "Ilu osób w Warszawie możesz dziś wieczorem zaprosić na kawę?",
      options: { zero: "Nikogo", few: "1–2", some: "3–5", many: "Więcej niż pięć" },
    },
    match: {
      title: "Fajnie byłoby poznawać ludzi według zainteresowań, a nie przypadkiem?",
      options: { very: "Tak, bardzo", rather: "Raczej tak", dontcare: "Jest mi obojętne" },
    },
    interests: {
      title: "Na jakie spotkania byś chodziła/chodził?",
      options: {
        sport: "Sport: padel, tenis, bieganie",
        language: "Praktyka językowa",
        coffee: "Kawa i rozmowa",
        games: "Gry planszowe i quizy",
        workshop: "Warsztaty",
        concert: "Koncerty i kino",
        walk: "Spacery",
      },
    },
    group: {
      title: "Jaki format jest dla ciebie wygodny?",
      options: { one: "Jeden na jeden", small: "Grupa 3–5 osób", big: "Większa ekipa, 6–10" },
    },
    safety: {
      title: "Co zwiększyłoby twoje zaufanie do nieznajomych?",
      options: {
        verified: "Zweryfikowane profile",
        public: "Spotkania w miejscach publicznych",
        reviews: "Opinie po spotkaniach",
        women: "Grupy tylko dla kobiet",
      },
    },
  },
  insight: {
    survey: {
      title: "Wiele osób to zna",
      text: "11 z 13 osób, które przepytaliśmy w Warszawie, choć raz chciało gdzieś pójść, ale nie miało z kim.",
      source: "Nasze rozmowy z 13 osobami w Warszawie. Mała próba, ale wyraźny obraz.",
    },
    plan: {
      title: "Przyjaciele nie pojawiają się sami",
      text: "Potrzebne są wspólne zajęcia i regularność. 11 z 13 rozmówców jest gotowych chodzić na 2–3 spotkania w miesiącu i wrócić w ciągu tygodnia, jeśli pierwsze się spodoba.",
      source: "Nasze rozmowy z 13 osobami w Warszawie.",
    },
  },
  mirror: {
    title: "Oto co usłyszeliśmy",
    evenings: "≈ {count} wieczorów w roku",
    eveningsText:
      "tyle wieczorów możesz spędzić wśród ludzi zamiast w domu, gdy znajdziesz swoją ekipę.",
    none: "Z towarzystwem u ciebie dobrze",
    noneText:
      "Imin pomoże więc poznać nowych ludzi o podobnych zainteresowaniach i poszerzyć krąg.",
    solves: "Tak Imin radzi sobie z tym, co ci przeszkadza:",
    pain: {
      nobody: "Nie znam nowych ludzi",
      shy: "Wstydzę się pisać pierwsza/y",
      time: "Brak czasu na organizację",
      events: "Mało ciekawych wydarzeń",
      trust: "Nie ufam nieznajomym",
      language: "Bariera językowa",
    },
    fix: {
      nobody:
        "Dopasowanie według zainteresowań, języka i wieku: widzisz ludzi, z którymi naprawdę jest o czym rozmawiać.",
      shy: "Piszesz tylko do osób, które do ciebie pasują, albo dołączasz do gotowego spotkania. Pierwszym krokiem może być samo „jestem w tym”.",
      time: "Gotowe wydarzenia w pobliżu: wybierasz i dołączasz jednym dotknięciem. Nic nie trzeba organizować.",
      events: "Wydarzenia i społeczności w Warszawie według twoich zainteresowań, co tydzień nowe.",
      trust:
        "Zweryfikowane kontakty, zweryfikowani organizatorzy, opinie po spotkaniach, miejsca publiczne.",
      language:
        "Widzisz język każdego spotkania i wspólne języki z każdą osobą jeszcze przed poznaniem.",
    },
    interests: "Twoje zainteresowania",
    question: "Chcesz, żeby następny wolny wieczór był wśród ludzi?",
    cta: "Tak, pokaż jak",
  },
  offer: {
    spots: "Oferta specjalna · zostało {left} z {limit} miejsc",
    title: "{months} miesiące Premium w prezencie",
    titleSoldOut: "Premium dla każdego, kto chce więcej",
    priceLabel: "Było {old} zł, teraz 0 zł za {months} miesiące",
    forMonths: "za {months} mies.",
    soldOutText:
      "Miejsca w ofercie się skończyły. Premium kosztuje {price} zł miesięcznie, a darmowy plan zostaje z limitami.",
    perks: {
      events: "Nielimitowane darmowe wydarzenia co miesiąc",
      requests: "Do 5 aktywnych zaproszeń naraz",
      matches: "Do 100 dopasowań dziennie",
      filters: "Zaawansowane filtry i priorytetowe miejsce",
    },
    noCard: "Bez karty. Wystarczy rejestracja i dostęp od razu.",
    cta: "Odbierz {months} miesiące za darmo",
    ctaSignedIn: "Odbierz ofertę",
    ctaSignUp: "Załóż konto",
    fine: "Po {months} miesiącach Premium wyłącza się samo, nic nie jest pobierane: zostaje darmowy plan.",
    login: "Masz już konto? Zaloguj się",
  },
};

for (const [locale, quiz] of Object.entries({ uk, en, pl })) {
  const file = `messages/${locale}.json`;
  const data = JSON.parse(readFileSync(file, "utf8"));
  data.quiz = quiz;
  writeFileSync(file, JSON.stringify(data, null, 2) + "\n");
}
