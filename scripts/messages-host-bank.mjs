// Одноразово додає тексти кроку «код із банку» в messages/*.json.
import { readFileSync, writeFileSync } from "node:fs";

const T = {
  uk: {
    text: "Банк отримує запит на 0 зл і просить підтвердити картку кодом. Гроші не списуються. Платні події можуть проводити лише організатори, які підтвердили картку через банк.",
    submit: "Надіслати запит у банк",
    bankSent:
      "Банк надіслав код підтвердження для картки •••• {last4}. Запит на 0 зл, гроші не списуються.",
    bankCode: "Код із банку",
    bankTestHint: "Тестовий режим: код 123456.",
    confirm: "Підтвердити",
    bankDeclined: "Банк не підтвердив картку. Перевір код і спробуй ще раз.",
  },
  en: {
    text: "Your bank receives a 0 zł request and asks you to confirm the card with a code. Nothing is charged. Only hosts who confirmed their card with the bank can run paid events.",
    submit: "Send request to the bank",
    bankSent:
      "Your bank sent a confirmation code for the card •••• {last4}. It is a 0 zł request, nothing is charged.",
    bankCode: "Code from the bank",
    bankTestHint: "Test mode: the code is 123456.",
    confirm: "Confirm",
    bankDeclined: "The bank did not confirm the card. Check the code and try again.",
  },
  pl: {
    text: "Bank otrzymuje zapytanie na 0 zł i prosi o potwierdzenie karty kodem. Nic nie jest pobierane. Płatne wydarzenia mogą prowadzić tylko organizatorzy, którzy potwierdzili kartę w banku.",
    submit: "Wyślij zapytanie do banku",
    bankSent:
      "Bank wysłał kod potwierdzający dla karty •••• {last4}. To zapytanie na 0 zł, nic nie jest pobierane.",
    bankCode: "Kod z banku",
    bankTestHint: "Tryb testowy: kod to 123456.",
    confirm: "Potwierdź",
    bankDeclined: "Bank nie potwierdził karty. Sprawdź kod i spróbuj ponownie.",
  },
};

for (const [locale, v] of Object.entries(T)) {
  const file = `messages/${locale}.json`;
  const data = JSON.parse(readFileSync(file, "utf8"));
  Object.assign(data.host.verify, v);
  writeFileSync(file, JSON.stringify(data, null, 2) + "\n");
}
