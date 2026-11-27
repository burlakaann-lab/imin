import { expect, test } from "@playwright/test";

test("квіз-воронка: питання, підсумок, пропозиція й Premium одразу після реєстрації без картки", async ({
  page,
}) => {
  await page.goto("/start");
  await expect(page.getByRole("heading", { name: /Ever cancelled plans/ })).toBeVisible();
  await page.getByRole("button", { name: "Take the quiz" }).click();

  const single = async (title: RegExp, option: string) => {
    await expect(page.getByRole("heading", { name: title })).toBeVisible();
    await page.getByRole("button", { name: option }).click();
  };

  await single(/How long have you been/, "1–3 years");
  await single(/Has it happened/, "Yes, almost every week");
  // Факт із нашого опитування.
  await expect(page.getByRole("heading", { name: "A lot of people know this" })).toBeVisible();
  await page.getByRole("button", { name: "Next", exact: true }).click();
  await single(/How did it usually end/, "I stayed home and the evening was lost");

  await expect(page.getByRole("heading", { name: /What gets in the way/ })).toBeVisible();
  await page.getByRole("button", { name: "I don’t know new people" }).click();
  await page.getByRole("button", { name: "I’m shy to message first" }).click();
  await page.getByRole("button", { name: "Next", exact: true }).click();

  await single(/How many people in Warsaw/, "1–2");
  await expect(
    page.getByRole("heading", { name: "Friends don’t appear on their own" }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Next", exact: true }).click();
  await single(/meet people by interests/, "Yes, very much");

  await expect(
    page.getByRole("heading", { name: /What would you go to meetups for/ }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Language practice" }).click();
  await page.getByRole("button", { name: "Coffee and a chat" }).click();
  await page.getByRole("button", { name: "Next", exact: true }).click();

  await single(/Which format/, "A group of 3–5");
  await expect(page.getByRole("heading", { name: /What would make you trust/ })).toBeVisible();
  await page.getByRole("button", { name: "Verified profiles" }).click();
  await page.getByRole("button", { name: "Next", exact: true }).click();

  // Дзеркало: щотижня = 48 вечорів на рік, а біль зі списку закрито.
  await expect(page.getByTestId("mirror-evenings")).toContainText("48");
  await expect(
    page.getByText("Matching by interests, language and age", { exact: false }),
  ).toBeVisible();
  await page.getByRole("button", { name: "Yes, show me how" }).click();

  // Пропозиція: стара ціна закреслена, нова нуль, без картки.
  await expect(page.getByTestId("old-price")).toHaveText("87 zł");
  await expect(page.getByTestId("new-price")).toHaveText("0 zł");
  await expect(page.getByText("No card.", { exact: false })).toBeVisible();
  await page.getByRole("link", { name: /Get 3 months free/ }).click();

  // Лише реєстрація, Premium сам не вмикається: його забирають кнопкою після анкети.
  await expect(page).toHaveURL(/\/signup/);
  const email = `quiz${Date.now()}@example.com`;
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill("password123");
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: "Sign up" }).click();
  await expect(page).toHaveURL(/\/onboarding/);
  await page.goto("/premium");
  await expect(page.getByTestId("premium-active")).toHaveCount(0);
  await expect(page.getByTestId("claim-offer")).toHaveCount(0); // анкета ще не заповнена
});
