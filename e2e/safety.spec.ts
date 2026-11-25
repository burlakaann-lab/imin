import { mkdir, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { expect, test, type Browser, type Page } from "@playwright/test";

const stamp = Date.now();
const emailOf = (name: string) => `${name}${stamp}@example.com`;
const idOf = (email: string) => `mock-${email.replace(/[^a-z0-9]/gi, "_")}`;

const profile = (firstName: string) => ({
  locale: "en",
  firstName,
  birthDate: "1994-03-03",
  gender: "woman",
  district: "mokotow",
  languages: [{ code: "en", level: "fluent" }],
  timeInCity: "y1to3",
  reason: "work",
  lookingFor: ["regular_friends"],
  activities: [{ key: "padel", level: "beginner" }],
  topics: [],
  availability: [{ day: "weekday", slot: "evening" }],
  frequency: "weekly",
  groupSizes: [],
  format: null,
  styleCalm: null,
  styleSocial: null,
  stylePlan: null,
  alcohol: null,
  alcoholComfortable: null,
  matters: [],
  womenOnlyGroups: false,
  comfortConfirmed: false,
  about: null,
  idealEvening: null,
  photos: [{ id: `photo-${firstName}`, position: 0 }],
});

const NAMES = { ann: "Annika", ben: "Benedykt", cat: "Catalina" };

test.beforeAll(async () => {
  const dir = path.join(process.cwd(), ".data");
  await mkdir(dir, { recursive: true });
  const profiles: Record<string, unknown> = {};
  for (const [key, name] of Object.entries(NAMES)) profiles[idOf(emailOf(key))] = profile(name);
  await writeFile(path.join(dir, "mock-db.json"), JSON.stringify({ profiles, photoTypes: {} }));
  for (const f of [
    "mock-safety.json",
    "mock-events.json",
    "mock-notifications.json",
    "mock-plans.json",
  ])
    await rm(path.join(dir, f), { force: true });
});

async function login(browser: Browser, email: string): Promise<Page> {
  const page = await (await browser.newContext()).newPage();
  await page.goto("/login");
  await page.getByLabel("Email").fill(email);
  await page.getByLabel("Password").fill("password123");
  await page.getByRole("button", { name: "Log in" }).click();
  await expect(page).toHaveURL("http://localhost:3100/");
  return page;
}

test("скарга, блокування, адмінка, призупинення, експорт і видалення", async ({ browser }) => {
  const ann = await login(browser, emailOf("ann"));
  await ann.goto("/discover");

  // Скарга на людину.
  const cat = ann.getByRole("listitem").filter({ hasText: NAMES.cat });
  await cat.getByRole("button", { name: "Report or block" }).click();
  await cat.getByLabel("Reason").selectOption("spam");
  await cat.getByLabel("Details (optional)").fill("Sends ads");
  await cat.getByRole("button", { name: "Send report" }).click();
  await expect(cat.getByText("Thanks. We’ll review it.")).toBeVisible();

  // Блокування: Catalina зникає з підбору Annika, а Annika з підбору Catalina.
  const ben = ann.getByRole("listitem").filter({ hasText: NAMES.ben });
  await ben.getByRole("button", { name: "Report or block" }).click();
  await ben.getByRole("button", { name: "Block this person" }).click();
  // Після блокування картка або показує «Blocked.», або вже зникла зі списку (залежить від швидкості оновлення).
  await expect
    .poll(
      async () =>
        (await ben.getByText("Blocked.", { exact: false }).count()) +
        ((await ben.count()) === 0 ? 1 : 0),
    )
    .toBeGreaterThan(0);
  await ann.reload();
  await expect(ann.getByText(NAMES.ben)).toHaveCount(0);
  const benPage = await login(browser, emailOf("ben"));
  await benPage.goto("/discover");
  await expect(benPage.getByText(NAMES.ann)).toHaveCount(0);

  // Звичайна людина не бачить адмінку.
  expect((await ann.goto("/admin"))?.status()).toBe(404);

  // Адмін бачить скаргу й вирішує її.
  const admin = await login(browser, "admin@example.com");
  await admin.goto("/admin");
  const row = admin.getByTestId("report-row");
  await expect(row).toHaveCount(1);
  await expect(row).toContainText("Sends ads");
  await row.getByRole("button", { name: "Resolve" }).click();
  await expect(admin.getByText("No open reports.")).toBeVisible();
  await expect(admin.getByText("report_resolved")).toBeVisible();

  // Призупинення: Catalina не може користуватись застосунком.
  await admin.getByLabel("Search by name, email or id").fill(NAMES.cat);
  await admin.getByRole("button", { name: "Find" }).click();
  await admin
    .getByTestId("user-row")
    .filter({ hasText: NAMES.cat })
    .getByRole("button", { name: "Pause" })
    .click();
  const catPage = await login(browser, emailOf("cat"));
  await catPage.goto("/discover");
  await expect(catPage).toHaveURL(/\/suspended$/);
  await expect(catPage.getByRole("heading", { name: "Your account is paused" })).toBeVisible();

  // Експорт власних даних.
  const exported = await ann.request.get("/api/account/export");
  expect(exported.status()).toBe(200);
  const body = await exported.json();
  expect(body.account.email).toBe(emailOf("ann"));
  expect(body.safety.blocked).toHaveLength(1);
  expect(body.safety.reportsFiled).toHaveLength(1);

  // Видалення акаунта: потрібне слово підтвердження.
  await ann.goto("/settings");
  await ann.getByLabel("Type DELETE to confirm").fill("nope");
  await ann.getByRole("button", { name: "Delete my account permanently" }).click();
  await expect(ann.getByText("Type DELETE to confirm.", { exact: true })).toBeVisible();
  await ann.getByLabel("Type DELETE to confirm").fill("DELETE");
  await ann.getByRole("button", { name: "Delete my account permanently" }).click();
  await expect(ann).toHaveURL(/\/login/);
  const after = await ann.goto("/discover");
  expect(after?.url()).toContain("/login");
});

test("юридичні сторінки мають позначку чернетки, експорт закритий без входу", async ({
  page,
  request,
}) => {
  for (const doc of ["/terms", "/privacy", "/cookies"]) {
    await page.goto(doc);
    await expect(page.getByTestId("legal-draft")).toContainText("DRAFT: needs legal review");
  }
  await page.goto("/safety");
  await expect(page.getByRole("heading", { name: "Safety tips" })).toBeVisible();
  expect((await request.get("/api/account/export")).status()).toBe(401);
});
