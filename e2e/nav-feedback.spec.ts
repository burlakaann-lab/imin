import { expect, test } from "@playwright/test";

test("під час переходу посередині з'являється крутилка", async ({ page }) => {
  await page.goto("/");
  // Затримуємо відповідь сервера на перехід, щоб крутилка встигла з'явитися.
  await page.route(/\/events(\?|$)/, async (route) => {
    if (route.request().headers()["rsc"]) await new Promise((r) => setTimeout(r, 1500));
    await route.continue();
  });
  await page.getByRole("link", { name: "Events" }).first().click();
  await expect(page.getByRole("status", { name: "Loading…" })).toBeVisible();
  await expect(page).toHaveURL(/\/events$/);
  await expect(page.getByRole("status", { name: "Loading…" })).toHaveCount(0);
});
