import { expect, test } from "@playwright/test";

test("піксель Meta не вантажиться без згоди й вмикається після «Прийняти всі»", async ({
  page,
}) => {
  await page.route("https://connect.facebook.net/**", (route) =>
    route.fulfill({ contentType: "application/javascript", body: "" }),
  );
  await page.goto("/start");
  await expect(page.getByRole("button", { name: "Necessary only" })).toBeVisible();
  await expect(page.locator("script#meta-pixel")).toHaveCount(0);

  await page.getByRole("button", { name: "Necessary only" }).click();
  await expect(page.getByRole("button", { name: "Accept all" })).toHaveCount(0);
  await page.reload();
  await expect(page.locator("script#meta-pixel")).toHaveCount(0);
});

test("після «Прийняти всі» піксель підключається з id", async ({ page }) => {
  await page.route("https://connect.facebook.net/**", (route) =>
    route.fulfill({ contentType: "application/javascript", body: "" }),
  );
  await page.goto("/start");
  await page.getByRole("button", { name: "Accept all" }).click();
  const pixel = page.locator("script#meta-pixel");
  await expect(pixel).toHaveCount(1);
  expect(await pixel.innerHTML()).toContain("1626679045399706");
  await page.reload();
  await expect(page.locator("script#meta-pixel")).toHaveCount(1);
});

test("реєстрація надсилає подію CompleteRegistration у піксель", async ({ page }) => {
  await page.route("https://connect.facebook.net/**", (route) =>
    route.fulfill({ contentType: "application/javascript", body: "" }),
  );
  await page.addInitScript(() => localStorage.setItem("imin-cookie-ok", "all"));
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
  // Подія надсилається один раз: адреса очищується від ?registered=1.
  await expect(page).not.toHaveURL(/registered=1/);
});
