import { describe, expect, it } from "vitest";
import { emptyNotificationsData, memoryNotificationsStore } from "./memory-store";
import { deliverAfter, inQuietHours, isValidTime, reminderDue, requestExpiringSoon } from "./rules";
import { enqueue, runWorker, type PushSender } from "./service";
import { renderNotification } from "./text";
import { DEFAULT_PREFS } from "./types";

// Грудень: Варшава це UTC+1, тож 21:30 UTC дорівнює 22:30 у Варшаві.
const NIGHT = new Date("2026-12-01T21:30:00Z");
const DAY = new Date("2026-12-01T12:00:00Z");

function setup(now = DAY) {
  const data = emptyNotificationsData();
  const store = memoryNotificationsStore(data);
  let clock = now;
  return { data, store, d: { store, now: () => clock }, setNow: (x: Date) => (clock = x) };
}

describe("тихі години", () => {
  it("вікно через північ 22:00–08:00 за Варшавою", () => {
    expect(inQuietHours(NIGHT, DEFAULT_PREFS)).toBe(true);
    expect(inQuietHours(new Date("2026-12-01T05:00:00Z"), DEFAULT_PREFS)).toBe(true); // 06:00
    expect(inQuietHours(new Date("2026-12-01T07:00:00Z"), DEFAULT_PREFS)).toBe(false); // 08:00
    expect(inQuietHours(DAY, DEFAULT_PREFS)).toBe(false);
  });
  it("вимкнені тихі години чи однакові межі нічого не блокують", () => {
    expect(inQuietHours(NIGHT, { ...DEFAULT_PREFS, quietEnabled: false })).toBe(false);
    expect(inQuietHours(NIGHT, { ...DEFAULT_PREFS, quietStart: "10:00", quietEnd: "10:00" })).toBe(
      false,
    );
  });
  it("push відкладається до кінця тихих годин, удень іде одразу", () => {
    expect(deliverAfter(NIGHT, DEFAULT_PREFS).toISOString()).toBe("2026-12-02T07:00:00.000Z");
    expect(deliverAfter(DAY, DEFAULT_PREFS).toISOString()).toBe(DAY.toISOString());
    expect(deliverAfter(new Date("2026-12-02T01:15:30Z"), DEFAULT_PREFS).toISOString()).toBe(
      "2026-12-02T07:00:00.000Z",
    );
  });
  it("перевіряє формат часу", () => {
    expect(isValidTime("22:00")).toBe(true);
    expect(isValidTime("24:00")).toBe(false);
    expect(isValidTime("8:00")).toBe(false);
  });
});

describe("черга", () => {
  it("кладе в inbox одразу, а push у тихі години відкладає", async () => {
    const { d, store } = setup(NIGHT);
    const n = await enqueue(d, { userId: "u1", type: "request_received", url: "/requests" });
    expect(n?.deliverAfter).toBe("2026-12-02T07:00:00.000Z");
    expect(await store.unreadCount("u1")).toBe(1);
    expect(await store.listDue(NIGHT.toISOString(), 10)).toHaveLength(0);
    expect(await store.listDue("2026-12-02T07:00:00.000Z", 10)).toHaveLength(1);
  });
  it("вимкнений тип не створюється", async () => {
    const { d, store } = setup();
    await store.savePrefs("u1", { ...DEFAULT_PREFS, types: { chat_message: false } });
    expect(await enqueue(d, { userId: "u1", type: "chat_message", url: "/x" })).toBeNull();
    expect(await enqueue(d, { userId: "u1", type: "premium", url: "/x" })).not.toBeNull();
  });
  it("однаковий ключ дедуплікації не створює друге сповіщення", async () => {
    const { d, store } = setup();
    await enqueue(d, { userId: "u1", type: "founder", url: "/x", dedupeKey: "founder" });
    expect(
      await enqueue(d, { userId: "u1", type: "founder", url: "/x", dedupeKey: "founder" }),
    ).toBeNull();
    expect(await store.unreadCount("u1")).toBe(1);
  });
  it("чат: поки попереднє непрочитане, нових не створюємо, а після прочитання створюємо", async () => {
    const { d, store } = setup();
    const input = {
      userId: "u1",
      type: "chat_message" as const,
      url: "/x",
      dedupeKey: "chat:1",
      coalesceWhileUnread: true,
    };
    const first = await enqueue(d, input);
    expect(await enqueue(d, input)).toBeNull();
    await store.markRead("u1", first!.id, DAY.toISOString());
    const again = await enqueue(d, input);
    expect(again?.id).toBe(first!.id);
    expect(again?.readAt).toBeNull();
    expect(await store.unreadCount("u1")).toBe(1);
  });
  it("прочитати можна лише своє сповіщення", async () => {
    const { d, store } = setup();
    const n = await enqueue(d, { userId: "u1", type: "premium", url: "/x" });
    expect(await store.markRead("u2", n!.id, DAY.toISOString())).toBeNull();
    expect(await store.unreadCount("u1")).toBe(1);
    await store.markAllRead("u1", DAY.toISOString());
    expect(await store.unreadCount("u1")).toBe(0);
  });
});

describe("воркер push", () => {
  const sub = { userId: "u1", endpoint: "https://push.example/1", p256dh: "k", auth: "a" };
  it("відправляє мовою користувача й позначає відправленим", async () => {
    const { d, store, data } = setup();
    data.locales.u1 = "pl";
    await store.saveSubscription(sub);
    await enqueue(d, {
      userId: "u1",
      type: "request_accepted",
      params: { name: "Ola" },
      url: "/requests/1",
    });
    const sent: string[] = [];
    const send: PushSender = async (_s, p) => (sent.push(p.title), "ok");
    expect(await runWorker(d, send)).toEqual({ sent: 1, skipped: 0 });
    expect(sent[0]).toContain("Ola");
    expect(sent[0]).toContain("Twoją prośbę");
    expect(await runWorker(d, send)).toEqual({ sent: 0, skipped: 0 }); // вдруге не шлемо
  });
  it("без підписки чи з вимкненим push нічого не шле, але не застряє в черзі", async () => {
    const { d, store } = setup();
    await enqueue(d, { userId: "u1", type: "premium", url: "/x" });
    expect(await runWorker(d, async () => "ok")).toEqual({ sent: 0, skipped: 1 });
    await store.saveSubscription(sub);
    await store.savePrefs("u1", { ...DEFAULT_PREFS, pushEnabled: false });
    await enqueue(d, { userId: "u1", type: "founder", url: "/x" });
    expect(await runWorker(d, async () => "ok")).toEqual({ sent: 0, skipped: 1 });
  });
  it("недійсну підписку (gone) видаляє", async () => {
    const { d, store } = setup();
    await store.saveSubscription(sub);
    await enqueue(d, { userId: "u1", type: "premium", url: "/x" });
    await runWorker(d, async () => "gone");
    expect(await store.listSubscriptions("u1")).toHaveLength(0);
  });
  it("нічне сповіщення чекає ранку", async () => {
    const { d, store, setNow } = setup(NIGHT);
    await store.saveSubscription(sub);
    await enqueue(d, { userId: "u1", type: "premium", url: "/x" });
    expect(await runWorker(d, async () => "ok")).toEqual({ sent: 0, skipped: 0 });
    setNow(new Date("2026-12-02T07:00:00Z"));
    expect(await runWorker(d, async () => "ok")).toEqual({ sent: 1, skipped: 0 });
  });
});

describe("нагадування", () => {
  const start = "2026-12-10T18:00:00Z";
  it("24 години: настає за добу до початку й не раніше", () => {
    expect(
      reminderDue(
        "event_reminder_24h",
        start,
        "2026-12-01T00:00:00Z",
        new Date("2026-12-09T17:59:00Z"),
      ),
    ).toBe(false);
    expect(
      reminderDue(
        "event_reminder_24h",
        start,
        "2026-12-01T00:00:00Z",
        new Date("2026-12-09T18:00:00Z"),
      ),
    ).toBe(true);
  });
  it("не шле, коли подія вже почалась", () => {
    expect(
      reminderDue(
        "event_reminder_2h",
        start,
        "2026-12-01T00:00:00Z",
        new Date("2026-12-10T18:00:00Z"),
      ),
    ).toBe(false);
  });
  it("не шле 24-годинне тому, хто записався пізніше, але 2-годинне шле", () => {
    const joined = "2026-12-10T10:00:00Z";
    expect(reminderDue("event_reminder_24h", start, joined, new Date("2026-12-10T11:00:00Z"))).toBe(
      false,
    );
    expect(reminderDue("event_reminder_2h", start, joined, new Date("2026-12-10T16:30:00Z"))).toBe(
      true,
    );
  });
  it("запит скоро спливе, якщо лишилося до 2 годин", () => {
    const now = new Date("2026-12-01T12:00:00Z");
    expect(requestExpiringSoon(new Date("2026-12-01T13:30:00Z"), now)).toBe(true);
    expect(requestExpiringSoon(new Date("2026-12-01T16:00:00Z"), now)).toBe(false);
    expect(requestExpiringSoon(new Date("2026-12-01T11:00:00Z"), now)).toBe(false);
  });
});

describe("тексти", () => {
  it("підставляє параметри трьома мовами й повертається до англійської для невідомої", () => {
    const n = { type: "request_received" as const, params: { name: "Ola", message: "Hi" } };
    expect(renderNotification("en", n).title).toBe("Ola wants to meet");
    expect(renderNotification("uk", n).title).toBe("Ola хоче зустрітися");
    expect(renderNotification("de", n).title).toBe("Ola wants to meet");
  });
});
