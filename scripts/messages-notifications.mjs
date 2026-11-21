// Додає розділ notifications у messages/{en,pl,uk}.json.
import fs from "node:fs";

const L = {
  en: {
    title: "Notifications",
    empty: "Nothing here yet.",
    markAllRead: "Mark all as read",
    bell: "Notifications",
    unread: "{count} unread",
    settings: {
      title: "Notifications",
      link: "Notifications and quiet hours",
      types: "What to notify me about",
      quiet: "Quiet hours",
      quietHint: "Push messages wait until quiet hours end. The inbox still fills up.",
      quietEnabled: "Pause push at night",
      quietStart: "From",
      quietEnd: "To",
      save: "Save",
      saved: "Saved.",
      invalid: "Check the times.",
    },
    push: {
      title: "Push notifications",
      hint: "Get a notification on this device even when the app is closed.",
      enable: "Turn on push",
      disable: "Turn off push",
      on: "Push is on for this device.",
      unsupported: "This browser doesn’t support push.",
      denied: "Notifications are blocked in the browser settings.",
      failed: "Could not turn on push. Try again.",
      notConfigured: "Push isn’t configured on the server yet.",
    },
    types: {
      request_received: { label: "New request", title: "{name} wants to meet", body: "{message}" },
      request_accepted: {
        label: "Request accepted",
        title: "{name} accepted your request",
        body: "You can chat now.",
      },
      request_expiring: {
        label: "Request about to expire",
        title: "A request from {name} expires soon",
        body: "Answer within {hours} h or it will expire.",
      },
      chat_message: { label: "Chat messages", title: "New message from {name}", body: "{message}" },
      event_match: {
        label: "New events for you",
        title: "New event: {title}",
        body: "Matches your interests in {district}.",
      },
      event_reminder_24h: {
        label: "Event reminder (24 h)",
        title: "Tomorrow: {title}",
        body: "{when}",
      },
      event_reminder_2h: {
        label: "Event reminder (2 h)",
        title: "In 2 hours: {title}",
        body: "{when}",
      },
      deposit_released: {
        label: "Deposit released",
        title: "Your 20 zł deposit was released",
        body: "{title}",
      },
      deposit_charged: {
        label: "Deposit charged",
        title: "Your 20 zł deposit was charged",
        body: "{title}",
      },
      checkin_available: {
        label: "Check-in available",
        title: "Check-in is open",
        body: "Mark who came to {title}.",
      },
      founder: {
        label: "Founding member",
        title: "You’re founding member #{no}",
        body: "Premium is free for {months} months.",
      },
      premium: {
        label: "Premium",
        title: "Premium is active",
        body: "Thanks for supporting Imin.",
      },
    },
  },
  pl: {
    title: "Powiadomienia",
    empty: "Na razie nic tu nie ma.",
    markAllRead: "Oznacz wszystko jako przeczytane",
    bell: "Powiadomienia",
    unread: "Nieprzeczytane: {count}",
    settings: {
      title: "Powiadomienia",
      link: "Powiadomienia i cisza nocna",
      types: "O czym mam powiadamiać",
      quiet: "Cisza nocna",
      quietHint: "Powiadomienia push czekają do końca ciszy nocnej. Skrzynka nadal się wypełnia.",
      quietEnabled: "Wstrzymaj push w nocy",
      quietStart: "Od",
      quietEnd: "Do",
      save: "Zapisz",
      saved: "Zapisano.",
      invalid: "Sprawdź godziny.",
    },
    push: {
      title: "Powiadomienia push",
      hint: "Dostawaj powiadomienia na tym urządzeniu, nawet gdy aplikacja jest zamknięta.",
      enable: "Włącz push",
      disable: "Wyłącz push",
      on: "Push jest włączony na tym urządzeniu.",
      unsupported: "Ta przeglądarka nie obsługuje push.",
      denied: "Powiadomienia są zablokowane w ustawieniach przeglądarki.",
      failed: "Nie udało się włączyć push. Spróbuj ponownie.",
      notConfigured: "Push nie jest jeszcze skonfigurowany na serwerze.",
    },
    types: {
      request_received: {
        label: "Nowa prośba",
        title: "{name} chce się spotkać",
        body: "{message}",
      },
      request_accepted: {
        label: "Prośba przyjęta",
        title: "{name} przyjął(ęła) Twoją prośbę",
        body: "Możecie już pisać.",
      },
      request_expiring: {
        label: "Prośba wkrótce wygaśnie",
        title: "Prośba od {name} wkrótce wygaśnie",
        body: "Odpowiedz w ciągu {hours} godz., inaczej wygaśnie.",
      },
      chat_message: {
        label: "Wiadomości w czacie",
        title: "Nowa wiadomość od {name}",
        body: "{message}",
      },
      event_match: {
        label: "Nowe wydarzenia dla Ciebie",
        title: "Nowe wydarzenie: {title}",
        body: "Pasuje do Twoich zainteresowań w dzielnicy {district}.",
      },
      event_reminder_24h: {
        label: "Przypomnienie o wydarzeniu (24 godz.)",
        title: "Jutro: {title}",
        body: "{when}",
      },
      event_reminder_2h: {
        label: "Przypomnienie o wydarzeniu (2 godz.)",
        title: "Za 2 godziny: {title}",
        body: "{when}",
      },
      deposit_released: {
        label: "Kaucja zwolniona",
        title: "Twoja kaucja 20 zł została zwolniona",
        body: "{title}",
      },
      deposit_charged: {
        label: "Kaucja pobrana",
        title: "Twoja kaucja 20 zł została pobrana",
        body: "{title}",
      },
      checkin_available: {
        label: "Check-in dostępny",
        title: "Check-in jest otwarty",
        body: "Oznacz, kto przyszedł na: {title}.",
      },
      founder: {
        label: "Założyciel",
        title: "Jesteś założycielem nr {no}",
        body: "Premium za darmo przez {months} miesiące.",
      },
      premium: {
        label: "Premium",
        title: "Premium jest aktywne",
        body: "Dziękujemy za wsparcie Imin.",
      },
    },
  },
  uk: {
    title: "Сповіщення",
    empty: "Тут поки нічого немає.",
    markAllRead: "Позначити все прочитаним",
    bell: "Сповіщення",
    unread: "Непрочитаних: {count}",
    settings: {
      title: "Сповіщення",
      link: "Сповіщення й тихі години",
      types: "Про що сповіщати",
      quiet: "Тихі години",
      quietHint:
        "Push-повідомлення чекають, поки закінчаться тихі години. Скринька при цьому наповнюється.",
      quietEnabled: "Не надсилати push уночі",
      quietStart: "З",
      quietEnd: "До",
      save: "Зберегти",
      saved: "Збережено.",
      invalid: "Перевір час.",
    },
    push: {
      title: "Push-сповіщення",
      hint: "Отримуй сповіщення на цьому пристрої, навіть коли застосунок закритий.",
      enable: "Увімкнути push",
      disable: "Вимкнути push",
      on: "Push увімкнено на цьому пристрої.",
      unsupported: "Цей браузер не підтримує push.",
      denied: "Сповіщення заблоковані в налаштуваннях браузера.",
      failed: "Не вдалося увімкнути push. Спробуй ще раз.",
      notConfigured: "Push ще не налаштований на сервері.",
    },
    types: {
      request_received: {
        label: "Новий запит",
        title: "{name} хоче зустрітися",
        body: "{message}",
      },
      request_accepted: {
        label: "Запит прийнято",
        title: "{name} прийняв(ла) твій запит",
        body: "Тепер можна писати.",
      },
      request_expiring: {
        label: "Запит скоро спливе",
        title: "Запит від {name} скоро спливе",
        body: "Відповідь потрібна протягом {hours} год, інакше він спливе.",
      },
      chat_message: {
        label: "Повідомлення в чаті",
        title: "Нове повідомлення від {name}",
        body: "{message}",
      },
      event_match: {
        label: "Нові події для тебе",
        title: "Нова подія: {title}",
        body: "Збігається з твоїми інтересами в районі {district}.",
      },
      event_reminder_24h: {
        label: "Нагадування про подію (24 год)",
        title: "Завтра: {title}",
        body: "{when}",
      },
      event_reminder_2h: {
        label: "Нагадування про подію (2 год)",
        title: "Через 2 години: {title}",
        body: "{when}",
      },
      deposit_released: {
        label: "Заставу звільнено",
        title: "Твою заставу 20 зл звільнено",
        body: "{title}",
      },
      deposit_charged: {
        label: "Заставу списано",
        title: "Твою заставу 20 зл списано",
        body: "{title}",
      },
      checkin_available: {
        label: "Check-in доступний",
        title: "Check-in відкрито",
        body: "Познач, хто прийшов на: {title}.",
      },
      founder: {
        label: "Засновник",
        title: "Ти засновник №{no}",
        body: "Premium безкоштовно на {months} місяці.",
      },
      premium: {
        label: "Premium",
        title: "Premium активний",
        body: "Дякуємо, що підтримуєш Imin.",
      },
    },
  },
};

for (const [lang, d] of Object.entries(L)) {
  const file = `messages/${lang}.json`;
  const json = JSON.parse(fs.readFileSync(file, "utf8"));
  json.notifications = d;
  fs.writeFileSync(file, JSON.stringify(json, null, 2) + "\n");
}
console.log("ok");
