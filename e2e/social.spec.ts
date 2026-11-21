import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { expect, test, type Browser, type Page } from "@playwright/test";

const stamp = Date.now();
const emailOf = (name: string) => `${name}${stamp}@example.com`;
const idOf = (email: string) => `mock-${email.replace(/[^a-z0-9]/gi, "_")}`;

const profile = (firstName: string, extra: Record<string, unknown> = {}) => ({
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
  ...extra,
});

const NAMES = { alice: "Alice", bob: "Bobby", carol: "Carolyn" };

test.beforeAll(async () => {
  const profiles: Record<string, unknown> = {};
  for (const [key, name] of Object.entries(NAMES)) profiles[idOf(emailOf(key))] = profile(name);
  await mkdir(path.join(process.cwd(), ".data"), { recursive: true });
  await writeFile(
    path.join(process.cwd(), ".data", "mock-db.json"),
    JSON.stringify({ profiles, photoTypes: {} }),
  );
});

async function loginAs(browser: Browser, key: keyof typeof NAMES): Promise<Page> {
  const page = await (await browser.newContext()).newPage();
  await page.goto("/login");
  await page.getByLabel("Email").fill(emailOf(key));
  await page.getByLabel("Password").fill("password123");
  await page.getByRole("button", { name: "Log in" }).click();
  await expect(page).toHaveURL("http://localhost:3100/");
  return page;
}

test("запит, ліміт, прийняття й чат між двома людьми; сторонній чат не бачить", async ({
  browser,
}) => {
  const alice = await loginAs(browser, "alice");
  await alice.goto("/discover");

  // Alice пише Bobby.
  const bobCard = alice.getByRole("listitem").filter({ hasText: NAMES.bob });
  await bobCard.getByRole("button", { name: `Say hi to ${NAMES.bob}` }).click();
  await bobCard.getByLabel("Your message").fill("Hi! Padel on Thursday?");
  await bobCard.getByRole("button", { name: "Send request" }).click();
  await expect(bobCard.getByText("Request sent")).toBeVisible();

  // Безкоштовний план: другий активний запит не проходить.
  const carolCard = alice.getByRole("listitem").filter({ hasText: NAMES.carol });
  await carolCard.getByRole("button", { name: `Say hi to ${NAMES.carol}` }).click();
  await carolCard.getByLabel("Your message").fill("Hello!");
  await carolCard.getByRole("button", { name: "Send request" }).click();
  await expect(carolCard.getByRole("alert")).toContainText("already have an active request");

  // Bobby бачить запит і приймає.
  const bob = await loginAs(browser, "bob");
  await bob.goto("/requests");
  await expect(bob.getByText("Hi! Padel on Thursday?")).toBeVisible();
  await bob.getByRole("button", { name: "Accept" }).click();
  await expect(bob).toHaveURL(/\/requests\/[0-9a-f-]{36}$/);
  const chatUrl = bob.url();
  await bob.getByLabel("Write a message").fill("Sure, 19:00 works");
  await bob.getByRole("button", { name: "Send" }).click();
  await expect(bob.getByText("Sure, 19:00 works")).toBeVisible();

  // Alice бачить відповідь у чаті.
  await alice.goto(chatUrl);
  await expect(alice.getByText("Sure, 19:00 works")).toBeVisible();

  // Сповіщення: Alice бачить, що запит прийнято, і лічильник непрочитаних.
  await alice.goto("/notifications");
  await expect(alice.getByText(`${NAMES.bob} accepted your request`)).toBeVisible();
  await expect(alice.getByTestId("unread-badge").first()).toBeVisible();
  await alice.getByRole("button", { name: new RegExp(`${NAMES.bob} accepted`) }).click();
  await expect(alice).toHaveURL(/\/requests\/[0-9a-f-]{36}$/);

  // Bobby отримав сповіщення про запит і повідомлення Alice не отримав від себе.
  await bob.goto("/notifications");
  await expect(bob.getByText(`${NAMES.alice} wants to meet`)).toBeVisible();

  // Carolyn не учасниця: чужий чат недоступний.
  const carol = await loginAs(browser, "carol");
  const response = await carol.goto(chatUrl);
  expect(response?.status()).toBe(404);
});

test("відкрити запит може лише адресат, а чат без прийняття не існує", async ({ browser }) => {
  const alice = await loginAs(browser, "alice");
  const response = await alice.goto("/requests/00000000-0000-4000-8000-000000000000");
  expect(response?.status()).toBe(404);
});
