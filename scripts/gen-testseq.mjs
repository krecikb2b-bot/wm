#!/usr/bin/env node
/**
 * E4.2 — synthetic test sequence generator (D-001: Node + sharp, no ffmpeg).
 *
 * Output (contract with AGENT 02, TECHNICAL_ARCHITECTURE §3):
 *   public/seq/{act}/{desktop|mobile}/{act}_{0000}.webp   frames, 0-based, 4-digit
 *   public/seq/{act}/{desktop|mobile}/poster.webp         static frame (tier C + LCP)
 *   public/seq/{act}/act.json                             art-direction meta for build-manifest
 *
 * Every frame shows: big frame number, act id + variant, a moving shape, a progress bar,
 * a 10% grid with rule-of-thirds lines and a marked focal point (crosshair).
 *
 * Usage: node scripts/gen-testseq.mjs [--frames 90] [--quality 75]
 */
import { mkdir, rm, writeFile, stat, readdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SEQ_DIR = path.join(ROOT, "public", "seq");

const args = process.argv.slice(2);
const argVal = (name, def) => {
  const i = args.indexOf(name);
  return i >= 0 && args[i + 1] ? Number(args[i + 1]) : def;
};
const FRAMES = argVal("--frames", 90);
const QUALITY = argVal("--quality", 75);

const VARIANTS = {
  desktop: { width: 1600, height: 900 },
  mobile: { width: 720, height: 1280 },
};

/** Test acts. Focal points deliberately off-centre so cover+focal cropping is visible. */
const ACTS = [
  {
    id: "test-a",
    hue: 195, // cold (dawn, act 01 mood)
    fallbackColor: "#0B110D",
    focal: { desktop: { x: 0.5, y: 0.5 }, mobile: { x: 0.5, y: 0.45 } },
  },
  {
    id: "test-b",
    hue: 30, // warm (day)
    fallbackColor: "#121A15",
    focal: { desktop: { x: 0.68, y: 0.4 }, mobile: { x: 0.6, y: 0.4 } },
  },
];

const pad4 = (n) => String(n).padStart(4, "0");

function frameSvg(act, variant, { width: W, height: H }, i, n) {
  const t = n > 1 ? i / (n - 1) : 0;
  const focal = act.focal[variant];
  const fx = focal.x * W;
  const fy = focal.y * H;
  const h1 = (act.hue + t * 60) % 360;
  const h2 = (act.hue + 140 + t * 60) % 360;
  const minSide = Math.min(W, H);

  // moving shape: circle on a sine path across the frame
  const cx = W * (0.08 + 0.84 * t);
  const cy = H * (0.5 + 0.28 * Math.sin(t * Math.PI * 4));
  const r = minSide * 0.07;
  // rotating square orbiting the focal point
  const ang = t * 360 * 2;
  const orbit = minSide * 0.16;
  const sx = fx + orbit * Math.cos((ang * Math.PI) / 180);
  const sy = fy + orbit * Math.sin((ang * Math.PI) / 180);
  const sq = minSide * 0.05;

  let grid = "";
  for (let k = 1; k < 10; k++) {
    const gx = (W * k) / 10;
    const gy = (H * k) / 10;
    grid += `<line x1="${gx}" y1="0" x2="${gx}" y2="${H}" stroke="#fff" stroke-opacity="0.12" stroke-width="1"/>`;
    grid += `<line x1="0" y1="${gy}" x2="${W}" y2="${gy}" stroke="#fff" stroke-opacity="0.12" stroke-width="1"/>`;
    grid += `<text x="${gx + 4}" y="${H - 8}" font-family="Arial, sans-serif" font-size="${minSide * 0.022}" fill="#fff" fill-opacity="0.5">${k * 10}%</text>`;
  }
  for (const k of [1, 2]) {
    grid += `<line x1="${(W * k) / 3}" y1="0" x2="${(W * k) / 3}" y2="${H}" stroke="#ffd27a" stroke-opacity="0.35" stroke-dasharray="8 8" stroke-width="2"/>`;
    grid += `<line x1="0" y1="${(H * k) / 3}" x2="${W}" y2="${(H * k) / 3}" stroke="#ffd27a" stroke-opacity="0.35" stroke-dasharray="8 8" stroke-width="2"/>`;
  }

  const big = minSide * 0.34;
  const label = minSide * 0.04;
  const fr = minSide * 0.06;

  return `<svg xmlns="http://www.w3.org/2000/svg" width="${W}" height="${H}" viewBox="0 0 ${W} ${H}">
  <defs>
    <linearGradient id="bg" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="hsl(${h1},45%,22%)"/>
      <stop offset="1" stop-color="hsl(${h2},40%,12%)"/>
    </linearGradient>
  </defs>
  <rect width="${W}" height="${H}" fill="url(#bg)"/>
  ${grid}
  <rect x="2" y="2" width="${W - 4}" height="${H - 4}" fill="none" stroke="#fff" stroke-opacity="0.5" stroke-width="4"/>
  <circle cx="${cx}" cy="${cy}" r="${r}" fill="hsl(${(h1 + 180) % 360},80%,60%)" fill-opacity="0.85"/>
  <rect x="${sx - sq / 2}" y="${sy - sq / 2}" width="${sq}" height="${sq}" fill="#ECE8DF" transform="rotate(${ang} ${sx} ${sy})"/>
  <g stroke="#C8873A" stroke-width="4" fill="none">
    <circle cx="${fx}" cy="${fy}" r="${fr}"/>
    <line x1="${fx - fr * 1.6}" y1="${fy}" x2="${fx + fr * 1.6}" y2="${fy}"/>
    <line x1="${fx}" y1="${fy - fr * 1.6}" x2="${fx}" y2="${fy + fr * 1.6}"/>
  </g>
  <text x="${fx + fr * 1.2}" y="${fy - fr * 1.2}" font-family="Arial, sans-serif" font-size="${label * 0.7}" font-weight="700" fill="#C8873A">FOCAL ${focal.x.toFixed(2)},${focal.y.toFixed(2)}</text>
  <text x="${W / 2}" y="${H / 2 + big * 0.36}" text-anchor="middle" font-family="Arial, sans-serif" font-size="${big}" font-weight="700" fill="#ECE8DF" fill-opacity="0.92" stroke="#0B110D" stroke-width="${big * 0.02}">${pad4(i)}</text>
  <text x="${minSide * 0.04}" y="${minSide * 0.08}" font-family="Arial, sans-serif" font-size="${label}" font-weight="700" fill="#ECE8DF">${act.id.toUpperCase()} · ${variant.toUpperCase()} · ${W}×${H}</text>
  <text x="${minSide * 0.04}" y="${minSide * 0.08 + label * 1.3}" font-family="Arial, sans-serif" font-size="${label * 0.7}" fill="#BDB5A6">frame ${i + 1}/${n} · t=${t.toFixed(3)}</text>
  <rect x="0" y="${H - minSide * 0.012}" width="${W * t}" height="${minSide * 0.012}" fill="#C8873A"/>
</svg>`;
}

async function pool(items, size, fn) {
  let idx = 0;
  const workers = Array.from({ length: size }, async () => {
    while (idx < items.length) {
      const my = idx++;
      await fn(items[my]);
    }
  });
  await Promise.all(workers);
}

async function dirBytes(dir) {
  let total = 0;
  for (const e of await readdir(dir, { withFileTypes: true })) {
    const p = path.join(dir, e.name);
    total += e.isDirectory() ? await dirBytes(p) : (await stat(p)).size;
  }
  return total;
}

async function main() {
  const t0 = performance.now();
  const jobs = [];
  for (const act of ACTS) {
    const actDir = path.join(SEQ_DIR, act.id);
    await rm(actDir, { recursive: true, force: true });
    for (const [variant, size] of Object.entries(VARIANTS)) {
      await mkdir(path.join(actDir, variant), { recursive: true });
      for (let i = 0; i < FRAMES; i++) jobs.push({ act, variant, size, i });
    }
    await writeFile(
      path.join(actDir, "act.json"),
      JSON.stringify(
        {
          fallbackColor: act.fallbackColor,
          isAI: false,
          focal: act.focal,
          note: "Synthetic test sequence (scripts/gen-testseq.mjs). Not a production asset.",
        },
        null,
        2,
      ) + "\n",
    );
  }

  await pool(jobs, 8, async ({ act, variant, size, i }) => {
    const svg = frameSvg(act, variant, size, i, FRAMES);
    const out = path.join(SEQ_DIR, act.id, variant, `${act.id}_${pad4(i)}.webp`);
    await sharp(Buffer.from(svg)).webp({ quality: QUALITY, effort: 4 }).toFile(out);
    if (i === 0) {
      const poster = path.join(SEQ_DIR, act.id, variant, "poster.webp");
      await sharp(Buffer.from(svg))
        .webp({ quality: Math.min(QUALITY + 5, 90), effort: 5 })
        .toFile(poster);
    }
  });

  console.log(
    `Generated ${jobs.length} frames in ${((performance.now() - t0) / 1000).toFixed(1)} s`,
  );
  for (const act of ACTS) {
    for (const variant of Object.keys(VARIANTS)) {
      const b = await dirBytes(path.join(SEQ_DIR, act.id, variant));
      console.log(`  ${act.id}/${variant}: ${(b / 1024 / 1024).toFixed(2)} MiB (incl. poster)`);
    }
  }
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
