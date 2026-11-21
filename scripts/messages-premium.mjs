// Додає розділ premium й оновлює home.foundersBanner та settings.plan у messages/{en,pl,uk}.json.
import fs from "node:fs";

const L = {
  en: {
    home: {
      foundersBanner:
        "Founding member offer: the first 200 people in Warsaw get Premium free for 3 months. {left} spots left.",
      premiumActive: "Premium is active",
      plan: "Plan and Premium",
    },
    premium: {
      title: "Imin Premium",
      subtitle: "No limits on meeting people.",
      perks: {
        events: "Unlimited free events every month",
        requests: "Up to {count} active requests at once",
        matches: "Up to {count} matches a day",
        filters: "Advanced filters and priority placement",
      },
      compare:
        "Free plan: {events} free events a month, {requests} active request, {matches} matches a day. Paid events don’t count toward the limit.",
      foundersLeft:
        "Founding member offer: {left} of {limit} spots left. Complete your profile to get Premium free for 3 months.",
      founderBadge: "You’re founding member #{no}. Premium is free for {months} months.",
      activeUntil: "Premium is active until {date}",
      activeForever: "Premium is active",
      subscribe: "Start Premium · {price} zł / month",
      cardTitle: "Add a card",
      cardHint:
        "Test mode: enter any 16 digits, for example 4242 4242 4242 4242. Nothing is charged.",
      cardSave: "Save card and start Premium · {price} zł / month",
      cardInvalid: "Enter 16 digits.",
      renews: "Renews on {date}.",
      cancel: "Cancel subscription",
      cancelledNote:
        "The subscription is cancelled. Premium stays until the end of the paid period.",
      testMode: "Payments run in test mode. No real money is charged.",
      verifyCta: "Verify now",
      errors: {
        cardRequired: "Add a card first.",
        cardDeclined: "The card was declined.",
        already: "Premium is already active.",
        notVerified: "Confirm your contact details first.",
      },
    },
  },
  pl: {
    home: {
      foundersBanner:
        "Oferta dla założycieli: pierwsze 200 osób w Warszawie dostaje Premium za darmo na 3 miesiące. Zostało miejsc: {left}.",
      premiumActive: "Premium jest aktywne",
      plan: "Plan i Premium",
    },
    premium: {
      title: "Imin Premium",
      subtitle: "Bez limitów w poznawaniu ludzi.",
      perks: {
        events: "Nielimitowane darmowe wydarzenia co miesiąc",
        requests: "Do {count} aktywnych próśb jednocześnie",
        matches: "Do {count} dopasowań dziennie",
        filters: "Zaawansowane filtry i priorytetowe wyświetlanie",
      },
      compare:
        "Plan darmowy: {events} darmowe wydarzenia miesięcznie, {requests} aktywna prośba, {matches} dopasowań dziennie. Wydarzenia płatne nie wliczają się do limitu.",
      foundersLeft:
        "Oferta dla założycieli: zostało {left} z {limit} miejsc. Uzupełnij profil, żeby dostać Premium za darmo na 3 miesiące.",
      founderBadge: "Jesteś założycielem nr {no}. Premium za darmo przez {months} miesiące.",
      activeUntil: "Premium jest aktywne do {date}",
      activeForever: "Premium jest aktywne",
      subscribe: "Włącz Premium · {price} zł / miesiąc",
      cardTitle: "Dodaj kartę",
      cardHint:
        "Tryb testowy: wpisz dowolne 16 cyfr, np. 4242 4242 4242 4242. Nic nie zostanie pobrane.",
      cardSave: "Zapisz kartę i włącz Premium · {price} zł / miesiąc",
      cardInvalid: "Wpisz 16 cyfr.",
      renews: "Odnowienie: {date}.",
      cancel: "Anuluj subskrypcję",
      cancelledNote: "Subskrypcja anulowana. Premium zostaje do końca opłaconego okresu.",
      testMode: "Płatności działają w trybie testowym. Prawdziwe pieniądze nie są pobierane.",
      verifyCta: "Zweryfikuj teraz",
      errors: {
        cardRequired: "Najpierw dodaj kartę.",
        cardDeclined: "Karta została odrzucona.",
        already: "Premium jest już aktywne.",
        notVerified: "Najpierw potwierdź dane kontaktowe.",
      },
    },
  },
  uk: {
    home: {
      foundersBanner:
        "Пропозиція для засновників: перші 200 людей у Варшаві отримують Premium безкоштовно на 3 місяці. Залишилось місць: {left}.",
      premiumActive: "Premium активний",
      plan: "План і Premium",
    },
    premium: {
      title: "Imin Premium",
      subtitle: "Без обмежень у знайомствах.",
      perks: {
        events: "Необмежено безкоштовних подій щомісяця",
        requests: "До {count} активних запитів одночасно",
        matches: "До {count} збігів на день",
        filters: "Розширені фільтри й пріоритетне розміщення",
      },
      compare:
        "Безкоштовний план: {events} безкоштовні події на місяць, {requests} активний запит, {matches} збігів на день. Платні події в ліміт не входять.",
      foundersLeft:
        "Пропозиція для засновників: залишилось {left} з {limit} місць. Заповни профіль, щоб отримати Premium безкоштовно на 3 місяці.",
      founderBadge: "Ти засновник №{no}. Premium безкоштовно на {months} місяці.",
      activeUntil: "Premium активний до {date}",
      activeForever: "Premium активний",
      subscribe: "Підключити Premium · {price} зл / місяць",
      cardTitle: "Додай картку",
      cardHint:
        "Тестовий режим: введи будь-які 16 цифр, наприклад 4242 4242 4242 4242. Нічого не списується.",
      cardSave: "Зберегти картку й підключити Premium · {price} зл / місяць",
      cardInvalid: "Введи 16 цифр.",
      renews: "Продовження: {date}.",
      cancel: "Скасувати підписку",
      cancelledNote: "Підписку скасовано. Premium діє до кінця оплаченого періоду.",
      testMode: "Платежі працюють у тестовому режимі. Справжні гроші не списуються.",
      verifyCta: "Верифікуватися",
      errors: {
        cardRequired: "Спершу додай картку.",
        cardDeclined: "Картку відхилено.",
        already: "Premium уже активний.",
        notVerified: "Спершу підтверди контакти.",
      },
    },
  },
};

for (const [lang, d] of Object.entries(L)) {
  const file = `messages/${lang}.json`;
  const json = JSON.parse(fs.readFileSync(file, "utf8"));
  json.home.foundersBanner = d.home.foundersBanner;
  json.home.premiumActive = d.home.premiumActive;
  json.settings.plan = d.home.plan;
  json.premium = d.premium;
  fs.writeFileSync(file, JSON.stringify(json, null, 2) + "\n");
}
console.log("ok");
