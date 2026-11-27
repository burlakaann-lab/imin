import { expect, test } from "@playwright/test";

test("трекер реклами: окремий логін і пароль для команди", async ({ browser, request }) => {
  // Без пароля або з чужим пароль не пускає.
  expect((await request.get("/tracker")).status()).toBe(401);
  const wrong = await browser.newContext({
    httpCredentials: { username: "team", password: "nope" },
  });
  expect((await wrong.request.get("/tracker")).status()).toBe(401);
  await wrong.close();

  // З правильним бачить таблицю, може вносити витрати й не бачить адмінки застосунку.
  const ctx = await browser.newContext({
    httpCredentials: { username: "team", password: "e2e-pass" },
  });
  const page = await ctx.newPage();
  await page.goto("/tracker");
  await expect(page.getByRole("heading", { name: /Ad|Реклам|Reklam/ }).first()).toBeVisible();
  const campaign = `e2e_team_${Date.now()}`;
  await page.getByLabel(/campaign|кампані|kampani/i).fill(campaign);
  await page.getByLabel(/amount|сума|kwota/i).fill("12,5");
  await page.getByRole("button", { name: /save|зберегти|zapisz/i }).click();
  await expect(page.getByTestId("ads-table")).toContainText(campaign);
  // Адмінка застосунку цим логіном не відкривається: кидає на вхід.
  expect((await ctx.request.get("/admin", { maxRedirects: 0 })).status()).toBe(307);
  await ctx.close();
});
