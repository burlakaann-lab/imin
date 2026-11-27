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

const NAMES = { host: "Hosty", guest: "Guesty" } as const;

test.beforeAll(async () => {
  const dir = path.join(process.cwd(), ".data");
  await mkdir(dir, { recursive: true });
  const profiles: Record<string, unknown> = {};
  for (const [k, n] of Object.entries(NAMES)) profiles[idOf(emailOf(k))] = person(n);
  await writeFile(path.join(dir, "mock-db.json"), JSON.stringify({ profiles, photoTypes: {} }));
  await rm(path.join(dir, "mock-events.json"), { force: true });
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

/** Дата за Варшавою через кілька днів у форматі поля datetime-local. */
function startIn(days: number) {
  const d = new Date(Date.now() + days * 24 * 3600_000);
  const p = (n: number) => String(n).padStart(2, "0");
  return `${d.getFullYear()}-${p(d.getMonth() + 1)}-${p(d.getDate())}T18:00`;
}

async function createEvent(page: Page, title: string, price: string, days = 4) {
  await page.goto("/events/new");
  await page.getByLabel("Title").fill(title);
  await page.getByLabel("Venue name").fill("Klub Test");
  await page.getByLabel("Venue address").fill("ul. Testowa 1");
  await page.getByLabel("Start (Warsaw time)").fill(startIn(days));
  await page.getByLabel("Ticket price (zł)").fill(price);
  await page.getByRole("button", { name: "Publish event" }).click();
  await expect(page).toHaveURL(/\/events\/[0-9a-f-]{36}$/);
  return page.url();
}

async function verifyHostCard(page: Page) {
  await page.goto("/host/verify");
  // Картка вже могла бути підтверджена в попередньому тесті.
  if (await page.getByText("Card verified.", { exact: false }).isVisible()) return;
  await page.getByLabel("Card number").fill("4242 4242 4242 4242");
  await page.getByRole("button", { name: "Send request to the bank" }).click();
  await page.getByLabel("Code from the bank").fill("123456");
  await page.getByRole("button", { name: "Confirm" }).click();
  await expect(page.getByText("Card verified.", { exact: false })).toBeVisible();
}

test("платну подію створює лише організатор із підтвердженою карткою", async ({ browser }) => {
  const host = await loginAs(browser, "host");
  await host.goto("/events/new");
  await host.getByLabel("Title").fill("Bez karty");
  await host.getByLabel("Venue name").fill("Klub Test");
  await host.getByLabel("Venue address").fill("ul. Testowa 1");
  await host.getByLabel("Start (Warsaw time)").fill(startIn(5));
  await host.getByLabel("Ticket price (zł)").fill("50");
  await host.getByRole("button", { name: "Publish event" }).click();
  await expect(host.getByText("Verify your card before")).toBeVisible();
  // Неправильний код банку: картка лишається непідтвердженою.
  await host.goto("/host/verify");
  await host.getByLabel("Card number").fill("4242 4242 4242 4242");
  await host.getByRole("button", { name: "Send request to the bank" }).click();
  await host.getByLabel("Code from the bank").fill("000000");
  await host.getByRole("button", { name: "Confirm" }).click();
  await expect(host.getByText("The bank did not confirm the card.")).toBeVisible();
  await verifyHostCard(host);
  await host.goto("/host");
  await expect(host.getByText("Card verified: visa")).toBeVisible();
});

test("безкоштовна подія: картка, застава, скасування без списання", async ({ browser }) => {
  const host = await loginAs(browser, "host");
  const url = await createEvent(host, "Padel Hosty", "");
  await expect(host.getByTestId("checkin-code")).toHaveText(/^\d{6}$/);
  await expect(
    host.getByText("Check-in opens when the event starts", { exact: false }),
  ).toBeVisible();

  const guest = await loginAs(browser, "guest");
  await guest.goto("/events");
  await expect(guest.getByRole("link", { name: /Padel Hosty/ })).toBeVisible();
  await guest.goto(url);
  // Адреса прихована до запису.
  await expect(guest.getByText("The address is shown after you join.")).toBeVisible();
  await expect(guest.getByText("Klub Test")).toHaveCount(0);
  await expect(guest.getByText("20 zł is held on your card.", { exact: false })).toBeVisible();

  // Без картки спершу просить картку, потім записує.
  await expect(guest.getByRole("heading", { name: "Add a card" })).toBeVisible();
  await guest.getByLabel("Add a card").fill("4242 4242 4242 4242");
  await guest.getByRole("button", { name: "Save card and join" }).click();
  await expect(guest.getByText("You’re in · Joined")).toBeVisible();
  await expect(guest.getByText("Deposit held")).toBeVisible();
  await expect(guest.getByText("Klub Test", { exact: false })).toBeVisible(); // адресу видно після запису

  // Організатор бачить учасника, але check-in ще закритий.
  await host.reload();
  await expect(host.getByText("Guesty")).toBeVisible();
  await expect(host.getByRole("button", { name: "Present" })).toHaveCount(0);

  // Скасування за 24+ години: місце вільне, застава звільнена.
  await guest.getByRole("button", { name: "Cancel my spot" }).click();
  await expect(guest.getByRole("button", { name: "Join (20 zł deposit)" })).toBeVisible();
  await host.reload();
  await expect(host.getByText("No one has joined yet.")).toBeVisible();
});

test("платна подія: квиток без застави, комісія 15% в заробітку організатора", async ({
  browser,
}) => {
  const host = await loginAs(browser, "host");
  await verifyHostCard(host);
  const url = await createEvent(host, "Świece Hosty", "60");
  const guest = await loginAs(browser, "guest");
  await guest.goto(url);
  await expect(
    guest.getByText("Ticket price is charged when you book.", { exact: false }),
  ).toBeVisible();
  await guest.getByRole("button", { name: "Buy ticket · 60 zł" }).click();
  await expect(guest.getByText("You’re in · Joined")).toBeVisible();

  // Склад групи й позначка верифікованого організатора.
  await expect(guest.getByTestId("composition")).toContainText("1 women · 0 men");
  await expect(guest.getByText("Verified host")).toBeVisible();

  await host.reload();
  await expect(host.getByText("Sales: 60 zł")).toBeVisible();
  await expect(host.getByText("Platform commission (15%): 9 zł")).toBeVisible();
  await expect(host.getByText("Your earnings: 51 zł")).toBeVisible();
  await expect(host.getByText("Payouts are coming soon.")).toBeVisible();
});

test("кабінет організатора показує події, продажі й вкладки за датою працюють", async ({
  browser,
}) => {
  const host = await loginAs(browser, "host");
  await verifyHostCard(host);
  await createEvent(host, "Dashboard Hosty", "40", 2);
  await host.goto("/host");
  await expect(host.getByRole("heading", { name: "Host dashboard" })).toBeVisible();
  await expect(host.getByText("Verified host").first()).toBeVisible();
  await expect(host.getByText("Card verified: visa")).toBeVisible();
  await expect(host.getByRole("link", { name: /Dashboard Hosty/ })).toBeVisible();

  // Через 2 дні це не «сьогодні», але в межах тижня.
  await host.goto("/events?when=today");
  await expect(host.getByRole("link", { name: /Dashboard Hosty/ })).toHaveCount(0);
  await host.goto("/events?when=week");
  await expect(host.getByRole("link", { name: /Dashboard Hosty/ })).toBeVisible();
});

test("організатор скасовує подію, і вона зникає зі списку", async ({ browser }) => {
  const host = await loginAs(browser, "host");
  const url = await createEvent(host, "Zniknie Hosty", "");
  await host.getByRole("button", { name: "Cancel event" }).click();
  await expect(host.getByText("This event was cancelled.")).toBeVisible();
  const guest = await loginAs(browser, "guest");
  expect((await guest.goto(url))?.status()).toBe(404);
  await guest.goto("/events");
  await expect(guest.getByRole("link", { name: /Zniknie Hosty/ })).toHaveCount(0);
});

test("форма відхиляє подію в минулому", async ({ browser }) => {
  const host = await loginAs(browser, "host");
  await host.goto("/events/new");
  await host.getByLabel("Title").fill("Wczoraj");
  await host.getByLabel("Venue name").fill("Klub");
  await host.getByLabel("Venue address").fill("ul. 1");
  await host.getByLabel("Start (Warsaw time)").fill("2020-01-01T18:00");
  await host.getByRole("button", { name: "Publish event" }).click();
  await expect(host.getByText("Start must be at least an hour from now.")).toBeVisible();
});

test("планувальник захищений секретом", async ({ request }) => {
  expect((await request.get("/api/cron/events")).status()).toBe(401);
  expect(
    (
      await request.get("/api/cron/events", { headers: { authorization: "Bearer wrong" } })
    ).status(),
  ).toBe(401);
});

test("обкладинка події: завантаження, показ, закрита без входу, чужий тип файлу відхиляється", async ({
  browser,
}) => {
  const host = await loginAs(browser, "host");
  // Найменший справжній PNG 1x1.
  const png = Buffer.from(
    "iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg==",
    "base64",
  );
  await host.goto("/events/new");
  await host.getByLabel("Title").fill("Event with cover");
  await host.getByLabel("Venue name").fill("Klub Test");
  await host.getByLabel("Venue address").fill("ul. Testowa 1");
  await host.getByLabel("Start (Warsaw time)").fill(startIn(5));
  await host.getByLabel("Cover image (optional)").setInputFiles({
    name: "cover.png",
    mimeType: "image/png",
    buffer: png,
  });
  await host.getByRole("button", { name: "Publish event" }).click();
  await expect(host).toHaveURL(/\/events\/[0-9a-f-]{36}$/);
  const id = host.url().split("/").pop();
  await expect(host.locator(`img[src="/api/event-images/${id}"]`)).toBeVisible();
  const ok = await host.request.get(`/api/event-images/${id}`);
  expect(ok.status()).toBe(200);
  expect(ok.headers()["content-type"]).toBe("image/png");

  // Без входу картинка закрита.
  const anon = await (await browser.newContext()).request.get(`/api/event-images/${id}`);
  expect(anon.status()).toBe(401);

  // Текстовий файл під виглядом картинки не проходить.
  await host.goto("/events/new");
  await host.getByLabel("Title").fill("Bad cover");
  await host.getByLabel("Venue name").fill("Klub Test");
  await host.getByLabel("Venue address").fill("ul. Testowa 1");
  await host.getByLabel("Start (Warsaw time)").fill(startIn(5));
  await host.getByLabel("Cover image (optional)").setInputFiles({
    name: "cover.png",
    mimeType: "image/png",
    buffer: Buffer.from("not an image at all"),
  });
  await host.getByRole("button", { name: "Publish event" }).click();
  await expect(host.getByText("This file isn’t a JPG, PNG or WebP image.")).toBeVisible();
});

test("гість бачить платні події, але приєднатись може лише з акаунтом", async ({ browser }) => {
  const host = await loginAs(browser, "guest");
  await verifyHostCard(host);
  const paidUrl = await createEvent(host, "Public paid event", "40", 6);
  const freeUrl = await createEvent(host, "Hidden free event", "", 6);

  const guest = await (await browser.newContext()).newPage();
  await guest.goto("/events");
  await expect(guest.getByRole("link", { name: /Public paid event/ })).toBeVisible();
  await expect(guest.getByRole("link", { name: /Hidden free event/ })).toHaveCount(0);

  await guest.goto(paidUrl);
  await expect(guest.getByRole("heading", { name: "Public paid event" })).toBeVisible();
  await expect(guest.getByText("Klub Test")).toHaveCount(0); // адреса лише для учасників
  await expect(guest.getByText("Create a free account to join this event.")).toBeVisible();
  await expect(guest.getByRole("link", { name: "Create account" }).first()).toBeVisible();

  // Безкоштовна подія й створення події потребують входу.
  await guest.goto(freeUrl);
  await expect(guest).toHaveURL(/\/login\?next=/);
  await guest.goto("/events/new");
  await expect(guest).toHaveURL(/\/login/);
});

test("мої записи, підсвітка за інтересами, заміна й видалення картки", async ({ browser }) => {
  // Подію створює гість (ліміт 5 подій на день у Hosty вже вичерпано), а записується Hosty.
  const organizer = await loginAs(browser, "guest");
  const url = await createEvent(organizer, "Padel Mine", "", 5);
  const guest = await loginAs(browser, "host");

  // Подія з інтересу гостя (падел) стоїть вище й підсвічена.
  await guest.goto("/events");
  await expect(guest.getByText("Matches you").first()).toBeVisible();

  await guest.goto("/events?view=mine");
  await expect(guest.getByRole("link", { name: /Padel Mine/ })).toHaveCount(0);

  await guest.goto(url);
  // У Hosty картка вже є з інших тестів, тож форма картки може не з'явитись.
  const joinButton = guest.getByRole("button", { name: /Join \(20 zł deposit\)/ });
  const cardInput = guest.getByLabel("Add a card");
  await expect(joinButton.or(cardInput)).toBeVisible();
  if (await cardInput.isVisible()) {
    await cardInput.fill("4242 4242 4242 4242");
    await guest.getByRole("button", { name: "Save card and join" }).click();
  } else {
    await joinButton.click();
  }
  await expect(guest.getByText("You’re in · Joined")).toBeVisible();

  // «Запросити друга» є на сторінці події, а дата на картці показується кружечком.
  await expect(guest.getByRole("button", { name: "Invite a friend" })).toBeVisible();
  await guest.goto("/events?view=mine");
  await expect(guest.getByRole("link", { name: /Padel Mine/ })).toBeVisible();
  await expect(guest.getByText("You’re in").first()).toBeVisible();

  // Налаштування: картку можна замінити й видалити.
  await guest.goto("/settings");
  await expect(guest.getByTestId("saved-card")).toBeVisible();
  await guest.getByRole("button", { name: "Replace card" }).click();
  await guest.getByLabel("Card number").fill("5555 5555 5555 1111");
  await guest.getByRole("button", { name: "Save new card" }).click();
  await expect(guest.getByTestId("saved-card")).toContainText("1111");
  await guest.getByRole("button", { name: "Remove card" }).click();
  await expect(guest.getByText("No card yet.", { exact: false })).toBeVisible();
});

test("календар і карта подій: день із подією, список дня, район на карті", async ({ browser }) => {
  const organizer = await loginAs(browser, "guest");
  const url = await createEvent(organizer, "Padel Calendar", "", 6);
  const date = startIn(6).slice(0, 10);

  await organizer.goto(`/events?layout=calendar&m=${date.slice(0, 7)}&d=${date}`);
  const calendar = organizer.getByTestId("events-calendar");
  await expect(calendar).toBeVisible();
  await expect(calendar.getByTestId("calendar-day-with-events").first()).toBeVisible();
  await expect(organizer.getByRole("link", { name: /Padel Calendar/ })).toBeVisible();
  // Інший день того ж місяця без подій показує порожній стан.
  await organizer.goto(`/events?layout=calendar&m=${date.slice(0, 7)}&d=${date.slice(0, 8)}01`);
  if (date.slice(8) !== "01")
    await expect(organizer.getByRole("link", { name: /Padel Calendar/ })).toHaveCount(0);
  // Наступний місяць відкривається кнопкою.
  await organizer.getByRole("link", { name: "Next month" }).click();
  await expect(organizer).toHaveURL(/m=\d{4}-\d{2}/);

  await organizer.goto("/events?layout=map");
  await expect(organizer.getByTestId("events-map")).toBeVisible();
  await expect(organizer.locator(".leaflet-container")).toBeVisible();
  await expect(organizer.getByText("not the exact address", { exact: false })).toBeVisible();
  await expect(organizer.getByRole("link", { name: /Padel Calendar/ })).toBeVisible();
  void url;
});
