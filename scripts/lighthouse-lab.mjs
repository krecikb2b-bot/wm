#!/usr/bin/env node
/**
 * E4.4 — Lighthouse mobile (default config: Moto G Power emulation, Slow 4G, CPU ×4) on
 * /lab/?debug=0, N runs, median. Lighthouse is pinned and run via npx (not a devDependency:
 * ~70 MB of deps for an occasional check — INTEGRATION_LOG D-009).
 *
 *   npm run lighthouse:lab            # 3 runs
 *   node scripts/lighthouse-lab.mjs --runs 5 --port 4183
 */
import { spawnSync } from "node:child_process";
import { existsSync } from "node:fs";
import { readFile, writeFile } from "node:fs/promises";
import path from "node:path";
import { ROOT, arg, ensureOutDir, median, startServer } from "./lab-lib.mjs";

const LH_VERSION = "13.6.0";
const PORT = Number(arg("port", 4183));
const RUNS = Number(arg("runs", 3));
const OUT = await ensureOutDir(path.resolve(ROOT, arg("out", ".lighthouse")));

const server = await startServer(PORT);
const url = `${server.base}/lab/?debug=0`;
const runs = [];
try {
  for (let i = 1; i <= RUNS; i++) {
    const file = path.join(OUT, `lab-mobile-${i}.json`);
    // run npm's npx-cli.js with this node binary: no shell (Windows .cmd shims need shell: true)
    const npxCli = path.join(
      path.dirname(process.execPath),
      "node_modules",
      "npm",
      "bin",
      "npx-cli.js",
    );
    const npx = existsSync(npxCli) ? [process.execPath, [npxCli]] : ["npx", []];
    const r = spawnSync(
      npx[0],
      [
        ...npx[1],
        "-y",
        `lighthouse@${LH_VERSION}`,
        url,
        "--only-categories=performance,accessibility,best-practices,seo",
        "--output=json",
        `--output-path=${file}`,
        "--chrome-flags=--headless=new",
        "--quiet",
      ],
      { stdio: "inherit" },
    );
    if (r.status !== 0) throw new Error(`lighthouse run ${i} failed (${r.status})`);
    const lhr = JSON.parse(await readFile(file, "utf8"));
    const a = lhr.audits;
    const row = {
      run: i,
      performance: Math.round(lhr.categories.performance.score * 100),
      accessibility: Math.round(lhr.categories.accessibility.score * 100),
      bestPractices: Math.round(lhr.categories["best-practices"].score * 100),
      seo: Math.round(lhr.categories.seo.score * 100),
      fcpMs: Math.round(a["first-contentful-paint"].numericValue),
      lcpMs: Math.round(a["largest-contentful-paint"].numericValue),
      tbtMs: Math.round(a["total-blocking-time"].numericValue),
      cls: +a["cumulative-layout-shift"].numericValue.toFixed(4),
      siMs: Math.round(a["speed-index"].numericValue),
      seqRequests: a["network-requests"].details.items.filter((q) => q.url.includes("/seq/"))
        .length,
      seqKiB: Math.round(
        a["network-requests"].details.items
          .filter((q) => q.url.includes("/seq/"))
          .reduce((t, q) => t + q.transferSize, 0) / 1024,
      ),
      totalKiB: Math.round(a["total-byte-weight"].numericValue / 1024),
      lighthouse: lhr.lighthouseVersion,
      chrome: lhr.environment?.hostUserAgent?.match(/Chrome\/[\d.]+/)?.[0],
    };
    runs.push(row);
    console.log(JSON.stringify(row));
  }
} finally {
  server.stop();
}

const keys = [
  "performance",
  "accessibility",
  "bestPractices",
  "seo",
  "fcpMs",
  "lcpMs",
  "tbtMs",
  "cls",
  "siMs",
  "totalKiB",
  "seqKiB",
];
const med = Object.fromEntries(keys.map((k) => [k, median(runs.map((r) => r[k]))]));
const gate = { performance: med.performance >= 85, cls: med.cls <= 0.05, lcp: med.lcpMs <= 2500 };
await writeFile(
  path.join(OUT, "lab-mobile-summary.json"),
  JSON.stringify({ url, runs, median: med, gate }, null, 1),
);
console.log("median", JSON.stringify(med), "gate §5.7", JSON.stringify(gate));
process.exit(Object.values(gate).every(Boolean) ? 0 : 1);
