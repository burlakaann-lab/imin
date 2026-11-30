import { expect, test } from "@playwright/test";
import { ensureUser, seedProfile } from "./helpers";

const IPHONE =
  "Mozilla/5.0 (iPhone; CPU iPhone OS 17_0 like Mac OS X) AppleWebKit/605.1.15 (KHTML, like Gecko) Version/17.0 Mobile/15E148 Safari/604.1";

async function login(page: import("@playwright/test").Page, email: string) {
  await ensureUser(email);
  await seedProfile(email);
  await page.goto("/login");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill("password123");
  await page.getByRole("button", { name: "Log in" }).click();
  await expect(page).toHaveURL("http://localhost:3100/");
}

test("iPhone: підказка «На екран Додому» на головній, її можна закрити", async ({ browser }) => {
  const context = await browser.newContext({ userAgent: IPHONE, hasTouch: true });
  const page = await context.newPage();
  await login(page, `pwa-${Date.now()}@example.com`);
  const prompt = page.getByTestId("install-prompt");
  await expect(prompt).toContainText("Add Imin to your home screen");
  await expect(prompt).toContainText("Add to Home Screen");
  await prompt.getByRole("button", { name: "Close" }).click();
  await expect(prompt).toHaveCount(0);
  await page.reload();
  await expect(page.getByTestId("install-prompt")).toHaveCount(0);
  // У налаштуваннях підказка лишається.
  await page.goto("/settings");
  await expect(page.getByTestId("install-prompt")).toBeVisible();
  await context.close();
});

test("на комп'ютері пропозиції встановити немає", async ({ page }) => {
  await login(page, `pwa-desktop-${Date.now()}@example.com`);
  await expect(page.getByTestId("install-prompt")).toHaveCount(0);
});

test("маніфест дозволяє встановлення", async ({ request }) => {
  const manifest = await (await request.get("/manifest.webmanifest")).json();
  expect(manifest.display).toBe("standalone");
  expect(manifest.icons.length).toBeGreaterThanOrEqual(2);
});
