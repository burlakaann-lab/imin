import { expect, test } from "@playwright/test";

test("трекер реклами: окрема сторінка входу з логіном і паролем для команди", async ({ page }) => {
  // Без входу кидає на сторінку входу.
  await page.goto("/tracker");
  await expect(page).toHaveURL(/\/tracker\/login$/);

  // Логін не email: слово без «@» приймається, а неправильний пароль не пускає.
  await page.getByLabel("Login").fill("team");
  await page.getByLabel("Password").fill("nope");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page.getByText("Wrong login or password")).toBeVisible();

  await page.getByLabel("Password").fill("e2e-pass");
  await page.getByRole("button", { name: "Sign in" }).click();
  await expect(page).toHaveURL(/\/tracker$/);

  // Можна внести витрату, а адмінка застосунку цим входом не відкривається.
  const campaign = `e2e_team_${Date.now()}`;
  await page.getByLabel(/^Name \(utm_campaign/).fill(campaign);
  await page.getByLabel("Amount, zł", { exact: true }).fill("12,5");
  await page.getByRole("button", { name: "Save", exact: true }).click();
  const row = page.getByTestId("ads-table").getByRole("row", { name: new RegExp(campaign) });
  await expect(row).toContainText("12.50 zł", { timeout: 15_000 });
  // По днях: відкриваємо кампанію, вписуємо суму на сьогодні прямо в рядку дня, без назви кампанії.
  await row.getByRole("link", { name: campaign }).click();
  const days = page.getByTestId("days-table");
  await expect(days).toBeVisible();
  await days
    .getByLabel(/^Amount, zł:/)
    .first()
    .fill("20");
  await days
    .getByRole("button", { name: /^Save:/ })
    .first()
    .click();
  await expect(days.getByRole("row").nth(1)).toContainText("20 zł", { timeout: 15_000 });
  const admin = await page.request.get("/admin", { maxRedirects: 0 });
  expect(admin.status()).toBe(307);

  // Вихід закриває трекер.
  await page.getByRole("button", { name: "Sign out" }).click();
  await expect(page).toHaveURL(/\/tracker\/login$/);
  await page.goto("/tracker");
  await expect(page).toHaveURL(/\/tracker\/login$/);
});
