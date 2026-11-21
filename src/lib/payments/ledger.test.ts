import { describe, expect, it } from "vitest";
import { commissionOf, splitRefund, splitSale } from "./ledger";

describe("комісія 15%", () => {
  it("рахується від ціни в groszach", () => {
    expect(commissionOf(10000)).toBe(1500);
    expect(splitSale(10000)).toEqual({
      grossGrosze: 10000,
      commissionGrosze: 1500,
      hostNetGrosze: 8500,
    });
  });
  it("округлює до groszy і сума сходиться без втрат", () => {
    const s = splitSale(3333);
    expect(s.commissionGrosze).toBe(500);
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
