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
