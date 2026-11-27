import { expect, test } from "@playwright/test";

const stubFacebook = (page: import("@playwright/test").Page) =>
  page.route("https://connect.facebook.net/**", (route) =>
    route.fulfill({ contentType: "application/javascript", body: "" }),
  );

test("піксель Meta працює в усіх одразу, без згоди, а банер лише повідомляє", async ({ page }) => {
  await stubFacebook(page);
  await page.goto("/start");
  const pixel = page.locator("script#meta-pixel");
  await expect(pixel).toHaveCount(1);
  expect(await pixel.innerHTML()).toContain("1626679045399706");
  await expect(page.getByRole("button", { name: "Necessary only" })).toHaveCount(0);
  await page.getByRole("button", { name: "OK" }).click();
  await expect(page.getByRole("button", { name: "OK" })).toHaveCount(0);
  await page.reload();
  await expect(page.locator("script#meta-pixel")).toHaveCount(1);
});

test("реєстрація надсилає подію CompleteRegistration у піксель", async ({ page }) => {
  await stubFacebook(page);
  await page.goto("/signup");
  await page.getByLabel("Email").fill(`px-${Date.now()}@example.com`);
  await page.getByLabel("Password").fill("password123");
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: "Sign up" }).click();
  await expect(page).toHaveURL(/\/onboarding/);
  await expect
    .poll(() =>
      page.evaluate(() =>
        JSON.stringify((window as unknown as { fbq?: { queue?: unknown[] } }).fbq?.queue ?? []),
      ),
    )
    .toContain("CompleteRegistration");
});

test("сторінка містить мета-тег підтвердження домену для Meta", async ({ page }) => {
  await page.goto("/start");
  await expect(page.locator('meta[name="facebook-domain-verification"]')).toHaveAttribute(
    "content",
    "woo9qo7og7l815cfwxb48urysl6cfc",
  );
});
