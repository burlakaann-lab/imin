import { describe, expect, it } from "vitest";
import { commissionOf, splitRefund, splitSale } from "./ledger";

describe("комісія 12%", () => {
  it("рахується від ціни в groszach", () => {
    expect(commissionOf(10000)).toBe(1200);
    expect(splitSale(10000)).toEqual({
      grossGrosze: 10000,
      commissionGrosze: 1200,
      hostNetGrosze: 8800,
    });
  });
  it("округлює до groszy і сума сходиться без втрат", () => {
    const s = splitSale(3333);
    expect(s.commissionGrosze).toBe(400);
    expect(s.commissionGrosze + s.hostNetGrosze).toBe(3333);
  });
  it("повернення дзеркалить продаж і разом дає нуль", () => {
    const sale = splitSale(4999);
    const refund = splitRefund(4999);
    expect(sale.grossGrosze + refund.grossGrosze).toBe(0);
    expect(sale.commissionGrosze + refund.commissionGrosze).toBe(0);
    expect(sale.hostNetGrosze + refund.hostNetGrosze).toBe(0);
  });
});
