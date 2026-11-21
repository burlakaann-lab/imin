// Генерує іконки PWA: тло кольору бренду, біла «ı» з цяткою. Без залежностей. Запуск: node scripts/make-icons.mjs
import { writeFile } from "node:fs/promises";
import { deflateSync } from "node:zlib";

const BG = [217, 72, 43];
const FG = [255, 255, 255];

function png(size, safe) {
  const px = Buffer.alloc(size * size * 3);
  const paint = (x0, y0, x1, y1, color, round) => {
    for (let y = Math.max(0, Math.floor(y0)); y < Math.min(size, Math.ceil(y1)); y++)
      for (let x = Math.max(0, Math.floor(x0)); x < Math.min(size, Math.ceil(x1)); x++) {
        if (round) {
          const cx = (x0 + x1) / 2,
            cy = (y0 + y1) / 2,
            r = (x1 - x0) / 2;
          if ((x + 0.5 - cx) ** 2 + (y + 0.5 - cy) ** 2 > r * r) continue;
        }
        px.set(color, (y * size + x) * 3);
      }
  };
  paint(0, 0, size, size, BG);
  // maskable: вміст у центральних 60%, звичайна: у 76%
  const u = (size * (safe ? 0.6 : 0.76)) / 10;
  const left = (size - u * 10) / 2;
  const top = (size - u * 10) / 2;
  paint(left + 3.7 * u, top + 0.2 * u, left + 6.3 * u, top + 2.8 * u, FG, true); // цятка
  paint(left + 3.9 * u, top + 3.6 * u, left + 6.1 * u, top + 9.8 * u, FG); // стовпчик
  const rows = Buffer.concat(
    Array.from({ length: size }, (_, y) =>
      Buffer.concat([Buffer.from([0]), px.subarray(y * size * 3, (y + 1) * size * 3)]),
    ),
  );
  const table = Array.from({ length: 256 }, (_, n) => {
    let c = n;
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1;
    return c >>> 0;
  });
  const crc = (buf) => {
    let c = 0xffffffff;
    for (const b of buf) c = table[(c ^ b) & 0xff] ^ (c >>> 8);
    return (c ^ 0xffffffff) >>> 0;
  };
  const chunk = (type, data) => {
    const len = Buffer.alloc(4);
    len.writeUInt32BE(data.length);
    const body = Buffer.concat([Buffer.from(type), data]);
    const sum = Buffer.alloc(4);
    sum.writeUInt32BE(crc(body));
    return Buffer.concat([len, body, sum]);
  };
  const head = Buffer.alloc(13);
  head.writeUInt32BE(size, 0);
  head.writeUInt32BE(size, 4);
  head[8] = 8;
  head[9] = 2;
  return Buffer.concat([
    Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]),
    chunk("IHDR", head),
    chunk("IDAT", deflateSync(rows)),
    chunk("IEND", Buffer.alloc(0)),
  ]);
}

await writeFile("public/icons/icon-192.png", png(192, false));
await writeFile("public/icons/icon-512.png", png(512, false));
await writeFile("public/icons/maskable-512.png", png(512, true));
await writeFile("public/icons/apple-touch-icon.png", png(180, false));
console.log("ok");
