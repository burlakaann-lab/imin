import { PAID_EVENT_COMMISSION } from "@/config/plans";

/** Усі суми в грошах (1 zł = 100 groszy), цілі числа. */
export function commissionOf(grossGrosze: number): number {
  return Math.round(grossGrosze * PAID_EVENT_COMMISSION);
}

export function splitSale(grossGrosze: number) {
  const commission = commissionOf(grossGrosze);
  return { grossGrosze, commissionGrosze: commission, hostNetGrosze: grossGrosze - commission };
}

/** Повернення дзеркалить продаж зі знаком мінус, щоб сума в ledger сходилась у нуль. */
export function splitRefund(grossGrosze: number) {
  const sale = splitSale(grossGrosze);
  return {
    grossGrosze: -sale.grossGrosze,
    commissionGrosze: -sale.commissionGrosze,
    hostNetGrosze: -sale.hostNetGrosze,
  };
}
