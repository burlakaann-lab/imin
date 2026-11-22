import { describe, expect, it } from "vitest";
import { isReaction, parseOutgoing, previewOf, readers } from "./rules";

const png = new Uint8Array([0x89, 0x50, 0x4e, 0x47, 0, 0, 0, 0, 0, 0, 0, 0]);
const existing = [{ id: "m1" }];

describe("parseOutgoing", () => {
  it("звичайний текст обрізає пробіли, порожній відхиляє", () => {
    expect(parseOutgoing({ body: "  hi " }, existing)).toMatchObject({ ok: true, body: "hi" });
    expect(parseOutgoing({ body: "   " }, existing).ok).toBe(false);
  });
  it("задовгий текст відхиляє", () => {
    expect(parseOutgoing({ body: "a".repeat(1001) }, existing).ok).toBe(false);
  });
  it("відповідь можлива лише на наявне повідомлення", () => {
    expect(parseOutgoing({ body: "ok", replyTo: "m1" }, existing).ok).toBe(true);
    expect(parseOutgoing({ body: "ok", replyTo: "other" }, existing).ok).toBe(false);
  });
  it("фото без тексту можна, а файл не зображення ні", () => {
    expect(parseOutgoing({ body: "", image: { bytes: png, contentType: "x" } }, existing).ok).toBe(
      true,
    );
    expect(
      parseOutgoing(
        { body: "", image: { bytes: new Uint8Array([1, 2, 3, 4]), contentType: "x" } },
        existing,
      ).ok,
    ).toBe(false);
  });
  it("опитування: 2–6 різних варіантів і питання", () => {
    const ok = parseOutgoing(
      { body: "", poll: { question: "Where?", options: ["A", "B"] } },
      existing,
    );
    expect(ok).toMatchObject({ ok: true, body: "Where?" });
    expect(
      parseOutgoing({ body: "", poll: { question: "Where?", options: ["A"] } }, existing).ok,
    ).toBe(false);
    expect(
      parseOutgoing({ body: "", poll: { question: "Where?", options: ["A", "a"] } }, existing).ok,
    ).toBe(false);
    expect(
      parseOutgoing(
        { body: "", poll: { question: "Where?", options: ["1", "2", "3", "4", "5", "6", "7"] } },
        existing,
      ).ok,
    ).toBe(false);
    expect(
      parseOutgoing({ body: "", poll: { question: "??", options: ["A", "B"] } }, existing).ok,
    ).toBe(false);
  });
});

describe("readers", () => {
  const msg = { senderId: "a", createdAt: "2026-11-22T10:00:00.000Z" };
  it("рахує лише тих, хто відкривав чат після повідомлення, і не автора", () => {
    const reads = {
      a: "2026-11-22T11:00:00.000Z",
      b: "2026-11-22T10:30:00.000Z",
      c: "2026-11-22T09:00:00.000Z",
    };
    expect(readers({ reads }, msg, ["a", "b", "c", "d"])).toEqual(["b"]);
  });
});

describe("previewOf", () => {
  it("для фото й опитування дає короткий підпис", () => {
    expect(previewOf({ body: "", imageType: "image/png", poll: null })).toBe("📷");
    expect(
      previewOf({
        body: "Where?",
        imageType: null,
        poll: { question: "Where?", options: ["A", "B"] },
      }),
    ).toBe("📊 Where?");
    expect(previewOf({ body: "hi", imageType: null, poll: null })).toBe("hi");
  });
});

describe("isReaction", () => {
  it("приймає лише дозволені емоджі", () => {
    expect(isReaction("👍")).toBe(true);
    expect(isReaction("💩")).toBe(false);
    expect(isReaction("<script>")).toBe(false);
  });
});
