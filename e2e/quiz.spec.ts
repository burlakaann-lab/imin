import { expect, test } from "@playwright/test";

// Своя кампанія на кожен запуск, щоб лічильники не накопичувались між прогонами.
const CAMPAIGN = `e2e_quiz_${Date.now()}`;

test("квіз-воронка: питання, підсумок, пропозиція й Premium одразу після реєстрації без картки", async ({
  page,
}) => {
  await page.goto(
    `/start?utm_source=meta&utm_campaign=${CAMPAIGN}&utm_term=Women%2025-35&utm_content=video1`,
  );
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

test("трекер реклами: кампанія, воронка квізу й ціна за реєстрацію з внесених витрат", async ({
  page,
  request,
}) => {
  // Випадкові й невідомі кроки не приймаються.
  const bad = await request.post("/api/quiz-event", { data: { session: "x", step: "hack" } });
  expect(bad.status()).toBe(400);

  await page.goto("/login");
  await page.getByLabel("Email").fill("admin@example.com");
  await page.getByLabel("Password").fill("password123");
  await page.getByRole("button", { name: "Log in" }).click();
  await expect(page).toHaveURL("http://localhost:3100/");

  await page.goto("/admin/ads");
  const row = page.getByTestId("ads-table").getByRole("row", { name: new RegExp(CAMPAIGN) });
  await expect(row).toBeVisible();
  // Квіз пройдено до кнопки пропозиції, і зареєструвалась одна людина з цієї кампанії.
  await expect(row.getByRole("cell").nth(1)).toHaveText("1");
  await expect(row.getByRole("cell").nth(3)).toHaveText("1");
  await expect(row.getByRole("cell").nth(4)).toHaveText("1");

  await page.getByLabel(/^Name \(utm_campaign/).fill(CAMPAIGN);
  await page.getByLabel("Amount, zł", { exact: true }).fill("50,5");
  await page.getByRole("button", { name: "Save", exact: true }).click();
  await expect(row.getByRole("cell").nth(7)).toHaveText("50.50 zł");
  await expect(row.getByRole("cell").nth(8)).toHaveText("50.50 zł");

  // Воронка: усі 9 питань пройдені одним сеансом.
  await page.getByRole("link", { name: CAMPAIGN }).click();
  await expect(page.getByTestId("funnel")).toContainText("Question: time");
  await expect(page.getByTestId("funnel").getByRole("listitem").first()).toContainText("100%");

  // Той самий трафік на рівні адсета й оголошення (назви з пробілами стають підкресленням).
  await page.goto("/admin/ads?level=adset");
  const adset = page
    .getByTestId("ads-table")
    .getByRole("row", { name: `${CAMPAIGN} / women_25-35` });
  await expect(adset.getByRole("cell").nth(1)).toHaveText("1");
  await expect(adset.getByRole("cell").nth(4)).toHaveText("1");
  await page.goto("/admin/ads?level=ad");
  await expect(
    page.getByTestId("ads-table").getByRole("row", { name: `${CAMPAIGN} / women_25-35 / video1` }),
  ).toBeVisible();

  // Етапи за період: ціна кожного етапу з витрат і конверсія між етапами.
  await page.goto(`/admin/ads?campaign=${CAMPAIGN}&from=2000-01-01&to=2100-01-01`);
  const stages = page.getByTestId("stages-table");
  await expect(stages.getByRole("row", { name: /Started quiz/ })).toContainText("50.50 zł");
  await expect(stages.getByRole("row", { name: /Registered/ })).toContainText("50.50 zł");
  await expect(stages.getByRole("row", { name: /Clicked button/ })).toContainText("100%");
  // Період у минулому порожній: ні людей, ні витрат.
  await page.goto(`/admin/ads?campaign=${CAMPAIGN}&from=2000-01-01&to=2000-01-02`);
  await expect(stages.getByRole("row", { name: /Started quiz/ })).not.toContainText("50.50 zł");
});
