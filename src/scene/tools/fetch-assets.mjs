#!/usr/bin/env node
// Pobiera materiały CC0 z Poly Haven i przygotowuje lekkie pliki do public/:
//   public/textures/<nazwa>_{d,n,r}.webp      (1K desktop) i <nazwa>_{d,n,r}_s.webp (512 telefon / lite)
//   public/hdri/env.hdr                          (HDRI wnętrza zmniejszone do 256×128, płaskie RGBE)
//   public/textures/window_view.webp            (widok za oknem: perspektywiczny wycinek z panoramy)
//
//   node src/scene/tools/fetch-assets.mjs [--force]
// Surowe pobrania leżą w node_modules/.cache/scene-assets (nie trafiają do builda).
import sharp from 'sharp';
import { mkdir, writeFile, readFile, stat } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { join, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../../..');
const cache = join(root, 'node_modules/.cache/scene-assets');
const texOut = join(root, 'public/textures');
const hdrOut = join(root, 'public/hdri');
const force = process.argv.includes('--force');
await mkdir(cache, { recursive: true });
await mkdir(texOut, { recursive: true });
await mkdir(hdrOut, { recursive: true });

async function download(url, file) {
  const p = join(cache, file);
  if (existsSync(p) && !force) return p;
  const r = await fetch(url);
  if (!r.ok) throw new Error(`${r.status} ${url}`);
  await writeFile(p, Buffer.from(await r.arrayBuffer()));
  console.log('pobrano', file);
  return p;
}
const files = async (id) => (await fetch(`https://api.polyhaven.com/files/${id}`)).json();

// --- Tekstury: id Poly Haven → nasza nazwa i potrzebne mapy
// maps: d = albedo (sRGB), n = normal (OpenGL), r = roughness. q = jakość WebP.
const TEX = [
  { id: 'oak_veneer_01', name: 'oak', maps: ['d', 'n', 'r'], res: '2k', size: 1024 },
  { id: 'worn_plaster_wall', name: 'oldwall', maps: ['d', 'n'], res: '2k', size: 1024 },
  { id: 'beige_wall_001', name: 'skim', maps: ['n'], res: '1k', size: 512 },
  { id: 'white_plaster_rough_01', name: 'roller', maps: ['n'], res: '1k', size: 512 },
  { id: 'concrete_floor_02', name: 'screed', maps: ['d', 'n'], res: '1k', size: 512 },
];
const KEY = { d: 'Diffuse', n: 'nor_gl', r: 'Rough' };

for (const t of TEX) {
  const f = await files(t.id);
  for (const m of t.maps) {
    const src = f[KEY[m]][t.res].jpg.url;
    const raw = await download(src, `${t.id}_${m}_${t.res}.jpg`);
    for (const [suffix, size0] of [['', t.size], ['_s', Math.min(512, t.size / 2)]]) {
      const size = m === 'r' ? Math.min(512, size0) : size0;
      const out = join(texOut, `${t.name}_${m}${suffix}.webp`);
      const img = sharp(raw).resize(size, size, { kernel: 'lanczos3' });
      // normalne: bez podpróbkowania chrominancji (inaczej psuje kierunki)
      const opts = m === 'n' ? { quality: 86, smartSubsample: true, effort: 6 } : m === 'r' ? { quality: 55, effort: 6 } : { quality: 80, effort: 6 };
      if (m === 'r') await img.greyscale().webp(opts).toFile(out);
      else await img.webp(opts).toFile(out);
      console.log(out.replace(root, ''), ((await stat(out)).size / 1024).toFixed(0) + ' KB');
    }
  }
}

// --- HDRI wnętrza → env.hdr 256×128 (płaskie RGBE, ok. 130 KB, gzip na serwerze ~60 KB)
{
  const f = await files('hotel_room');
  const raw = await download(f.hdri['1k'].hdr.url, 'hotel_room_1k.hdr');
  const hdr = parseHDR(await readFile(raw));
  const small = downsample(hdr, 256, 128);
  const out = join(hdrOut, 'env.hdr');
  await writeFile(out, writeHDR(small));
  console.log(out.replace(root, ''), ((await stat(out)).size / 1024).toFixed(0) + ' KB');
}

// --- Widok za oknem: wycinek perspektywiczny z panoramy (bloki, drzewa, niebo)
{
  const f = await files('urban_courtyard_02');
  const raw = await download(f.tonemapped.url, 'urban_courtyard_02_tonemapped.jpg');
  const { data, info } = await sharp(raw).resize(4096, 2048).removeAlpha().raw().toBuffer({ resolveWithObject: true });
  const W = 1280, H = 800;
  const yaw = +(process.env.VIEW_YAW ?? 0.0), pitch = +(process.env.VIEW_PITCH ?? 0.26), hfov = 1.75;
  const out = Buffer.alloc(W * H * 3);
  const f2 = Math.tan(hfov / 2);
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const dx = ((x + 0.5) / W * 2 - 1) * f2;
      const dy = -((y + 0.5) / H * 2 - 1) * f2 * (H / W);
      // obrót o pitch wokół X, potem yaw wokół Y
      let vx = dx, vy = dy, vz = -1;
      const cp = Math.cos(pitch), sp = Math.sin(pitch);
      [vy, vz] = [vy * cp - vz * sp, vy * sp + vz * cp];
      const cy = Math.cos(yaw * Math.PI * 2), sy = Math.sin(yaw * Math.PI * 2);
      [vx, vz] = [vx * cy + vz * sy, -vx * sy + vz * cy];
      const len = Math.hypot(vx, vy, vz);
      const u = 0.5 + Math.atan2(vx, -vz) / (2 * Math.PI);
      const v = 0.5 - Math.asin(vy / len) / Math.PI;
      const sx = Math.min(info.width - 1, Math.max(0, u * info.width));
      const sy2 = Math.min(info.height - 1, Math.max(0, v * info.height));
      // bilinear
      const x0 = Math.floor(sx), y0 = Math.floor(sy2), x1 = (x0 + 1) % info.width, y1 = Math.min(info.height - 1, y0 + 1);
      const fx = sx - x0, fy = sy2 - y0;
      for (let c = 0; c < 3; c++) {
        const a = data[(y0 * info.width + x0) * 3 + c], b = data[(y0 * info.width + x1) * 3 + c];
        const cc = data[(y1 * info.width + x0) * 3 + c], d = data[(y1 * info.width + x1) * 3 + c];
        out[(y * W + x) * 3 + c] = (a * (1 - fx) + b * fx) * (1 - fy) + (cc * (1 - fx) + d * fx) * fy;
      }
    }
  const o = join(texOut, 'window_view.webp');
  await sharp(out, { raw: { width: W, height: H, channels: 3 } }).blur(1.2).webp({ quality: 78, effort: 6 }).toFile(o);
  await sharp(out, { raw: { width: W, height: H, channels: 3 } }).resize(640, 400).blur(0.8).webp({ quality: 74, effort: 6 }).toFile(join(texOut, 'window_view_s.webp'));
  console.log(o.replace(root, ''), ((await stat(o)).size / 1024).toFixed(0) + ' KB');
}

// ---------- RGBE (Radiance .hdr)
function parseHDR(buf) {
  let pos = 0;
  const line = () => {
    let s = '';
    while (buf[pos] !== 10) s += String.fromCharCode(buf[pos++]);
    pos++;
    return s;
  };
  let l;
  while ((l = line()) !== '') {}
  const [, h, , w] = line().split(' ');
  const W = +w, H = +h;
  const rgbe = new Uint8Array(W * H * 4);
  for (let y = 0; y < H; y++) {
    if (buf[pos] === 2 && buf[pos + 1] === 2) {
      pos += 4;
      for (let c = 0; c < 4; c++) {
        let x = 0;
        while (x < W) {
          let n = buf[pos++];
          if (n > 128) {
            n -= 128;
            const v = buf[pos++];
            while (n--) rgbe[(y * W + x++) * 4 + c] = v;
          } else while (n--) rgbe[(y * W + x++) * 4 + c] = buf[pos++];
        }
      }
    } else {
      for (let x = 0; x < W; x++) for (let c = 0; c < 4; c++) rgbe[(y * W + x) * 4 + c] = buf[pos++];
    }
  }
  const f = new Float32Array(W * H * 3);
  for (let i = 0; i < W * H; i++) {
    const e = rgbe[i * 4 + 3];
    const s = e ? Math.pow(2, e - 136) : 0;
    f[i * 3] = rgbe[i * 4] * s;
    f[i * 3 + 1] = rgbe[i * 4 + 1] * s;
    f[i * 3 + 2] = rgbe[i * 4 + 2] * s;
  }
  return { W, H, f };
}
function downsample({ W, H, f }, w, h) {
  const o = new Float32Array(w * h * 3);
  const sx = W / w, sy = H / h;
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      let r = 0, g = 0, b = 0, n = 0;
      for (let j = Math.floor(y * sy); j < Math.floor((y + 1) * sy); j++)
        for (let i = Math.floor(x * sx); i < Math.floor((x + 1) * sx); i++) {
          const k = (j * W + i) * 3;
          r += f[k]; g += f[k + 1]; b += f[k + 2]; n++;
        }
      o.set([r / n, g / n, b / n], (y * w + x) * 3);
    }
  return { W: w, H: h, f: o };
}
function writeHDR({ W, H, f }) {
  const head = Buffer.from(`#?RADIANCE\nFORMAT=32-bit_rle_rgbe\n\n-Y ${H} +X ${W}\n`, 'ascii');
  const px = Buffer.alloc(W * H * 4);
  for (let i = 0; i < W * H; i++) {
    const r = f[i * 3], g = f[i * 3 + 1], b = f[i * 3 + 2];
    const m = Math.max(r, g, b);
    if (m < 1e-32) continue;
    const e = Math.ceil(Math.log2(m) + 1e-9);
    const s = Math.pow(2, -e) * 256;
    px[i * 4] = Math.min(255, r * s);
    px[i * 4 + 1] = Math.min(255, g * s);
    px[i * 4 + 2] = Math.min(255, b * s);
    px[i * 4 + 3] = e + 128;
  }
  return Buffer.concat([head, px]);
}
