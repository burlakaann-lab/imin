// Одноразово додає тексти для верифікації картки хоста й відгуків у messages/*.json.
import { readFileSync, writeFileSync } from "node:fs";

const T = {
  uk: {
    form: {
      errors: { hostCardRequired: "Платну подію можна створити після підтвердження картки." },
      priceCardHint:
        "Платні події створюють лише організатори з підтвердженою карткою (без списання).",
      verifyCardLink: "Підтвердити картку",
    },
    detail: { hostRating: "★ {average} ({count})", noReviews: "Ще без відгуків" },
    review: {
      title: "Як пройшла зустріч?",
      rating: "Оцінка",
      stars: "{n} з 5",
      comment: "Відгук про організатора (необов'язково)",
      submit: "Надіслати відгук",
      thanks: "Дякуємо за відгук!",
      invalid: "Обери оцінку від 1 до 5.",
      failed: "Не вдалося надіслати. Спробуй ще раз.",
    },
    host: {
      rating: "Рейтинг",
      reviewsCount: "відгуків: {count}",
      reviews: "Відгуки",
      noReviews: "Відгуків поки немає.",
      cardVerified: "Картку підтверджено: {brand} •••• {last4}",
      cardNeeded: "Щоб проводити платні події, підтвердь картку: перевірка без списання.",
      cardCta: "Підтвердити картку",
      verify: {
        title: "Підтвердження картки",
        text: "Банк перевіряє картку запитом на 0 зл. Гроші не списуються. Платні події можуть проводити лише організатори з підтвердженою карткою.",
        testHint: "Тестовий режим: введи будь-які 16 цифр, наприклад 4242 4242 4242 4242.",
        label: "Номер картки",
        submit: "Підтвердити картку",
        done: "Картку підтверджено. Тепер можна створювати платні події.",
        create: "Створити подію",
        cardInvalid: "Введи 16 цифр.",
        cardDeclined: "Банк відхилив картку.",
      },
    },
  },
  en: {
    form: {
      errors: { hostCardRequired: "Verify your card before creating a paid event." },
      priceCardHint: "Only hosts with a verified card can create paid events (nothing is charged).",
      verifyCardLink: "Verify card",
    },
    detail: { hostRating: "★ {average} ({count})", noReviews: "No reviews yet" },
    review: {
      title: "How was the meetup?",
      rating: "Rating",
      stars: "{n} of 5",
      comment: "Review of the host (optional)",
      submit: "Send review",
      thanks: "Thanks for your review!",
      invalid: "Pick a rating from 1 to 5.",
      failed: "Could not send it. Try again.",
    },
    host: {
      rating: "Rating",
      reviewsCount: "{count} reviews",
      reviews: "Reviews",
      noReviews: "No reviews yet.",
      cardVerified: "Card verified: {brand} •••• {last4}",
      cardNeeded: "To host paid events, verify your card. Nothing is charged.",
      cardCta: "Verify card",
      verify: {
        title: "Card verification",
        text: "Your bank checks the card with a 0 zł request. Nothing is charged. Only hosts with a verified card can run paid events.",
        testHint: "Test mode: enter any 16 digits, for example 4242 4242 4242 4242.",
        label: "Card number",
        submit: "Verify card",
        done: "Card verified. You can now create paid events.",
        create: "Create an event",
        cardInvalid: "Enter 16 digits.",
        cardDeclined: "The bank declined the card.",
      },
    },
  },
  pl: {
    form: {
      errors: { hostCardRequired: "Zweryfikuj kartę, zanim utworzysz płatne wydarzenie." },
      priceCardHint:
        "Płatne wydarzenia mogą tworzyć tylko organizatorzy ze zweryfikowaną kartą (bez obciążenia).",
      verifyCardLink: "Zweryfikuj kartę",
    },
    detail: { hostRating: "★ {average} ({count})", noReviews: "Brak opinii" },
    review: {
      title: "Jak było na spotkaniu?",
      rating: "Ocena",
      stars: "{n} z 5",
      comment: "Opinia o organizatorze (opcjonalnie)",
      submit: "Wyślij opinię",
      thanks: "Dziękujemy za opinię!",
      invalid: "Wybierz ocenę od 1 do 5.",
      failed: "Nie udało się wysłać. Spróbuj ponownie.",
    },
    host: {
      rating: "Ocena",
      reviewsCount: "opinii: {count}",
      reviews: "Opinie",
      noReviews: "Na razie brak opinii.",
      cardVerified: "Karta zweryfikowana: {brand} •••• {last4}",
      cardNeeded: "Aby prowadzić płatne wydarzenia, zweryfikuj kartę. Nic nie jest pobierane.",
      cardCta: "Zweryfikuj kartę",
      verify: {
        title: "Weryfikacja karty",
        text: "Bank sprawdza kartę zapytaniem na 0 zł. Nic nie jest pobierane. Płatne wydarzenia mogą prowadzić tylko organizatorzy ze zweryfikowaną kartą.",
        testHint: "Tryb testowy: wpisz dowolne 16 cyfr, np. 4242 4242 4242 4242.",
        label: "Numer karty",
        submit: "Zweryfikuj kartę",
        done: "Karta zweryfikowana. Możesz tworzyć płatne wydarzenia.",
        create: "Utwórz wydarzenie",
        cardInvalid: "Wpisz 16 cyfr.",
        cardDeclined: "Bank odrzucił kartę.",
      },
    },
  },
};

const merge = (target, source) => {
  for (const [k, v] of Object.entries(source)) {
    if (v && typeof v === "object") merge((target[k] ??= {}), v);
    else target[k] = v;
  }
};

for (const [locale, t] of Object.entries(T)) {
  const file = `messages/${locale}.json`;
  const data = JSON.parse(readFileSync(file, "utf8"));
  merge(data.events.form, t.form);
  merge(data.events.detail, t.detail);
  data.events.review = t.review;
  merge(data.host, t.host);
  writeFileSync(file, JSON.stringify(data, null, 2) + "\n");
}
