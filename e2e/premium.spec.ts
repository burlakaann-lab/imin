import { mkdir, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { expect, test } from "@playwright/test";
import { seedProfile } from "./helpers";

const stamp = Date.now();
const email = `prem${stamp}@example.com`;
const id = `mock-${email.replace(/[^a-z0-9]/gi, "_")}`;

test.beforeAll(async () => {
  const dir = path.join(process.cwd(), ".data");
  await mkdir(dir, { recursive: true });
  await writeFile(path.join(dir, "mock-db.json"), JSON.stringify({ profiles: {}, photoTypes: {} }));
  for (const f of ["mock-plans.json", "mock-events.json"])
    await rm(path.join(dir, f), { force: true });
  void id;
  await seedProfile(email);
});

test("Premium: картка, підписка, скасування з доступом до кінця періоду", async ({ page }) => {
  await page.goto("/login");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill("password123");
  await page.getByRole("button", { name: "Log in" }).click();
  await expect(page).toHaveURL("http://localhost:3100/");

  // Головна пропонує оформити Premium і показує лічильник засновників.
  await expect(page.getByText("Special offer", { exact: false })).toContainText(/\d+ spots left/);
  await page.getByRole("link", { name: "Upgrade to Premium" }).click();
  await expect(page).toHaveURL(/\/premium$/);
  await expect(page.getByTestId("premium-active")).toHaveCount(0);

  // Без картки спершу просить картку, а потім вмикає Premium.
  await page.getByLabel("Add a card").fill("4242 4242 4242 4242");
  // Три тарифи: квартал обрано за замовчуванням, а рік дешевший за місяць.
  await expect(page.getByRole("radio", { name: /Quarter/ })).toBeChecked();
  await page.getByText("Year", { exact: true }).click();
  await expect(page.getByRole("radio", { name: /Year/ })).toBeChecked();
  await page.getByText("Quarter", { exact: true }).click();
  await page.getByRole("button", { name: "Save card and start Premium · 69 zł" }).click();
  await expect(page.getByTestId("premium-active")).toContainText("Premium is active until");
  await expect(page.getByText("Renews on", { exact: false })).toBeVisible();

  // Скасування лишає Premium до кінця періоду.
  await page.getByRole("button", { name: "Cancel subscription" }).click();
  await expect(page.getByText("The subscription is cancelled.", { exact: false })).toBeVisible();
  await expect(page.getByTestId("premium-active")).toBeVisible();

  // Головна тепер показує, що Premium активний, а банер засновників зник.
  await page.goto("/");
  await expect(page.getByRole("link", { name: "Premium is active" })).toBeVisible();
  await expect(page.getByText("Special offer")).toHaveCount(0);
});

test("сторінка Premium закрита без входу", async ({ request }) => {
  const response = await request.get("/premium", { maxRedirects: 0 });
  expect([302, 303, 307, 308]).toContain(response.status());
});
