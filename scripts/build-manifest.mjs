#!/usr/bin/env node
/**
 * Builds public/seq/manifest.json from the files in public/seq/ (contract AGENT 02 <-> AGENT 03,
 * TECHNICAL_ARCHITECTURE §3).
 *
 * Expected layout per act:
 *   public/seq/{act}/{desktop|mobile}/{act}_{0000}.webp  (0-based, contiguous, 4 digits)
 *   public/seq/{act}/{desktop|mobile}/poster.webp
 *   public/seq/{act}/act.json   optional: { fallbackColor, isAI, focal: { desktop:{x,y}, mobile:{x,y} } }
 *
 * FAILS (exit 1) when:
 *   - desktop and mobile frame counts differ in an act,
 *   - frame numbering has gaps / unexpected file names,
 *   - frames inside one variant have different dimensions,
 *   - a variant or a poster is missing.
 *
 * Usage: node scripts/build-manifest.mjs [--dir public/seq]
 */
import { readdir, readFile, stat, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";
import sharp from "sharp";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
// `--dir <path>` builds the manifest for another sequence root (e.g. a trial import); default public/seq
const dirArg = process.argv.indexOf("--dir");
const SEQ_DIR =
  dirArg > 0 && process.argv[dirArg + 1]
    ? path.resolve(process.argv[dirArg + 1])
    : path.join(ROOT, "public", "seq");
const VARIANTS = ["desktop", "mobile"];
const EXT = ".webp";

const errors = [];
const fail = (msg) => errors.push(msg);

async function exists(p) {
  try {
    await stat(p);
    return true;
  } catch {
    return false;
  }
}

async function readVariant(actId, variant) {
  const dir = path.join(SEQ_DIR, actId, variant);
  if (!(await exists(dir))) {
    fail(`${actId}: missing variant directory "${variant}"`);
    return null;
  }
  const re = new RegExp(`^${actId.replace(/[-]/g, "\\-")}_(\\d{4})\\${EXT}$`);
  const files = (await readdir(dir)).filter((f) => f !== `poster${EXT}`);
  const frames = [];
  for (const f of files) {
    const m = re.exec(f);
    if (!m) {
      fail(`${actId}/${variant}: unexpected file "${f}" (expected ${actId}_0000${EXT})`);
      continue;
    }
    frames.push({ index: Number(m[1]), file: f });
  }
  frames.sort((a, b) => a.index - b.index);
  frames.forEach((fr, i) => {
    if (fr.index !== i)
      fail(`${actId}/${variant}: frame numbering gap at index ${i} (found ${fr.file})`);
  });
  if (frames.length === 0) {
    fail(`${actId}/${variant}: no frames`);
    return null;
  }

  let width = 0;
  let height = 0;
  let bytesTotal = 0;
  for (const fr of frames) {
    const p = path.join(dir, fr.file);
    bytesTotal += (await stat(p)).size;
    const meta = await sharp(p).metadata();
    if (!width) {
      width = meta.width;
      height = meta.height;
    } else if (meta.width !== width || meta.height !== height) {
      fail(
        `${actId}/${variant}: ${fr.file} is ${meta.width}x${meta.height}, expected ${width}x${height}`,
      );
    }
  }

  const posterPath = path.join(dir, `poster${EXT}`);
  let posterBytes = 0;
  if (await exists(posterPath)) posterBytes = (await stat(posterPath)).size;
  else fail(`${actId}/${variant}: missing poster${EXT}`);

  return {
    frameCount: frames.length,
    urlPattern: `/seq/${actId}/${variant}/${actId}_{0000}${EXT}`,
    width,
    height,
    poster: `/seq/${actId}/${variant}/poster${EXT}`,
    bytesTotal,
    posterBytes,
  };
}

async function main() {
  if (!(await exists(SEQ_DIR))) {
    console.error(`No ${SEQ_DIR}. Run "npm run gen:testseq" first.`);
    process.exit(1);
  }
  const actIds = (await readdir(SEQ_DIR, { withFileTypes: true }))
    .filter((e) => e.isDirectory())
    .map((e) => e.name)
    .sort();

  const acts = [];
  let grand = { desktop: 0, mobile: 0 };
  for (const id of actIds) {
    let meta = {};
    const metaPath = path.join(SEQ_DIR, id, "act.json");
    if (await exists(metaPath)) meta = JSON.parse(await readFile(metaPath, "utf8"));

    const variants = {};
    for (const v of VARIANTS) variants[v] = await readVariant(id, v);
    if (!variants.desktop || !variants.mobile) continue;

    if (variants.desktop.frameCount !== variants.mobile.frameCount) {
      fail(
        `${id}: frame count mismatch desktop=${variants.desktop.frameCount} mobile=${variants.mobile.frameCount}`,
      );
      continue;
    }

    const out = {
      id,
      frameCount: variants.desktop.frameCount,
      fallbackColor: meta.fallbackColor ?? "#0B110D",
      isAI: Boolean(meta.isAI),
      variants: {},
    };
    for (const v of VARIANTS) {
      const { posterBytes, ...rest } = variants[v];
      const focal = meta.focal?.[v] ?? { x: 0.5, y: 0.5 };
      out.variants[v] = { ...rest, focal };
      grand[v] += rest.bytesTotal + posterBytes;
    }
    acts.push(out);
  }

  if (errors.length) {
    console.error("build-manifest FAILED:");
    for (const e of errors) console.error("  - " + e);
    process.exit(1);
  }

  const manifest = { version: 1, generatedAt: new Date().toISOString(), acts };
  await writeFile(path.join(SEQ_DIR, "manifest.json"), JSON.stringify(manifest, null, 2) + "\n");

  console.log(`manifest.json: ${acts.length} act(s)`);
  for (const a of acts) {
    const d = a.variants.desktop;
    const m = a.variants.mobile;
    console.log(
      `  ${a.id}: ${a.frameCount} frames · desktop ${d.width}x${d.height} ${(d.bytesTotal / 1048576).toFixed(2)} MiB · mobile ${m.width}x${m.height} ${(m.bytesTotal / 1048576).toFixed(2)} MiB`,
    );
  }
  console.log(
    `  TOTAL (frames + posters): desktop ${(grand.desktop / 1048576).toFixed(2)} MiB · mobile ${(grand.mobile / 1048576).toFixed(2)} MiB`,
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
