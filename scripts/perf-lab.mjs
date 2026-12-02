#!/usr/bin/env node
/**
 * E4.4 — measurements (no pass/fail) for /lab: slow networks, CPU throttling, memory.
 * Chrome only (CDP). Writes test-results/lab/perf-lab.json.
 *
 *   npm run perf:lab                         # all
 *   node scripts/perf-lab.mjs --only net,cpu,mem --port 4181
 */
import { execFileSync } from "node:child_process";
import { writeFile } from "node:fs/promises";
import path from "node:path";
import { chromium } from "playwright-core";
import {
  ROOT,
  arg,
  canvasProbe,
  ensureOutDir,
  isBlank,
  newPage,
  percentile,
  pick,
  sleep,
  stageBounds,
  startServer,
  stats,
  waitFor,
} from "./lab-lib.mjs";

const PORT = Number(arg("port", 4181));
const OUT = await ensureOutDir(path.resolve(ROOT, arg("out", "test-results/lab")));
const ONLY = String(arg("only", "net,cpu,mem")).split(",");
/** extra Chrome switches (without leading --, comma-separated) for memory runs, e.g. --mem-args disable-accelerated-2d-canvas */
const MEM_ARGS = String(arg("mem-args", ""))
  .split(",")
  .filter(Boolean)
  .map((a) => `--${a}`);

const DESKTOP = { viewport: { width: 1440, height: 900 } };
const MOBILE = {
  viewport: { width: 390, height: 844 },
  deviceScaleFactor: 3,
  isMobile: true,
  hasTouch: true,
};

/**
 * Network profiles. "slow4g" = Lighthouse mobile throttling (150 ms RTT, 1.6 Mbps down, 750 kbps up);
 * "fast3g" = Chrome DevTools "3G" preset (562.5 ms, 1.44 Mbps, 675 kbps).
 */
const NET = {
  none: null,
  slow4g: {
    latency: 150,
    downloadThroughput: (1.6 * 1024 * 1024) / 8,
    uploadThroughput: (750 * 1024) / 8,
  },
  fast3g: {
    latency: 562.5,
    downloadThroughput: (1.44 * 1024 * 1024) / 8,
    uploadThroughput: (675 * 1024) / 8,
  },
};

const result = { when: new Date().toISOString() };
const server = await startServer(PORT);
const base = server.base;
const browser = await chromium.launch({ channel: "chrome", headless: true });
result.chrome = browser.version();

async function cdpSetup(page, { net, cpu } = {}) {
  const cdp = await page.context().newCDPSession(page);
  if (net) {
    await cdp.send("Network.enable");
    await cdp.send("Network.emulateNetworkConditions", { offline: false, ...net });
  }
  if (cpu) await cdp.send("Emulation.setCPUThrottlingRate", { rate: cpu });
  return cdp;
}

/** Fast scroll across the stage, sampling the gap between target and drawn frame. */
async function fastScroll(page, b, { step = 600, delay = 50 } = {}) {
  const gaps = [];
  let blank = 0;
  let wrongAct = 0;
  let n = 0;
  for (let y = 0; y <= b.max; y += step) {
    await page.evaluate((v) => window.scrollTo(0, v), y);
    await sleep(delay);
    const s = await stats(page);
    const p = await canvasProbe(page);
    n++;
    if (isBlank(p)) blank++;
    if (s.drawnAct !== s.activeAct) wrongAct++;
    else gaps.push(Math.abs(s.targetFrame - s.drawnFrame));
  }
  return {
    samples: n,
    blank,
    wrongAct,
    gapMax: Math.max(...gaps),
    gapP50: percentile(gaps, 0.5),
    gapP90: percentile(gaps, 0.9),
  };
}

try {
  // ------------------------------------------------------------ slow networks
  if (ONLY.includes("net")) {
    result.net = [];
    for (const [profile, net] of Object.entries(NET)) {
      for (const [variant, ctx] of [
        ["desktop", DESKTOP],
        ["mobile", MOBILE],
      ]) {
        const seqResponses = [];
        const {
          ctx: c,
          page,
          log,
        } = await newPage(browser, base, {
          ctx,
          beforeGoto: async (pg) => {
            await cdpSetup(pg, { net });
            pg.on("response", (r) => {
              if (r.url().includes("/seq/") && !r.url().includes("poster"))
                seqResponses.push(r.url());
            });
          },
        });
        await page
          .waitForFunction(() => window.__firstDrawAt, null, { timeout: 60000 })
          .catch(() => {});
        const t = await page.evaluate(() => ({
          firstDraw: window.__firstDrawAt ?? null,
          lcp: window.__lcp,
          now: performance.now(),
        }));
        // L1 fill 5 s after navigation start (no scrolling)
        if (t.now < 5000) await sleep(5000 - t.now);
        const at5 = await stats(page);
        const b = await stageBounds(page);
        const fast = await fastScroll(page, b);
        const tEnd = Date.now();
        const settled = await waitFor(
          page,
          (s) => s.drawnFrame === s.targetFrame && s.drawnAct === s.activeAct,
          30000,
        );
        const row = {
          profile,
          variant,
          tier: at5?.tier,
          reasons: at5?.tierReasons,
          firstDrawMs: t.firstDraw && Math.round(t.firstDraw),
          posterLcpMs: Math.round(t.lcp),
          at5s: {
            l1Count: at5.l1Count,
            l1MiB: at5.l1MiB,
            l2Count: at5.l2Count,
            frameResponses: seqResponses.length,
          },
          fastScroll: fast,
          settleAfterScrollMs: Date.now() - tEnd,
          settled: pick(settled),
          errors: [...log.pageErrors, ...log.consoleErrors, ...log.http].slice(0, 5),
        };
        result.net.push(row);
        console.log("net", JSON.stringify(row));
        await c.close();
      }
    }
  }

  // ------------------------------------------------------------ CPU throttling
  if (ONLY.includes("cpu")) {
    result.cpu = [];
    const cases = [
      ["desktop", DESKTOP, "/lab/", 1],
      ["desktop", DESKTOP, "/lab/", 4],
      ["desktop", DESKTOP, "/lab/?debug=0", 4],
      ["mobile", MOBILE, "/lab/", 4],
      ["mobile", MOBILE, "/lab/?debug=0", 4],
    ];
    for (const [variant, ctx, url, rate] of cases) {
      const {
        ctx: c,
        page,
        log,
      } = await newPage(browser, base, {
        ctx,
        url,
        beforeGoto: (pg) => cdpSetup(pg, { cpu: rate }),
      });
      await waitFor(page, (s) => s.draws > 0, 20000);
      // cold window: decode p75 right after first draw (initial burst, before warm-up ends)
      const cold = await stats(page);
      await sleep(3500); // past ENGINE_CONFIG.perfWarmupMs
      const b = await stageBounds(page);
      const series = [];
      // continuous wheel scroll ~60 steps/s for the whole stage, then back
      for (const dir of [1, -1]) {
        const t0 = Date.now();
        let y = dir > 0 ? 0 : b.max;
        let lastSample = 0;
        while (dir > 0 ? y < b.max : y > 0) {
          await page.mouse.wheel(0, 60 * dir);
          y += 60 * dir;
          await sleep(16);
          if (Date.now() - lastSample > 400) {
            lastSample = Date.now();
            const s = await stats(page);
            series.push({
              t: Date.now() - t0,
              tier: s.tier,
              frame: s.p75FrameMs,
              decode: s.p75DecodeMs,
              draw: s.p75DrawMs,
              downgrades: s.tierDowngrades,
            });
          }
        }
      }
      const end = await stats(page);
      const rafP75 = await page.evaluate(
        () =>
          new Promise((resolve) => {
            const d = [];
            let last = performance.now();
            const f = (t) => {
              d.push(t - last);
              last = t;
              if (d.length < 90) requestAnimationFrame(f);
              else resolve(d.sort((a, b) => a - b)[Math.ceil(0.75 * d.length) - 1]);
            };
            requestAnimationFrame(f);
          }),
      );
      const frames = series.map((s) => s.frame).filter(Boolean);
      const decodes = series.map((s) => s.decode).filter(Boolean);
      const row = {
        variant,
        url,
        cpuRate: rate,
        startTier: cold.tier,
        reasons: cold.tierReasons,
        coldDecodeP75: cold.p75DecodeMs,
        coldFrameP75: cold.p75FrameMs,
        scrollFrameP75: { median: percentile(frames, 0.5), max: Math.max(...frames) },
        scrollDecodeP75: { median: percentile(decodes, 0.5), max: Math.max(...decodes) },
        drawP75Max: Math.max(...series.map((s) => s.draw)),
        idleRafP75Ms: Math.round(rafP75 * 10) / 10,
        endTier: end.tier,
        tierDowngrades: end.tierDowngrades,
        firstDowngradeAtMs: series.find((s) => s.downgrades > 0)?.t ?? null,
        consoleInfo: log.consoleErrors.slice(0, 3),
        series,
      };
      result.cpu.push(row);
      console.log("cpu", JSON.stringify({ ...row, series: `${series.length} samples` }));
      await c.close();
    }
  }
} finally {
  await browser.close();
}

// ------------------------------------------------------------ memory (own browser per run)
/** Private bytes / working set of every child process of the launched Chrome (Windows). */
async function chromeProcs(marker) {
  // the CIM snapshot sometimes misses the freshly started tree → retry
  for (let i = 0; i < 4; i++) {
    const r = chromeProcsOnce(marker);
    if (r?.length) return r;
    await sleep(750);
  }
  console.warn("[perf-lab] Chrome process tree not found — process memory unavailable");
  return null;
}

function chromeProcsOnce(marker) {
  if (process.platform !== "win32") return null;
  const ps = `Get-CimInstance Win32_Process -Filter "Name='chrome.exe'" | Select-Object ProcessId,ParentProcessId,PrivatePageCount,WorkingSetSize,CommandLine | ConvertTo-Json -Compress`;
  let all;
  try {
    all = JSON.parse(
      execFileSync("powershell.exe", ["-NoProfile", "-Command", ps], {
        encoding: "utf8",
        maxBuffer: 64 << 20,
      }),
    );
  } catch (e) {
    console.warn("[perf-lab] process list failed:", String(e).split("\n")[0]);
    return null;
  }
  const root = all.find(
    (p) => p.CommandLine?.includes(marker) && !p.CommandLine.includes("--type="),
  );
  if (!root) return null;
  const kids = new Set([root.ProcessId]);
  let grew = true;
  while (grew) {
    grew = false;
    for (const p of all) {
      if (kids.has(p.ParentProcessId) && !kids.has(p.ProcessId)) {
        kids.add(p.ProcessId);
        grew = true;
      }
    }
  }
  return all
    .filter((p) => kids.has(p.ProcessId))
    .map((p) => ({
      pid: p.ProcessId,
      type: /--type=([\w-]+)/.exec(p.CommandLine ?? "")?.[1] ?? "browser",
      privateMiB: Math.round(Number(p.PrivatePageCount) / 1048576),
      wsMiB: Math.round(Number(p.WorkingSetSize) / 1048576),
    }));
}

if (ONLY.includes("mem")) {
  result.mem = [];
  for (const [variant, ctxOpts] of [
    ["desktop", DESKTOP],
    ["mobile", MOBILE],
  ]) {
    // unique switch on the browser process command line → find its process tree
    const marker = `--wm-lab-mem=${process.pid}-${variant}`;
    const br = await chromium.launch({
      channel: "chrome",
      headless: true,
      args: [marker, ...MEM_ARGS],
    });
    try {
      const ctx = await br.newContext(ctxOpts);
      const page = await ctx.newPage();
      const cdp = await ctx.newCDPSession(page);
      await cdp.send("Performance.enable");
      await page.goto("about:blank");
      await sleep(1000);
      const procBlank = await chromeProcs(marker);
      await page.goto(base + "/lab/?debug=0", { waitUntil: "load" });
      await waitFor(page, (s) => s.draws > 0, 20000);
      const b = await stageBounds(page);
      let maxL2 = 0;
      let maxL1 = 0;
      for (let pass = 0; pass < 3; pass++) {
        for (const dir of [1, -1]) {
          for (let y = dir > 0 ? 0 : b.max; dir > 0 ? y <= b.max : y >= 0; y += 150 * dir) {
            await page.evaluate((v) => window.scrollTo(0, v), y);
            await sleep(35);
          }
          await sleep(600);
          const s = await stats(page);
          maxL2 = Math.max(maxL2, s.l2MiB);
          maxL1 = Math.max(maxL1, s.l1MiB);
        }
      }
      await sleep(1500);
      await cdp.send("HeapProfiler.enable");
      await cdp.send("HeapProfiler.collectGarbage");
      await sleep(500);
      const metrics = Object.fromEntries(
        (await cdp.send("Performance.getMetrics")).metrics.map((m) => [m.name, m.value]),
      );
      const dom = await cdp.send("Memory.getDOMCounters").catch(() => null);
      const uasm = await page.evaluate(async () => {
        if (!crossOriginIsolated || !performance.measureUserAgentSpecificMemory)
          return { available: false, crossOriginIsolated };
        const r = await performance.measureUserAgentSpecificMemory();
        return { available: true, bytes: r.bytes };
      });
      const procEnd = await chromeProcs(marker);
      const end = await stats(page);
      // idle 15 s: lazily purged GPU caches should shrink, a leak would not
      await sleep(15000);
      const procIdle = await chromeProcs(marker);
      const sum = (list, type) =>
        list ? list.filter((p) => p.type === type).reduce((a, p) => a + p.privateMiB, 0) : null;
      const maxR = (list) =>
        list
          ? Math.max(0, ...list.filter((p) => p.type === "renderer").map((p) => p.privateMiB))
          : null;
      const row = {
        variant,
        chromeArgs: MEM_ARGS,
        engine: {
          tier: end.tier,
          l2Max: end.l2Max,
          l2MiBEnd: end.l2MiB,
          l2MiBMax: maxL2,
          l1MiBMax: maxL1,
          canvas: end.canvasPx,
        },
        jsHeapUsedMiB: Math.round((metrics.JSHeapUsedSize / 1048576) * 10) / 10,
        jsHeapTotalMiB: Math.round((metrics.JSHeapTotalSize / 1048576) * 10) / 10,
        domCounters: dom,
        measureUserAgentSpecificMemory: uasm,
        process: {
          rendererPrivateMiB: {
            blank: maxR(procBlank),
            afterScroll: maxR(procEnd),
            idle15s: maxR(procIdle),
          },
          gpuPrivateMiB: {
            blank: sum(procBlank, "gpu-process"),
            afterScroll: sum(procEnd, "gpu-process"),
            idle15s: sum(procIdle, "gpu-process"),
          },
          totalPrivateMiB: {
            blank: procBlank ? procBlank.reduce((a, p) => a + p.privateMiB, 0) : null,
            afterScroll: procEnd ? procEnd.reduce((a, p) => a + p.privateMiB, 0) : null,
          },
          detail: procEnd,
        },
      };
      result.mem.push(row);
      console.log(
        "mem",
        JSON.stringify({ ...row, process: { ...row.process, detail: undefined } }),
      );
    } finally {
      await br.close();
    }
  }
}

server.stop();
await writeFile(path.join(OUT, "perf-lab.json"), JSON.stringify(result, null, 1));
console.log(`report: ${path.relative(ROOT, OUT)}/perf-lab.json`);
