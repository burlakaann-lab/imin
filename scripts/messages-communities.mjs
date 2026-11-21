// Додає розділ communities і поля форми події у messages/{en,pl,uk}.json.
import fs from "node:fs";

const L = {
  en: {
    communities: {
      title: "Communities",
      subtitle: "Groups of people who share an interest. Join, chat and meet.",
      create: "Create a community",
      joined: "Joined",
      members: "{count} members",
      back: "All communities",
      join: "Join community",
      leave: "Leave community",
      notVerified: "Confirm your contact details first.",
      verifyCta: "Verify now",
      events: "Community events",
      createEvent: "Create an event",
      noEvents: "No upcoming events yet.",
      membersTitle: "Members",
      admin: "Admin",
      remove: "Remove",
      adminHint: "As admin you can remove members. You can’t leave while you’re the admin.",
      chat: {
        title: "Group chat",
        placeholder: "Write to the group",
        send: "Send",
        empty: "No messages yet. Say hi.",
        failed: "Could not send the message.",
      },
      form: {
        heading: "Create a community",
        name: "Name",
        description: "What is it about?",
        activity: "Main activity",
        anyActivity: "Any",
        language: "Language",
        submit: "Create community",
        errors: {
          invalid: "Please check the fields. The description needs at least 10 characters.",
          notVerified: "Confirm your contact details first.",
          failed: "Could not create. Try again.",
        },
      },
    },
    eventForm: {
      community: "Community (optional)",
      noCommunity: "No community",
      notMember: "You can only host events in communities you’ve joined.",
    },
  },
  pl: {
    communities: {
      title: "Społeczności",
      subtitle: "Grupy osób o wspólnych zainteresowaniach. Dołącz, rozmawiaj i spotykaj się.",
      create: "Utwórz społeczność",
      joined: "Dołączono",
      members: "Członków: {count}",
      back: "Wszystkie społeczności",
      join: "Dołącz do społeczności",
      leave: "Opuść społeczność",
      notVerified: "Najpierw potwierdź dane kontaktowe.",
      verifyCta: "Zweryfikuj teraz",
      events: "Wydarzenia społeczności",
      createEvent: "Utwórz wydarzenie",
      noEvents: "Brak nadchodzących wydarzeń.",
      membersTitle: "Członkowie",
      admin: "Admin",
      remove: "Usuń",
      adminHint:
        "Jako admin możesz usuwać członków. Nie możesz opuścić społeczności, dopóki jesteś adminem.",
      chat: {
        title: "Czat grupowy",
        placeholder: "Napisz do grupy",
        send: "Wyślij",
        empty: "Brak wiadomości. Przywitaj się.",
        failed: "Nie udało się wysłać wiadomości.",
      },
      form: {
        heading: "Utwórz społeczność",
        name: "Nazwa",
        description: "O czym jest?",
        activity: "Główna aktywność",
        anyActivity: "Dowolna",
        language: "Język",
        submit: "Utwórz społeczność",
        errors: {
          invalid: "Sprawdź pola. Opis wymaga co najmniej 10 znaków.",
          notVerified: "Najpierw potwierdź dane kontaktowe.",
          failed: "Nie udało się utworzyć. Spróbuj ponownie.",
        },
      },
    },
    eventForm: {
      community: "Społeczność (opcjonalnie)",
      noCommunity: "Bez społeczności",
      notMember:
        "Wydarzenia możesz organizować tylko w społecznościach, do których dołączyłeś(aś).",
    },
  },
  uk: {
    communities: {
      title: "Спільноти",
      subtitle: "Групи людей зі спільними інтересами. Приєднуйся, спілкуйся і зустрічайся.",
      create: "Створити спільноту",
      joined: "Ти в спільноті",
      members: "Учасників: {count}",
      back: "Усі спільноти",
      join: "Приєднатися до спільноти",
      leave: "Вийти зі спільноти",
      notVerified: "Спершу підтверди контакти.",
      verifyCta: "Верифікуватися",
      events: "Події спільноти",
      createEvent: "Створити подію",
      noEvents: "Найближчих подій поки немає.",
      membersTitle: "Учасники",
      admin: "Адмін",
      remove: "Видалити",
      adminHint:
        "Як адмін ти можеш видаляти учасників. Вийти зі спільноти, поки ти адмін, не можна.",
      chat: {
        title: "Груповий чат",
        placeholder: "Напиши групі",
        send: "Надіслати",
        empty: "Повідомлень ще немає. Привітайся.",
        failed: "Не вдалося надіслати повідомлення.",
      },
      form: {
        heading: "Створити спільноту",
        name: "Назва",
        description: "Про що вона?",
        activity: "Основне заняття",
        anyActivity: "Будь-яке",
        language: "Мова",
        submit: "Створити спільноту",
        errors: {
          invalid: "Перевір поля. Опис має містити щонайменше 10 символів.",
          notVerified: "Спершу підтверди контакти.",
          failed: "Не вдалося створити. Спробуй ще раз.",
        },
      },
    },
    eventForm: {
      community: "Спільнота (необов’язково)",
      noCommunity: "Без спільноти",
      notMember: "Події можна організовувати лише у спільнотах, до яких ти приєднався(лась).",
    },
  },
};

for (const [lang, d] of Object.entries(L)) {
  const file = `messages/${lang}.json`;
  const json = JSON.parse(fs.readFileSync(file, "utf8"));
  json.communities = d.communities;
  json.events.form.community = d.eventForm.community;
  json.events.form.noCommunity = d.eventForm.noCommunity;
  json.events.form.errors.notMember = d.eventForm.notMember;
  fs.writeFileSync(file, JSON.stringify(json, null, 2) + "\n");
}
console.log("ok");
