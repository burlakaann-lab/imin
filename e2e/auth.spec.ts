import { expect, test } from "@playwright/test";

test("закритий розділ відправляє на вхід і повертає назад після входу по email", async ({
  page,
}) => {
  await page.goto("/discover");
  await expect(page).toHaveURL(/\/login\?next=%2Fdiscover/);

  await page.getByLabel("Email").fill("anna@example.com");
  await page.getByLabel("Password").fill("password123");
  await page.getByRole("button", { name: "Log in" }).click();

  await expect(page).toHaveURL(/\/discover$/);
  await page.goto("/settings");
  await expect(page.getByText("anna@example.com")).toBeVisible();

  await page.getByRole("button", { name: "Log out" }).click();
  await expect(page).toHaveURL(/\/login/);
  await page.goto("/events");
  await expect(page).toHaveURL(/\/login\?next=%2Fevents/);
});

test("вхід за телефоном: код 123456 у мок-режимі, неправильний код відхиляється", async ({
  page,
}) => {
  await page.goto("/login");
  await page.getByRole("tab", { name: "Phone" }).click();
  await page.getByLabel("Phone number").fill("+48 600 000 000");
  await page.getByRole("checkbox").check();
  await page.getByRole("button", { name: "Send code" }).click();

  await page.getByLabel("6-digit code").fill("000000");
  await page.getByRole("button", { name: "Confirm" }).click();
  await expect(page.getByText("The code is wrong or expired.")).toBeVisible();

  await page.getByLabel("6-digit code").fill("123456");
  await page.getByRole("button", { name: "Confirm" }).click();
  await expect(page).toHaveURL(/localhost:3100\/$/);
});

test("реєстрація вимагає згоди з умовами, а вхід через Google працює в мок-режимі", async ({
  page,
}) => {
  await page.goto("/signup");
  await page.getByLabel("Email").fill("new@example.com");
  await page.getByLabel("Password").fill("password123");
  const consent = page.getByRole("checkbox");
  await expect(consent).toHaveAttribute("required", "");

  await page.getByRole("button", { name: "Continue with Google" }).click();
  await expect(page).toHaveURL(/localhost:3100\/$/);
});
