// Одноразово додає тексти кабінету організатора в messages/*.json.
import { readFileSync, writeFileSync } from "node:fs";

const T = {
  uk: {
    title: "Кабінет організатора",
    verified: "Верифікований організатор",
    create: "Створити подію",
    tickets: "Записалось за 30 днів",
    last30: "останні 30 днів",
    revenue: "Чистий дохід",
    afterFee: "після комісії",
    attendance: "Відвідуваність",
    noShow: "не прийшли: {value}",
    repeat: "Повторні гості",
    repeatHint: "були на 2+ подіях",
    upcoming: "Найближчі події",
    none: "Майбутніх подій немає. Створи першу.",
    state: { selling: "Є місця", soldOut: "Повна", low: "Мало записів", cancelled: "Скасована" },
    soldOf: "Записано {sold} із {capacity}",
    needVerified: "Кабінет доступний після підтвердження контактів.",
    verifyCta: "Верифікуватися",
    note: "Гроші показано в тестовому режимі: виплати ще не підключені. Відвідуваність рахується з позначок «прийшов» і «не прийшов».",
  },
  en: {
    title: "Host dashboard",
    verified: "Verified host",
    create: "Create event",
    tickets: "Signed up · 30 days",
    last30: "last 30 days",
    revenue: "Net revenue",
    afterFee: "after fee",
    attendance: "Attendance rate",
    noShow: "no-show: {value}",
    repeat: "Repeat guests",
    repeatHint: "2+ events",
    upcoming: "Upcoming events",
    none: "No upcoming events. Create your first.",
    state: { selling: "Spots left", soldOut: "Full", low: "Low signups", cancelled: "Cancelled" },
    soldOf: "{sold} of {capacity} booked",
    needVerified: "The dashboard opens after you verify your contacts.",
    verifyCta: "Verify",
    note: "Money is shown in test mode: payouts are not connected yet. Attendance comes from the present and absent marks.",
  },
  pl: {
    title: "Panel organizatora",
    verified: "Zweryfikowany organizator",
    create: "Utwórz wydarzenie",
    tickets: "Zapisy · 30 dni",
    last30: "ostatnie 30 dni",
    revenue: "Przychód netto",
    afterFee: "po prowizji",
    attendance: "Frekwencja",
    noShow: "nieobecni: {value}",
    repeat: "Powracający goście",
    repeatHint: "2+ wydarzenia",
    upcoming: "Najbliższe wydarzenia",
    none: "Brak nadchodzących wydarzeń. Utwórz pierwsze.",
    state: {
      selling: "Są miejsca",
      soldOut: "Komplet",
      low: "Mało zapisów",
      cancelled: "Odwołane",
    },
    soldOf: "Zapisanych {sold} z {capacity}",
    needVerified: "Panel jest dostępny po potwierdzeniu kontaktów.",
    verifyCta: "Zweryfikuj",
    note: "Kwoty w trybie testowym: wypłaty nie są jeszcze podłączone. Frekwencja wynika z oznaczeń obecny i nieobecny.",
  },
};

for (const [locale, host] of Object.entries(T)) {
  const file = `messages/${locale}.json`;
  const data = JSON.parse(readFileSync(file, "utf8"));
  data.host = host;
  writeFileSync(file, JSON.stringify(data, null, 2) + "\n");
}
