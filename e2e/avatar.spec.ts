import { expect, test } from "@playwright/test";
import { ensureUser, seedProfile } from "./helpers";

const PNG = Buffer.from(
  "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==",
  "base64",
);

test("людина із заповненою анкетою без фото додає аватарку в профілі", async ({ page }) => {
  const email = `avatar-${Date.now()}@example.com`;
  await ensureUser(email);
  await seedProfile(email, "Tester", false);
  await page.goto("/login");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill("password123");
  await page.getByRole("button", { name: "Log in" }).click();
  await expect(page).toHaveURL("http://localhost:3100/");

  await page.goto("/me");
  await expect(page.getByText("You don’t appear in matches yet.")).toBeVisible();
  await expect(page.locator('img[src^="/api/photos/"]')).toHaveCount(0);

  // Не фото відхиляється.
  await page.getByTestId("avatar-input").setInputFiles({
    name: "fake.png",
    mimeType: "image/png",
    buffer: Buffer.from("<svg onload=alert(1)>"),
  });
  await expect(page.getByText("Use a JPG, PNG or WebP photo.")).toBeVisible();

  await page.getByTestId("avatar-input").setInputFiles({
    name: "me.png",
    mimeType: "image/png",
    buffer: PNG,
  });
  // Вікно обрізання: можна масштабувати повзунком і зберегти вибрану частину.
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByTestId("crop-area")).toBeVisible();
  await dialog.getByLabel("Zoom").fill("2");
  await dialog.getByRole("button", { name: "Save" }).click();
  await expect(page.locator('img[src^="/api/photos/"]')).toHaveCount(1);
  await expect(page.getByText("You appear in matches.")).toBeVisible();
});
