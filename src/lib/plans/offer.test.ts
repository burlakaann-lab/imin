import { describe, expect, it } from "vitest";
import { FOUNDERS } from "@/config/plans";
import { emptyProfile } from "@/lib/profile/types";
import { emptyPlansData, memoryPlansStore } from "./memory-store";
import { offerState } from "./offer";
import { claimFounder } from "./service";

const done = {
  ...emptyProfile(),
  firstName: "A",
  birthDate: "1990-01-01",
  district: "mokotow",
  languages: [{ code: "pl", level: "native" }],
  lookingFor: ["regular_friends"],
  activities: [{ key: "padel", level: null }],
  availability: [{ day: "weekday", slot: "evening" }],
  frequency: "weekly",
} as ReturnType<typeof emptyProfile>;

describe("пропозиція 3 місяці Premium", () => {
  it("спершу анкета, потім кнопка, потім дата", async () => {
    const data = emptyPlansData();
    data.registered = ["u1"];
    const store = memoryPlansStore(data);
    expect((await offerState(store, "u1", emptyProfile())).status).toBe("incomplete");
    expect((await offerState(store, "u1", done)).status).toBe("available");
    await claimFounder({ store, now: () => new Date("2026-12-01T12:00:00Z") }, "u1");
    const claimed = await offerState(store, "u1", done);
    expect(claimed).toEqual({ status: "claimed", until: "2027-03-01T12:00:00.000Z" });
  });
  it("після лімiту реєстрацій місць немає", async () => {
    const data = emptyPlansData();
    data.registered = Array.from({ length: FOUNDERS.limit + 1 }, (_, i) => `u${i}`);
    expect((await offerState(memoryPlansStore(data), `u${FOUNDERS.limit}`, done)).status).toBe(
      "soldOut",
    );
  });
});
