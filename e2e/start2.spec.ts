import { expect, test } from "@playwright/test";

test("другий квіз: кроки йдуть у трекер з мітками, піксель Lead, реєстрація з поштою", async ({
  page,
}) => {
  test.setTimeout(60_000);
  await page.route("https://connect.facebook.net/**", (route) =>
    route.fulfill({ contentType: "application/javascript", body: "" }),
  );
  const steps: string[] = [];
  let utm: unknown;
  await page.route("**/api/quiz-event", (route) => {
    const body = route.request().postDataJSON();
    steps.push(body.step);
    utm ??= body;
    return route.fulfill({ status: 204 });
  });

  await page.goto("/start2?utm_source=meta&utm_campaign=cmp&utm_term=set&utm_content=ad1");
  const quiz = page.frameLocator("iframe");
  await quiz.getByRole("button", { name: "Take the quiz" }).click();
  await quiz.getByText("Age: 30-39").click();
  await quiz.getByRole("button", { name: "Continue" }).click(); // social proof
  await quiz.getByRole("button", { name: /Woman/ }).click();
  await quiz.getByRole("button", { name: /A crew to make plans/ }).click();
  await quiz.getByRole("button", { name: "Continue" }).click();
  await quiz.getByRole("button", { name: "Continue" }).click(); // city
  await quiz.getByRole("button", { name: /Deep in one good conversation/ }).click();
  await quiz.getByRole("button", { name: /My head/ }).click();
  await quiz.getByRole("button", { name: "Continue" }).click(); // habit
  await quiz.getByRole("button", { name: /Tech & product/ }).click();
  await quiz.getByRole("button", { name: /Books/ }).click();
  await quiz.getByRole("button", { name: "Continue" }).click();
  await quiz
    .getByRole("button", { name: /^No$|No$/ })
    .first()
    .click(); // children
  await quiz.getByRole("button", { name: /Single/ }).click();
  await quiz.getByRole("button", { name: "Keep going" }).click();
  await quiz.locator("#cIn").fill("Poland");
  await quiz.locator("#cList div").first().click();
  await quiz.getByRole("button", { name: "Confirm" }).click();
  await quiz.locator("#em").fill("ania@example.com", { timeout: 20_000 });
  await quiz.getByRole("button", { name: "Continue" }).click();

  await expect(page).toHaveURL(/\/signup\?next=%2Fonboarding&email=ania%40example\.com/);
  await expect(page.getByLabel("Email")).toHaveValue("ania@example.com");

  expect(steps.slice(0, 3)).toEqual(["v2:intro", "v2:age", "v2:social-proof"]);
  expect(steps).toContain("v2:email");
  expect(steps.at(-1)).toBe("v2:cta");
  expect(utm).toMatchObject({ source: "meta", campaign: "cmp", adset: "set", ad: "ad1" });
});

test("другий квіз: мова з мови браузера, перемикач міняє мову сайту", async ({ browser }) => {
  const context = await browser.newContext({ locale: "pl-PL" });
  const page = await context.newPage();
  await page.goto("/start2");
  const quiz = page.frameLocator("iframe");
  await expect(quiz.getByRole("button", { name: "Rozpocznij quiz" })).toBeVisible();
  await expect(quiz.locator("select.lang option")).toHaveCount(3);
  await quiz.locator("select.lang").selectOption("uk");
  await expect(quiz.getByRole("button", { name: "Пройти квіз" })).toBeVisible();
  await page.reload();
  await expect(
    page.frameLocator("iframe").getByRole("button", { name: "Пройти квіз" }),
  ).toBeVisible();
  await context.close();
});
