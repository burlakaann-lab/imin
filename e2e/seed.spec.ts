import { execFileSync } from "node:child_process";
import { expect, test } from "@playwright/test";

// Прогін демо-даних у мок-режимі: після seed людина бачить людей, події й учасників спільнот.
test.beforeAll(() => {
  execFileSync("node", ["scripts/seed.mjs"], { stdio: "ignore" });
});
test.afterAll(() => {
  execFileSync("node", ["scripts/seed.mjs", "--purge"], { stdio: "ignore" });
});

test("після seed демо-акаунт бачить підбір, події й людей у спільноті", async ({ page }) => {
  await page.goto("/login");
  await page.getByLabel("Email").fill("demo1@imin.demo");
  await page.getByLabel("Password").fill("password123");
  await page.getByRole("button", { name: "Log in" }).click();
  await expect(page).toHaveURL("http://localhost:3100/");

  await page.goto("/discover");
  await expect(page.getByRole("listitem").filter({ hasText: "Say hi to" }).first()).toBeVisible();

  await page.goto("/events");
  await expect(page.getByRole("link", { name: /Padel for beginners/ })).toBeVisible();

  await page.goto("/communities");
  await expect(page.getByText("Padel Warsaw")).toBeVisible();
  await expect(page.getByText(/\d+ members/).first()).toBeVisible();
});
