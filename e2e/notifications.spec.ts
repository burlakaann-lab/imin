import { expect, test } from "@playwright/test";

const email = `notif${Date.now()}@example.com`;

test("налаштування сповіщень зберігаються, сторінка закрита без входу", async ({
  page,
  request,
}) => {
  const anon = await request.get("/notifications", { maxRedirects: 0 });
  expect([302, 303, 307, 308]).toContain(anon.status());

  await page.goto("/login");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill("password123");
  await page.getByRole("button", { name: "Log in" }).click();
  await expect(page).toHaveURL("http://localhost:3100/");

  await page.goto("/notifications");
  await expect(page.getByText("Nothing here yet.")).toBeVisible();

  await page.goto("/settings/notifications");
  await page.getByLabel("Chat messages").uncheck();
  await page.getByLabel("From").fill("23:00");
  await page.getByRole("button", { name: "Save" }).click();
  await expect(page.getByText("Saved.")).toBeVisible();

  await page.reload();
  await expect(page.getByLabel("Chat messages")).not.toBeChecked();
  await expect(page.getByLabel("From")).toHaveValue("23:00");
  await expect(page.getByLabel("New request")).toBeChecked();
});
