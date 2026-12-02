#!/usr/bin/env node
/**
 * Video → frame-sequence importer (contract AGENT 02 <-> AGENT 03, docs/IMAGE_SEQUENCE_ENGINE.md §1).
 *
 *   npm run import:video -- --act 01-forest --desktop a16x9.mp4[,b16x9.mp4] [--mobile a9x16.mp4[,b.mp4]]
 *                           [--fps 24] [--frames 72] [--quality 76] [--focal-x 0.5]
 *                           [--out public/seq] [--replace] [--no-manifest]
 *
 * Steps:
 *  1. ffmpeg (npm `ffmpeg-static`) decodes every clip at --fps, scales/crops to the target size
 *     (desktop 1600×900 cover, mobile 720×1280 cover) → temporary PNGs. Several clips per variant are
 *     concatenated in the given order.
 *  2. No --mobile: the mobile variant is cropped from the 16:9 desktop clips (9:16 window centred on
 *     --focal-x, 0 = left edge, 1 = right edge).
 *  3. Frame counts are equalised: N = --frames, or min(desktop, mobile). Each variant is resampled
 *     uniformly to N (index i ← round(i × (M − 1) / (N − 1))), so desktop and mobile stay in sync.
 *  4. sharp encodes WebP (quality --quality, default 76; poster = frame 0 at quality + 5) as
 *     {out}/{act}/{desktop|mobile}/{act}_{0000}.webp + poster.webp; act.json is created if missing.
 *  5. scripts/build-manifest.mjs --dir {out} validates everything and writes {out}/manifest.json.
 *
 * Existing frames of the act are only replaced with --replace.
 */
import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import { mkdir, mkdtemp, readdir, rm, stat, writeFile } from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import ffmpegPath from "ffmpeg-static";
import sharp from "sharp";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const SIZES = { desktop: { w: 1600, h: 900 }, mobile: { w: 720, h: 1280 } };

function arg(name, fallback) {
  const i = process.argv.indexOf(`--${name}`);
  if (i < 0) return fallback;
  const v = process.argv[i + 1];
  return v === undefined || v.startsWith("--") ? true : v;
}
function die(msg) {
  console.error(`import:video: ${msg}`);
  process.exit(1);
}
const list = (v) =>
  typeof v === "string"
    ? v
        .split(",")
        .map((s) => s.trim())
        .filter(Boolean)
        .map((s) => path.resolve(s))
    : [];
const pad4 = (n) => String(n).padStart(4, "0");

const ACT = arg("act");
const DESKTOP = list(arg("desktop"));
const MOBILE = list(arg("mobile"));
const FPS = Number(arg("fps", 24));
const FRAMES = arg("frames") ? Number(arg("frames")) : 0;
const QUALITY = Number(arg("quality", 76));
const FOCAL_X = Number(arg("focal-x", 0.5));
const OUT = path.resolve(
  typeof arg("out") === "string" ? arg("out") : path.join(ROOT, "public", "seq"),
);
const REPLACE = !!arg("replace", false);
const MANIFEST = !arg("no-manifest", false);

if (typeof ACT !== "string" || !/^[0-9]{2}-[a-z0-9-]+$/.test(ACT))
  die('--act is required, e.g. "--act 01-forest" (NN-name, lowercase)');
if (!DESKTOP.length) die("--desktop is required (one or more 16:9 files, comma-separated)");
for (const f of [...DESKTOP, ...MOBILE]) if (!existsSync(f)) die(`file not found: ${f}`);
if (!(FPS > 0 && FPS <= 60)) die("--fps must be in (0, 60]");
if (FRAMES && !(Number.isInteger(FRAMES) && FRAMES >= 1))
  die("--frames must be a positive integer");
if (!(QUALITY >= 1 && QUALITY <= 100)) die("--quality must be 1..100");
if (!(FOCAL_X >= 0 && FOCAL_X <= 1)) die("--focal-x must be 0..1");
if (!ffmpegPath || !existsSync(ffmpegPath)) die("ffmpeg-static binary missing — run `npm install`");

function run(cmd, args) {
  return new Promise((resolve, reject) => {
    const child = spawn(cmd, args, { stdio: ["ignore", "ignore", "pipe"] });
    let err = "";
    child.stderr.on("data", (d) => (err = (err + d).slice(-4000)));
    child.on("error", reject);
    child.on("exit", (code) =>
      code === 0 ? resolve() : reject(new Error(`ffmpeg exited ${code}\n${err}`)),
    );
  });
}

/** Source resolution from `ffmpeg -i` (exits 1 without an output — expected). */
function probe(file) {
  return new Promise((resolve) => {
    const child = spawn(ffmpegPath, ["-hide_banner", "-i", file], {
      stdio: ["ignore", "ignore", "pipe"],
    });
    let err = "";
    child.stderr.on("data", (d) => (err += d));
    child.on("exit", () => {
      const m = /Video:.*?[\s,](\d{2,5})x(\d{2,5})[\s,[]/.exec(err);
      resolve(m ? { w: Number(m[1]), h: Number(m[2]) } : null);
    });
  });
}

/** Decode one clip into `dir/c{clip}_%05d.png`, already at the target size. */
async function extract(file, clip, dir, variant, cropFromWide) {
  const { w, h } = SIZES[variant];
  const fit = cropFromWide
    ? // 16:9 → 9:16 window at focal x
      `scale=-2:${h}:flags=lanczos,crop=${w}:${h}:(iw-${w})*${FOCAL_X}:0`
    : `scale=${w}:${h}:force_original_aspect_ratio=increase:flags=lanczos,crop=${w}:${h}`;
  await run(ffmpegPath, [
    "-hide_banner",
    "-loglevel",
    "error",
    "-i",
    file,
    "-an",
    "-vf",
    `fps=${FPS},${fit},setsar=1`,
    "-pix_fmt",
    "rgb24",
    path.join(dir, `c${pad4(clip)}_%05d.png`),
  ]);
}

async function decodeVariant(variant, files, cropFromWide, tmp) {
  const dir = path.join(tmp, variant);
  await mkdir(dir, { recursive: true });
  for (let c = 0; c < files.length; c++) {
    const src = await probe(files[c]);
    const { w, h } = SIZES[variant];
    // scale factor needed to cover the target (crop-from-wide covers by height only)
    const k = src ? (cropFromWide ? h / src.h : Math.max(w / src.w, h / src.h)) : 1;
    if (k > 1.01)
      console.log(
        `  WARNING ${variant}: ${path.basename(files[c])} is ${src.w}x${src.h} → upscaled ×${k.toFixed(2)} to ${w}x${h} (export a higher resolution if possible)`,
      );
    const before = (await readdir(dir)).length;
    await extract(files[c], c, dir, variant, cropFromWide);
    const n = (await readdir(dir)).length - before;
    if (!n) die(`${path.basename(files[c])}: ffmpeg produced no frames`);
    console.log(`  ${variant}: ${path.basename(files[c])} → ${n} frames @ ${FPS} fps`);
  }
  // names sort as clip order, then frame order
  return (await readdir(dir))
    .filter((f) => f.endsWith(".png"))
    .sort()
    .map((f) => path.join(dir, f));
}

function resample(frames, n) {
  if (n === frames.length) return frames;
  if (n === 1) return [frames[0]];
  return Array.from(
    { length: n },
    (_, i) => frames[Math.round((i * (frames.length - 1)) / (n - 1))],
  );
}

async function pool(items, size, fn) {
  let next = 0;
  await Promise.all(
    Array.from({ length: Math.min(size, items.length) }, async () => {
      while (next < items.length) {
        const i = next++;
        await fn(items[i], i);
      }
    }),
  );
}

async function prepareTarget(variant) {
  const dir = path.join(OUT, ACT, variant);
  if (existsSync(dir)) {
    const old = (await readdir(dir)).filter((f) => f.endsWith(".webp"));
    if (old.length && !REPLACE)
      die(`${dir} already has ${old.length} .webp file(s) — add --replace to overwrite this act`);
    await Promise.all(old.map((f) => rm(path.join(dir, f))));
  }
  await mkdir(dir, { recursive: true });
  return dir;
}

async function main() {
  const t0 = performance.now();
  const tmp = await mkdtemp(path.join(os.tmpdir(), "import-video-"));
  try {
    console.log(`import:video ${ACT} → ${OUT}`);
    const desk = await decodeVariant("desktop", DESKTOP, false, tmp);
    const mob = MOBILE.length
      ? await decodeVariant("mobile", MOBILE, false, tmp)
      : await decodeVariant("mobile", DESKTOP, true, tmp);
    if (!MOBILE.length) console.log(`  mobile: cropped from 16:9 at focal x = ${FOCAL_X}`);

    const n = FRAMES || Math.min(desk.length, mob.length);
    if (desk.length !== mob.length || FRAMES)
      console.log(
        `  equalising: desktop ${desk.length} / mobile ${mob.length} → ${n} frames each` +
          (Math.max(desk.length, mob.length) > 1.15 * Math.min(desk.length, mob.length)
            ? "  (WARNING: clips differ in length by >15% — check that they show the same shot)"
            : ""),
      );
    if (FRAMES > Math.min(desk.length, mob.length))
      console.log(`  WARNING: --frames ${FRAMES} > source frames → some frames are duplicated`);

    const sum = {};
    for (const [variant, src] of [
      ["desktop", resample(desk, n)],
      ["mobile", resample(mob, n)],
    ]) {
      const dir = await prepareTarget(variant);
      let bytes = 0;
      await pool(
        src,
        Math.max(2, Math.min(8, os.availableParallelism?.() ?? 4)),
        async (png, i) => {
          const out = path.join(dir, `${ACT}_${pad4(i)}.webp`);
          await sharp(png).webp({ quality: QUALITY, effort: 4 }).toFile(out);
          const { size } = await stat(out); // read before `+=`: `bytes += await …` would race
          bytes += size;
        },
      );
      await sharp(src[0])
        .webp({ quality: Math.min(QUALITY + 5, 90), effort: 5 })
        .toFile(path.join(dir, "poster.webp"));
      sum[variant] = bytes;
    }

    const actJson = path.join(OUT, ACT, "act.json");
    if (!existsSync(actJson)) {
      const { dominant } = await sharp(desk[0]).stats();
      const hex = (v) =>
        Math.round(v * 0.35)
          .toString(16)
          .padStart(2, "0"); // darkened
      const meta = {
        fallbackColor: `#${hex(dominant.r)}${hex(dominant.g)}${hex(dominant.b)}`,
        isAI: true,
        focal: { desktop: { x: 0.5, y: 0.5 }, mobile: { x: 0.5, y: 0.5 } },
      };
      await writeFile(actJson, JSON.stringify(meta, null, 2) + "\n");
      console.log(
        `  act.json created (isAI: true, fallbackColor ${meta.fallbackColor}) — review it`,
      );
    }

    const mib = (b) => (b / 1048576).toFixed(2);
    console.log(
      `  wrote ${n} + ${n} frames · desktop ${mib(sum.desktop)} MiB (${(sum.desktop / n / 1024).toFixed(0)} KB/frame)` +
        ` · mobile ${mib(sum.mobile)} MiB (${(sum.mobile / n / 1024).toFixed(0)} KB/frame)` +
        ` · ${((performance.now() - t0) / 1000).toFixed(1)} s`,
    );
  } finally {
    await rm(tmp, { recursive: true, force: true });
  }

  if (MANIFEST) {
    await new Promise((resolve, reject) => {
      const child = spawn(
        process.execPath,
        [path.join(ROOT, "scripts", "build-manifest.mjs"), "--dir", OUT],
        { stdio: "inherit" },
      );
      child.on("exit", (code) =>
        code === 0 ? resolve() : reject(new Error(`build-manifest failed (${code})`)),
      );
    });
  }
}

main().catch((err) => {
  console.error(err.message ?? err);
  process.exit(1);
});
