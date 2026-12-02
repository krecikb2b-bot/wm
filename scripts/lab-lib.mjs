/**
 * Shared helpers for the /lab test scripts (E4.4): static server lifecycle, page factory with
 * console/network logging, engine stats polling, canvas probing. No test logic here.
 */
import { spawn } from "node:child_process";
import { existsSync } from "node:fs";
import { mkdir } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

export const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

/** `--name value` / `--flag` CLI parsing. */
export function arg(name, fallback) {
  const i = process.argv.indexOf(`--${name}`);
  if (i < 0) return fallback;
  const v = process.argv[i + 1];
  return v === undefined || v.startsWith("--") ? true : v;
}

export async function ensureOutDir(dir) {
  await mkdir(dir, { recursive: true });
  return dir;
}

/** Starts scripts/serve-out.mjs on `port` (never 4173 — reserved for the main session). */
export async function startServer(port) {
  if (!existsSync(path.join(ROOT, "out", "lab", "index.html"))) {
    throw new Error("out/lab/index.html not found — run `npm run build` first");
  }
  const child = spawn(
    process.execPath,
    [path.join(ROOT, "scripts", "serve-out.mjs"), "--port", String(port)],
    {
      stdio: ["ignore", "pipe", "pipe"],
    },
  );
  let stderr = "";
  child.stderr.on("data", (d) => (stderr += d));
  await new Promise((resolve, reject) => {
    const t = setTimeout(
      () => reject(new Error(`server did not start on :${port} ${stderr}`)),
      10000,
    );
    child.stdout.on("data", (d) => {
      if (String(d).includes("Serving")) {
        clearTimeout(t);
        resolve();
      }
    });
    child.on("exit", (code) => {
      clearTimeout(t);
      reject(new Error(`server exited (${code}) ${stderr}`));
    });
  });
  const stop = () => {
    if (child.exitCode === null) child.kill();
  };
  process.on("exit", stop);
  // 127.0.0.1, not "localhost": another app may hold [::1]:port and "localhost" resolves to ::1 first
  return { base: `http://127.0.0.1:${port}`, stop };
}

/**
 * New context + page with logs. `firstDrawProbe` injects a 50 ms poller that records
 * performance.now() of the first canvas draw into window.__firstDrawAt.
 */
export async function newPage(
  browser,
  base,
  { ctx: ctxOpts = {}, url = "/lab/", beforeGoto } = {},
) {
  const ctx = await browser.newContext({ viewport: { width: 1440, height: 900 }, ...ctxOpts });
  await ctx.addInitScript(() => {
    const id = setInterval(() => {
      const s = window.__seqStats?.();
      if (s && (s.draws > 0 || s.tier === "C")) {
        window.__firstDrawAt = performance.now();
        clearInterval(id);
      }
    }, 50);
    window.__lcp = 0;
    try {
      new PerformanceObserver((l) => {
        for (const e of l.getEntries()) window.__lcp = e.startTime;
      }).observe({ type: "largest-contentful-paint", buffered: true });
    } catch {
      /* Firefox: no LCP */
    }
  });
  const page = await ctx.newPage();
  const log = { consoleErrors: [], pageErrors: [], http: [], requestFailed: [] };
  page.on("console", (m) => {
    if (m.type() === "error") log.consoleErrors.push(m.text());
  });
  page.on("pageerror", (e) => log.pageErrors.push(String(e)));
  page.on("requestfailed", (r) =>
    log.requestFailed.push(`${r.failure()?.errorText ?? "?"} ${r.url()}`),
  );
  page.on("response", (r) => {
    if (r.status() >= 400) log.http.push(`${r.status()} ${r.url()}`);
  });
  if (beforeGoto) await beforeGoto(page, ctx);
  await page.goto(base + url, { waitUntil: "load" });
  return { ctx, page, log };
}

export const stats = (page) => page.evaluate(() => window.__seqStats?.() ?? null);

export async function waitFor(page, pred, timeout = 10000) {
  const t0 = Date.now();
  while (Date.now() - t0 < timeout) {
    const s = await stats(page);
    if (s && pred(s)) return s;
    await sleep(100);
  }
  return stats(page);
}

/** Centre pixel of the canvas + whether the canvas is currently shown (opacity). */
export const canvasProbe = (page) =>
  page.evaluate(() => {
    const c = document.querySelector("canvas");
    if (!c) return { present: false };
    const shown = Number(getComputedStyle(c).opacity) > 0.5;
    if (!c.width) return { present: true, shown, rgb: null };
    const t = document.createElement("canvas");
    t.width = 1;
    t.height = 1;
    const x = t.getContext("2d");
    x.drawImage(c, c.width / 2, c.height / 2, 1, 1, 0, 0, 1, 1);
    const d = x.getImageData(0, 0, 1, 1).data;
    return { present: true, shown, rgb: [d[0], d[1], d[2]] };
  });

/** Canvas shown but its centre is pure black = cleared backing store, nothing drawn. */
export const isBlank = (p) => p.present && p.shown && (!p.rgb || p.rgb.every((v) => v < 3));

export async function stageBounds(page) {
  return page.evaluate(() => {
    const secs = [...document.querySelectorAll("[data-act]")];
    const top = secs[0].getBoundingClientRect().top + scrollY;
    const bottom = secs.at(-1).getBoundingClientRect().bottom + scrollY;
    return {
      top,
      bottom,
      vh: innerHeight,
      max: document.documentElement.scrollHeight - innerHeight,
    };
  });
}

export async function wheelScroll(page, from, to, step, delay, onStep) {
  const dir = Math.sign(to - from);
  for (let y = from; dir > 0 ? y <= to : y >= to; y += step * dir) {
    await page.mouse.wheel(0, step * dir);
    await sleep(delay);
    if (onStep) await onStep();
  }
}

export function pick(s) {
  if (!s || s.tier === "C") return s;
  const keys = [
    "tier",
    "variant",
    "activeAct",
    "targetFrame",
    "drawnFrame",
    "drawnAct",
    "l1Count",
    "l1MiB",
    "l2Count",
    "l2Max",
    "l2MiB",
    "failedFrames",
    "failedActs",
    "draws",
    "staleDraws",
    "maxStaleDistance",
    "p75FrameMs",
    "p75DrawMs",
    "p75DecodeMs",
    "canvasPx",
    "tierDowngrades",
    "tierUpgrades",
    "rafBaselineMs",
    "frameLimitMs",
    "perfWindows",
  ];
  return Object.fromEntries(keys.map((k) => [k, s[k]]));
}

export const percentile = (arr, p) => {
  if (!arr.length) return null;
  const s = [...arr].sort((a, b) => a - b);
  return s[Math.min(s.length - 1, Math.max(0, Math.ceil(p * s.length) - 1))];
};
export const median = (arr) => percentile(arr, 0.5);
