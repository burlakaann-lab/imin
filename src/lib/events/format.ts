/** 4999 groszy → "49.99", 5000 → "50". */
export const formatPln = (grosze: number) =>
  grosze % 100 === 0 ? String(grosze / 100) : (grosze / 100).toFixed(2);
