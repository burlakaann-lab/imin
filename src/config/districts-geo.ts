import type { District } from "@/config/taxonomy";

/** Приблизні центри районів Варшави. Карта показує район, а не точну адресу, бо адреса видна лише тим, хто записався. */
export const DISTRICT_CENTER: Record<District, [number, number]> = {
  srodmiescie: [52.2297, 21.0122],
  mokotow: [52.195, 21.02],
  wola: [52.237, 20.966],
  ochota: [52.218, 20.978],
  zoliborz: [52.27, 20.985],
  "praga-polnoc": [52.257, 21.045],
  "praga-poludnie": [52.24, 21.085],
  ursynow: [52.145, 21.04],
  bielany: [52.29, 20.95],
  bemowo: [52.253, 20.91],
  targowek: [52.29, 21.055],
  wilanow: [52.165, 21.09],
  wlochy: [52.19, 20.925],
  ursus: [52.195, 20.88],
  rembertow: [52.26, 21.16],
  wawer: [52.21, 21.17],
  wesola: [52.25, 21.23],
  bialoleka: [52.32, 21.03],
};

export const WARSAW_CENTER: [number, number] = [52.2297, 21.0122];
