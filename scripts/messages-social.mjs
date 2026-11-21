// Додає розділи discover, requests, chat у messages/{en,pl,uk}.json і виправляє текст верифікації.
import fs from "node:fs";

const L = {
  en: {
    discover: {
      title: "Discover",
      subtitle: "People in Warsaw who fit you. Only 18+, with a common language.",
      empty: "No one matches yet.",
      emptyHint:
        "More people join every day. Add more activities or free time to widen the search.",
      match: "{score}% match",
      speaks: "You can talk in: {languages}",
      why: "Why you match:",
      reasons: {
        activities: "shared activities",
        topics: "shared topics",
        availability: "free at the same time",
        style: "similar style",
        district: "same district",
        matters: "similar values",
        goals: "same goals",
      },
      sayHi: "Say hi to {name}",
      introLabel: "Your message",
      introPlaceholder: "Write a short, friendly hello",
      send: "Send request",
      cancel: "Cancel",
      sent: "Request sent. It stays open for 24 hours.",
      openChat: "Open chat",
      verifyCta: "Verify now",
      errors: {
        empty: "Write a few words first.",
        tooLong: "The message is too long.",
        notVerified: "Confirm your contact details first.",
        notAllowed: "You can’t send a request to this person.",
        limit: "You already have an active request. Wait for an answer (up to 24 hours).",
        exists: "You already have an open request with this person.",
        self: "That’s you.",
        failed: "Could not send. Try again.",
      },
    },
    requests: {
      title: "Chats",
      none: "No requests yet. Find someone in Discover.",
      incoming: "Requests for you",
      outgoing: "Your requests",
      chats: "Chats",
      accept: "Accept",
      decline: "Decline",
      cancelRequest: "Cancel request",
      waiting: "Waiting for an answer",
      expiresIn: "expires in {hours} h",
    },
    chat: {
      back: "Back to chats",
      placeholder: "Write a message",
      send: "Send",
      empty: "Say something nice to start.",
      failed: "Could not send the message.",
    },
    verificationWhy:
      "Without a confirmed contact you can’t send requests or join events. This keeps the community safe.",
  },
  pl: {
    discover: {
      title: "Odkrywaj",
      subtitle: "Osoby z Warszawy, które do Ciebie pasują. Tylko 18+ i ze wspólnym językiem.",
      empty: "Na razie nikt nie pasuje.",
      emptyHint:
        "Codziennie dołączają nowe osoby. Dodaj więcej aktywności lub wolnego czasu, żeby poszerzyć wyszukiwanie.",
      match: "Dopasowanie {score}%",
      speaks: "Możecie rozmawiać po: {languages}",
      why: "Dlaczego pasujecie:",
      reasons: {
        activities: "wspólne aktywności",
        topics: "wspólne tematy",
        availability: "wolni w tym samym czasie",
        style: "podobny styl",
        district: "ta sama dzielnica",
        matters: "podobne wartości",
        goals: "te same cele",
      },
      sayHi: "Przywitaj się z {name}",
      introLabel: "Twoja wiadomość",
      introPlaceholder: "Napisz krótkie, miłe powitanie",
      send: "Wyślij prośbę",
      cancel: "Anuluj",
      sent: "Prośba wysłana. Jest ważna przez 24 godziny.",
      openChat: "Otwórz czat",
      verifyCta: "Zweryfikuj teraz",
      errors: {
        empty: "Najpierw napisz kilka słów.",
        tooLong: "Wiadomość jest za długa.",
        notVerified: "Najpierw potwierdź dane kontaktowe.",
        notAllowed: "Nie możesz wysłać prośby do tej osoby.",
        limit: "Masz już aktywną prośbę. Poczekaj na odpowiedź (do 24 godzin).",
        exists: "Masz już otwartą prośbę z tą osobą.",
        self: "To Ty.",
        failed: "Nie udało się wysłać. Spróbuj ponownie.",
      },
    },
    requests: {
      title: "Czaty",
      none: "Brak próśb. Znajdź kogoś w Odkrywaj.",
      incoming: "Prośby do Ciebie",
      outgoing: "Twoje prośby",
      chats: "Czaty",
      accept: "Przyjmij",
      decline: "Odrzuć",
      cancelRequest: "Anuluj prośbę",
      waiting: "Czeka na odpowiedź",
      expiresIn: "wygasa za {hours} godz.",
    },
    chat: {
      back: "Wróć do czatów",
      placeholder: "Napisz wiadomość",
      send: "Wyślij",
      empty: "Napisz coś miłego na początek.",
      failed: "Nie udało się wysłać wiadomości.",
    },
    verificationWhy:
      "Bez potwierdzonego kontaktu nie możesz wysyłać próśb ani dołączać do wydarzeń. Tak dbamy o bezpieczeństwo społeczności.",
  },
  uk: {
    discover: {
      title: "Пошук",
      subtitle: "Люди у Варшаві, які тобі підходять. Лише 18+ і зі спільною мовою.",
      empty: "Поки що нікого немає.",
      emptyHint:
        "Щодня приєднуються нові люди. Додай більше занять або вільного часу, щоб розширити пошук.",
      match: "Збіг {score}%",
      speaks: "Можете спілкуватися: {languages}",
      why: "Чому ви підходите:",
      reasons: {
        activities: "спільні заняття",
        topics: "спільні теми",
        availability: "вільні в один час",
        style: "схожий стиль",
        district: "той самий район",
        matters: "схожі цінності",
        goals: "однакові цілі",
      },
      sayHi: "Привітатися з {name}",
      introLabel: "Твоє повідомлення",
      introPlaceholder: "Напиши коротке дружнє привітання",
      send: "Надіслати запит",
      cancel: "Скасувати",
      sent: "Запит надіслано. Він діє 24 години.",
      openChat: "Відкрити чат",
      verifyCta: "Верифікуватися",
      errors: {
        empty: "Спершу напиши кілька слів.",
        tooLong: "Повідомлення задовге.",
        notVerified: "Спершу підтверди контакти.",
        notAllowed: "Цій людині не можна надіслати запит.",
        limit: "У тебе вже є активний запит. Дочекайся відповіді (до 24 годин).",
        exists: "З цією людиною вже є відкритий запит.",
        self: "Це ти.",
        failed: "Не вдалося надіслати. Спробуй ще раз.",
      },
    },
    requests: {
      title: "Чати",
      none: "Запитів ще немає. Знайди когось у «Пошуку».",
      incoming: "Запити до тебе",
      outgoing: "Твої запити",
      chats: "Чати",
      accept: "Прийняти",
      decline: "Відхилити",
      cancelRequest: "Скасувати запит",
      waiting: "Чекає на відповідь",
      expiresIn: "спливає за {hours} год",
    },
    chat: {
      back: "До чатів",
      placeholder: "Напиши повідомлення",
      send: "Надіслати",
      empty: "Напиши щось приємне для початку.",
      failed: "Не вдалося надіслати повідомлення.",
    },
    verificationWhy:
      "Без підтвердженого контакту не можна надсилати запити й приєднуватися до подій. Так ми дбаємо про безпеку спільноти.",
  },
};

for (const [lang, d] of Object.entries(L)) {
  const file = `messages/${lang}.json`;
  const json = JSON.parse(fs.readFileSync(file, "utf8"));
  json.discover = d.discover;
  json.requests = d.requests;
  json.chat = d.chat;
  json.verification.why = d.verificationWhy;
  fs.writeFileSync(file, JSON.stringify(json, null, 2) + "\n");
}
console.log("ok");
