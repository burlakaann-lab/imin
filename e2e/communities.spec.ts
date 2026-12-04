import { mkdir, rm, writeFile } from "node:fs/promises";
import path from "node:path";
import { expect, test, type Browser, type Page } from "@playwright/test";

const stamp = Date.now();
const emailOf = (n: string) => `${n}${stamp}@example.com`;
const idOf = (e: string) => `mock-${e.replace(/[^a-z0-9]/gi, "_")}`;

const person = (firstName: string) => ({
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

const NAMES = { admin: "Admy", member: "Memby", outsider: "Outy" } as const;

test.beforeAll(async () => {
  const dir = path.join(process.cwd(), ".data");
  await mkdir(dir, { recursive: true });
  const profiles: Record<string, unknown> = {};
  for (const [k, n] of Object.entries(NAMES)) profiles[idOf(emailOf(k))] = person(n);
  await writeFile(path.join(dir, "mock-db.json"), JSON.stringify({ profiles, photoTypes: {} }));
  for (const f of ["mock-communities.json", "mock-events.json"])
    await rm(path.join(dir, f), { force: true });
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

test("є чотири стартові спільноти", async ({ browser }) => {
  const page = await loginAs(browser, "outsider");
  await page.goto("/communities");
  for (const name of [
    "Newcomers in Warsaw",
    "Padel Warsaw",
    "Chess club",
    "English speaking club",
  ]) {
    await expect(page.getByRole("heading", { name })).toBeVisible();
  }
});

test("створення, вступ, груповий чат, подія спільноти й видалення учасника", async ({
  browser,
}) => {
  const admin = await loginAs(browser, "admin");
  await admin.goto("/communities/new");
  await admin.getByLabel("Name", { exact: true }).fill("Quiz night Warsaw");
  await admin.getByLabel("What is it about?").fill("Weekly pub quiz for friendly people.");
  await admin.getByRole("button", { name: "Create community" }).click();
  await expect(admin).toHaveURL(/\/communities\/[0-9a-f-]{36}$/);
  const url = admin.url();
  await admin.getByRole("button", { name: /members/ }).click();
  await expect(admin.getByText("Admin", { exact: true })).toBeVisible();
  // Адмін не бачить кнопки виходу.
  await expect(admin.getByRole("button", { name: "Leave community" })).toHaveCount(0);

  // Сторонній бачить спільноту, але не чат і не склад.
  const outsider = await loginAs(browser, "outsider");
  await outsider.goto(url);
  await expect(outsider.getByRole("button", { name: "Join community" })).toBeVisible();
  await expect(outsider.getByText("Group chat")).toHaveCount(0);
  await expect(outsider.getByText("Memby")).toHaveCount(0);

  // Учасник вступає й пише.
  const member = await loginAs(browser, "member");
  await member.goto(url);
  await member.getByRole("button", { name: "Join community" }).click();
  await expect(member.getByRole("heading", { name: "Group chat" })).toBeVisible();
  await member.getByLabel("Write to the group").fill("Hello quizzers");
  await member.getByRole("button", { name: "Send" }).click();
  await expect(member.getByText("Hello quizzers")).toBeVisible();
  await expect(member.getByText("✓ Delivered")).toBeVisible();

  // Адмін бачить повідомлення, відповідає на нього й створює опитування.
  await admin.reload();
  await expect(admin.getByText("Hello quizzers")).toBeVisible();
  await admin.getByRole("button", { name: "Reply" }).first().click();
  await admin.getByLabel("Write to the group").fill("Welcome!");
  await admin.getByRole("button", { name: "Send", exact: true }).click();
  await expect(admin.getByText("Replying to")).toHaveCount(0);
  await admin.getByRole("button", { name: "Create poll" }).click();
  await admin.getByLabel("Question").fill("Which day?");
  await admin.getByLabel("Option 1").fill("Friday");
  await admin.getByLabel("Option 2").fill("Saturday");
  await admin.getByRole("button", { name: "Send", exact: true }).click();
  await expect(admin.getByText("Which day?").first()).toBeVisible();

  // Учасник бачить відповідь із цитатою, голосує й бачить, що адмін прочитав його повідомлення.
  await member.reload();
  await expect(member.getByText("Welcome!")).toBeVisible();
  await member.getByRole("button", { name: /Friday/ }).click();
  await expect(member.getByText("1 vote")).toBeVisible();
  await expect(member.getByText("✓✓ Read").first()).toBeVisible();

  // Реакція: ставиться, показується з лічильником і знімається повторним натисканням.
  await member.getByRole("button", { name: "React" }).first().click();
  await member.getByRole("button", { name: "👍", exact: true }).click();
  const thumbs = member.getByRole("button", { name: "👍 1 person" });
  await expect(thumbs).toHaveAttribute("aria-pressed", "true");
  await thumbs.click();
  await expect(member.getByRole("button", { name: /👍 1/ })).toHaveCount(0);
  await member.getByRole("button", { name: "React" }).first().click();
  await member.getByRole("button", { name: "❤️", exact: true }).click();
  await expect(member.getByRole("button", { name: "❤️ 1 person" })).toBeVisible();

  // Фото в чаті: учасник бачить, сторонній ні.
  const png = Buffer.from(
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==",
    "base64",
  );
  await member
    .getByLabel("Photo file")
    .setInputFiles({ name: "p.png", mimeType: "image/png", buffer: png });
  await member.getByRole("button", { name: "Send", exact: true }).click();
  const chatImg = member.getByAltText("Photo in chat");
  await expect(chatImg).toBeVisible();
  const src = await chatImg.getAttribute("src");
  expect((await member.request.get(src!)).status()).toBe(200);
  expect((await outsider.request.get(src!)).status()).toBe(404);

  // Велике фото (понад 1 МБ) теж проходить: браузер стискає його перед надсиланням.
  const big = Buffer.concat([png, Buffer.alloc(1_500_000, 1)]);
  await member
    .getByLabel("Photo file")
    .setInputFiles({ name: "big.png", mimeType: "image/png", buffer: big });
  await member.getByRole("button", { name: "Send", exact: true }).click();
  await expect(member.getByAltText("Photo in chat")).toHaveCount(2);

  // Із списку учасників можна відкрити профіль іншого учасника.
  await member.getByRole("button", { name: /members/ }).click();
  await member.getByRole("link", { name: /Admy/ }).first().click();
  await expect(member).toHaveURL(/\/people\//);
  await member.goBack();

  // Подія в спільноті зʼявляється на її сторінці.
  await member.goto(`/events/new?community=${url.split("/").pop()}`);
  await expect(member.getByLabel("Community (optional)")).toHaveValue(url.split("/").pop()!);
  const d = new Date(Date.now() + 5 * 24 * 3600_000);
  const p = (n: number) => String(n).padStart(2, "0");
  await member.getByLabel("Title").fill("Quiz #1");
  await member.getByLabel("Venue name").fill("Pub");
  await member.getByLabel("Venue address").fill("ul. Pub 1");
  await member
    .getByLabel("Start (Warsaw time)")
    .fill(`${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T19:00`);
  await member.getByRole("button", { name: "Publish event" }).click();
  await expect(member).toHaveURL(/\/events\/[0-9a-f-]{36}$/);
  await admin.reload();
  await admin.getByRole("button", { name: /Meetups/ }).click();
  await expect(admin.getByRole("link", { name: /Quiz #1/ })).toBeVisible();

  // На телефоні поле вводу видно одразу, а не ховається під нижнім меню.
  await member.setViewportSize({ width: 390, height: 780 });
  await member.goto(url);
  const send = await member.getByRole("button", { name: "Send", exact: true }).boundingBox();
  expect(send!.y + send!.height).toBeLessThan(780 - 75);
  expect(send!.y + send!.height).toBeGreaterThan(780 - 175);
  await member.screenshot({
    path: "/private/tmp/claude-501/-Users-ania-Downloads-wit5-workshop-my-finance/b49227dd-756c-49df-aa05-41503afad11b/scratchpad/m.png",
  });
  await member.setViewportSize({ width: 1280, height: 720 });
  await member.reload();
  const sendWide = await member.getByRole("button", { name: "Send", exact: true }).boundingBox();
  expect(sendWide!.y + sendWide!.height).toBeGreaterThan(720 - 110);
  expect(sendWide!.y + sendWide!.height).toBeLessThanOrEqual(720);
  await member.screenshot({
    path: "/private/tmp/claude-501/-Users-ania-Downloads-wit5-workshop-my-finance/b49227dd-756c-49df-aa05-41503afad11b/scratchpad/d.png",
  });

  // Подією можна поділитися в чаті: текст і картка одним повідомленням, клік веде на подію.
  await member.goto(url);
  await member.getByRole("button", { name: "Share an event" }).click();
  await member.getByRole("button", { name: /Quiz #1/ }).click();
  await member.getByLabel("Write to the group").fill("Join our first quiz!");
  await member.getByRole("button", { name: "Send", exact: true }).click();
  await expect(member.getByText("Join our first quiz!")).toBeVisible();
  await admin.reload();
  const card = admin.getByRole("link", { name: /Quiz #1[\s\S]*Open event/ });
  await expect(card).toBeVisible();
  await expect(admin.getByText("/events/")).toHaveCount(0);
  await card.click();
  await expect(admin).toHaveURL(/\/events\/[0-9a-f-]{36}$/);
  await admin.goBack();

  // Фото з підписом йде одним повідомленням.
  await member
    .getByLabel("Photo file")
    .setInputFiles({ name: "c.png", mimeType: "image/png", buffer: png });
  await member.getByLabel("Write to the group").fill("Our venue");
  await member.getByRole("button", { name: "Send", exact: true }).click();
  await expect(member.getByText("Our venue")).toBeVisible();
  await expect(member.getByAltText("Photo in chat")).toHaveCount(3);

  // Адмін видаляє учасника, і той більше не бачить чат.
  await admin.getByRole("button", { name: /members/ }).click();
  await admin.getByRole("button", { name: "Remove" }).click();
  await expect(admin.getByText("Memby")).toHaveCount(0);
  await member.goto(url);
  await expect(member.getByRole("button", { name: "Join community" })).toBeVisible();
  await expect(member.getByText("Hello quizzers")).toHaveCount(0);
});

test("подію в чужій спільноті створити не можна", async ({ browser }) => {
  const outsider = await loginAs(browser, "outsider");
  // Поле спільноти в формі є лише для тих, хто вступив: сторонньому підставити id не вдасться через форму.
  await outsider.goto("/events/new?community=00000000-0000-4000-8000-00000000c002");
  await expect(outsider.getByLabel("Community (optional)")).toHaveCount(0);
});
