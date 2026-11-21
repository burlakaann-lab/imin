import { expect, test } from "@playwright/test";

test("забув пароль: посилання з логіна, лист «надіслано» однакове для будь-якої пошти", async ({
  page,
}) => {
  await page.goto("/login");
  await page.getByRole("link", { name: "Forgot password?" }).click();
  await expect(page).toHaveURL(/\/forgot-password$/);

  await page.getByLabel("Email").fill("someone@example.com");
  await page.getByRole("button", { name: "Send reset link" }).click();
  await expect(page.getByText("If this email has an account", { exact: false })).toBeVisible();
});

test("форма нового пароля закрита без сесії, а з сесією перевіряє збіг паролів", async ({
  page,
}) => {
  await page.goto("/reset-password");
  await expect(page).toHaveURL(/\/login/);

  await page.getByLabel("Email").fill(`reset${Date.now()}@example.com`);
  await page.getByLabel("Password").fill("password123");
  await page.getByRole("button", { name: "Log in" }).click();
  // Після входу людину повертає на форму нового пароля.
  await expect(page).toHaveURL(/\/reset-password$/);
  await page.getByLabel("New password").fill("newpassword1");
  await page.getByLabel("Repeat the password").fill("different123");
  await page.getByRole("button", { name: "Save password" }).click();
  await expect(page.getByText("The passwords don’t match.")).toBeVisible();
  // Після помилки форма очищується, тож вводимо обидва поля знову.
  await page.getByLabel("New password").fill("newpassword1");
  await page.getByLabel("Repeat the password").fill("newpassword1");
  await page.getByRole("button", { name: "Save password" }).click();
  await expect(page).toHaveURL(/\/\?passwordChanged=1$/);
});
