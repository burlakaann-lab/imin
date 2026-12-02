import { expect, test } from "@playwright/test";
import { ensureUser, removeCreatedUsers } from "./helpers";

test.afterAll(removeCreatedUsers);

// Мінімальний PNG: сервер перевіряє лише сигнатуру файлу.
const PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==",
  "base64",
);

test("нова людина проходить обовʼязкові кроки анкети й потрапляє в підбір", async ({ page }) => {
  const email = `anna-${Date.now()}@example.com`;
  await ensureUser(email);
  // Прийшла з рекламного посилання: мітка запишеться в анкету.
  await page.goto("/start?utm_source=meta&utm_campaign=warsaw_test");
  await page.goto("/login");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill("password123");
  await page.getByRole("button", { name: "Log in" }).click();
  await expect(page).toHaveURL("http://localhost:3100/");

  // Розділи без заповненої анкети ведуть на онбординг.
  await page.goto("/discover");
  await expect(page).toHaveURL(/\/onboarding/);
  await expect(page.getByRole("heading", { name: "About you" })).toBeVisible();

  // Крок 1: неповнолітнього далі не пускає.
  await page.getByLabel("First name").fill("Anna");
  await page.getByLabel("Date of birth").fill("2015-01-01");
  await expect(page.getByRole("button", { name: "Continue" })).toBeDisabled();
  await page.getByLabel("Date of birth").fill("1995-05-05");
  await page
    .getByTestId("photo-input")
    .setInputFiles({ name: "me.png", mimeType: "image/png", buffer: PNG });
  // Спершу відкривається вікно, де обирають частину фото.
  await page.getByRole("dialog").getByRole("button", { name: "Save" }).click();
  await expect(page.locator('img[src^="/api/photos/"]')).toHaveCount(1);

  // Не фото: файл із розширенням .png, але з чужим вмістом, відхиляється.
  await page.getByTestId("photo-input").setInputFiles({
    name: "fake.png",
    mimeType: "image/png",
    buffer: Buffer.from("<svg onload=alert(1)>"),
  });
  await expect(page.getByText("Use a JPG, PNG or WebP photo.")).toBeVisible();
  // Питання «звідки дізналась» необов'язкове, але відповідь зберігається.
  await page.getByRole("button", { name: "TikTok" }).click();
  await page.getByRole("button", { name: "Continue" }).click();

  // Крок 2
  await expect(page.getByRole("heading", { name: "Where in Warsaw" })).toBeVisible();
  await page.getByRole("button", { name: "Mokotów" }).click();
  // Можна обрати кілька районів, але не більше п’яти.
  await page.getByRole("button", { name: "Ursynów" }).click();
  await page.getByRole("button", { name: "Wola" }).click();
  await page.getByRole("button", { name: "Praga-Północ" }).click();
  await page.getByRole("button", { name: "Ochota" }).click();
  await expect(page.getByRole("button", { name: "Bielany" })).toBeDisabled();
  await page.getByRole("button", { name: "Continue" }).click();

  // Крок 3: пошук мови
  await expect(page.getByRole("heading", { name: "Languages" })).toBeVisible();
  await page.getByLabel("Search languages").fill("polish");
  await page.getByRole("button", { name: /^Polish/ }).click();
  await page.getByRole("button", { name: "Continue" }).click();
  // Обовʼязкові кроки йдуть підряд: після мов одразу питання про те, що шукаєш.
  await expect(page.getByRole("heading", { name: "What are you looking for" })).toBeVisible();
  await expect(page.getByText("Step 4 of 6", { exact: false })).toBeVisible();

  // Перезавантаження: анкета продовжується з першого незаповненого обовʼязкового кроку.
  await page.goto("/onboarding");
  await expect(page.getByRole("heading", { name: "What are you looking for" })).toBeVisible();

  await page.getByRole("button", { name: "Friends for regular activities" }).click();
  await page.getByRole("button", { name: "Continue" }).click();

  // Крок 6: заняття й рівень у спорті
  await expect(page.getByRole("heading", { name: "Activities" })).toBeVisible();
  await page.getByRole("button", { name: "Padel" }).click();
  // Менш популярні теги не займають екран, їх знаходять пошуком.
  await expect(page.getByRole("button", { name: "Pottery" })).toHaveCount(0);
  await page.getByLabel("Search tags").fill("pott");
  await page.getByRole("button", { name: "Pottery" }).click();
  await page.getByLabel("Search tags").fill("");
  await expect(page.getByRole("button", { name: "Pottery" })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await expect(page.getByText("Your level in sports")).toBeVisible();
  await page.getByRole("button", { name: "Continue" }).click();

  // Крок 8
  await expect(page.getByRole("heading", { name: "When are you free" })).toBeVisible();
  await page.getByRole("button", { name: "Weekdays, Evening" }).click();
  await page.getByRole("button", { name: "Weekly" }).click();

  // Останній обовʼязковий крок: кнопка «Finish» веде одразу в профіль, решта анкети чекає на потім.
  await page.getByRole("button", { name: "Finish" }).click();
  await expect(page).toHaveURL(/\/me$/);
  await expect(page.getByRole("heading", { name: "Anna" })).toBeVisible();
  await expect(page.getByText("You appear in matches.")).toBeVisible();

  await page.goto("/discover");
  await expect(page).toHaveURL(/\/discover$/);

  // Стиль: три питання з готовими відповідями замість повзунків, вибір збережений.
  await page.goto("/onboarding?step=10");
  await expect(page.getByRole("heading", { name: "What you’re like at meetups" })).toBeVisible();
  await expect(page.locator('input[type="range"]')).toHaveCount(0);
  await page.getByRole("button", { name: "Calm: coffee, a chat, no noise" }).click();
  await page.getByRole("button", { name: "It varies, depends on the people" }).click();
  await page.getByRole("button", { name: "I can jump in with half an hour’s notice" }).click();
  await page.getByRole("button", { name: "Sometimes" }).click();
  await page.getByRole("button", { name: "Continue" }).click();
  await page.goto("/onboarding?step=10");
  await expect(
    page.getByRole("button", { name: "I can jump in with half an hour’s notice" }),
  ).toHaveAttribute("aria-pressed", "true");

  // Premium не видається сам: після заповнення анкети з'являється кнопка «Забрати».
  await page.goto("/premium");
  await expect(page.getByTestId("premium-active")).toHaveCount(0);
  await page.getByRole("button", { name: "Claim 3 months free" }).click();
  await expect(page.getByTestId("premium-active")).toContainText("Premium is active until");
  await expect(page.getByTestId("founder-badge")).toContainText("among the first 200");
  await expect(page.getByTestId("claim-offer")).toHaveCount(0);
  await page.goto("/me");
  await expect(page.getByTestId("offer-claimed")).toContainText("Premium is active until");
});

test("сторінка верифікації показує стан email і телефону", async ({ page }) => {
  const verifyEmail = `v-${Date.now()}@example.com`;
  await ensureUser(verifyEmail);
  await page.goto("/login");
  await page.getByLabel("Email").fill(verifyEmail);
  await page.getByLabel("Password").fill("password123");
  await page.getByRole("button", { name: "Log in" }).click();
  await expect(page).toHaveURL("http://localhost:3100/");
  await page.goto("/verification");
  await expect(page.getByRole("heading", { name: "Verification" })).toBeVisible();
  await expect(page.getByText("Not added")).toBeVisible();
  await expect(page.getByText("All set. You can send requests and join events.")).toBeVisible();
});

test("фото недоступне без входу", async ({ request }) => {
  const response = await request.get("/api/photos/00000000-0000-0000-0000-000000000000");
  expect(response.status()).toBe(401);
});

test("адмінка показує, звідки люди дізнались про Imin", async ({ page }) => {
  await ensureUser("admin@example.com");
  await page.goto("/login");
  await page.getByLabel("Email").fill("admin@example.com");
  await page.getByLabel("Password").fill("password123");
  await page.getByRole("button", { name: "Log in" }).click();
  await expect(page).toHaveURL("http://localhost:3100/");
  await page.goto("/admin");
  await expect(page.getByTestId("referrals")).toContainText("TikTok");
  await expect(page.getByTestId("referrals")).toContainText("meta");
  const csv = await page.request.get("/api/admin/referrals");
  expect(csv.status()).toBe(200);
  expect(await csv.text()).toContain("created_at,source,other,utm_source,utm_campaign");
});

test("CSV зі статистикою недоступний без входу", async ({ request }) => {
  expect((await request.get("/api/admin/referrals")).status()).toBe(404);
});
