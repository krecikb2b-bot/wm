#!/usr/bin/env node
// Arkusz porównawczy: sklejka zrzutów w siatkę (wiersze = etapy, kolumny = fazy) do szybkiego oglądania.
//   node src/scene/tools/sheet.mjs <katalog> <prefiks np. przed-1440x900> <wyjście.jpg> [szer. kafla=480]
//   node src/scene/tools/sheet.mjs --pair <A.png> <B.png> <wyjście.jpg>   (przed | po obok siebie)
import sharp from 'sharp';
import { readdir } from 'node:fs/promises';
import { join } from 'node:path';

const a = process.argv.slice(2);
if (a[0] === '--pair') {
  const [, A, B, out] = a;
  const ma = await sharp(A).metadata();
  const W = 720, H = Math.round((ma.height / ma.width) * W);
  const ia = await sharp(A).resize(W, H).toBuffer();
  const ib = await sharp(B).resize(W, H).toBuffer();
  await sharp({ create: { width: W * 2 + 8, height: H, channels: 3, background: '#222' } })
    .composite([{ input: ia, left: 0, top: 0 }, { input: ib, left: W + 8, top: 0 }])
    .jpeg({ quality: 86 })
    .toFile(out);
  process.exit(0);
}
const [dir, prefix, out, tw = 480] = a;
const files = (await readdir(dir)).filter((f) => f.startsWith(prefix + '-') && f.endsWith('.png'));
const STAGES = ['przed', 'sciany', 'sufit', 'podloga', 'lazienka', 'po'];
const rows = STAGES.map((s) => ['a', 'b', 'c'].map((p) => files.find((f) => f === `${prefix}-${s}-${p}.png`)));
const first = await sharp(join(dir, files[0])).metadata();
const TW = +tw, TH = Math.round((first.height / first.width) * TW);
const comp = [];
for (let r = 0; r < rows.length; r++)
  for (let c = 0; c < 3; c++) {
    const f = rows[r][c];
    if (!f) continue;
    comp.push({ input: await sharp(join(dir, f)).resize(TW, TH).toBuffer(), left: c * (TW + 4), top: r * (TH + 4) });
  }
await sharp({ create: { width: 3 * (TW + 4), height: rows.length * (TH + 4), channels: 3, background: '#222' } })
  .composite(comp)
  .jpeg({ quality: 82 })
  .toFile(out);
console.log(out);
