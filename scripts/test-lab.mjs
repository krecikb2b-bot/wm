#!/usr/bin/env node
/**
 * E4.4 — automated part of the prototype gate (EXECUTION_MASTER_PROMPT §5) for /lab.
 * Runs against the built static export (`out/`) served on its own port.
 *
 *   npm run test:lab                       # Chrome (+ Firefox if installed), exits 1 on failure
 *   node scripts/test-lab.mjs --browsers chrome --port 4180 --out test-results/lab
 *
 * Requires: `npm run build` done before; installed Google Chrome (channel "chrome");
 * optional Firefox: `npx playwright-core install firefox`.
 */
import { writeFile } from "node:fs/promises";
import path from "node:path";
import { chromium, firefox } from "playwright-core";
import {
  ROOT,
  arg,
  canvasProbe,
  ensureOutDir,
  isBlank,
  newPage,
  pick,
  sleep,
  stageBounds,
  startServer,
  stats,
  waitFor,
  wheelScroll,
} from "./lab-lib.mjs";

const PORT = Number(arg("port", 4180));
const OUT = await ensureOutDir(path.resolve(ROOT, arg("out", "test-results/lab")));
const BROWSERS = String(arg("browsers", "chrome,firefox")).split(",");

const checks = [];
const report = {};
const STRICT = !!arg("strict", false);
/** `known` = id of a documented engine bug (docs/PERFORMANCE_PLAN.md) → reported, fails only with --strict. */
function check(browser, name, ok, detail, known) {
  checks.push({ browser, name, ok: !!ok, detail, known: ok ? undefined : known });
}

/** Any HTTP >= 400 or failed request = error, except frames deliberately dropped by ?fail. */
function unexpectedNetwork(log, allowFailSim = false) {
  const http = log.http.filter((l) => !(allowFailSim && /^404 .*\/seq\//.test(l)));
  const failed = log.requestFailed.filter((l) => !/ERR_ABORTED|NS_BINDING_ABORTED/.test(l));
  return [...http, ...failed];
}
function unexpectedConsole(log, allowFailSim = false) {
  return [
    ...log.pageErrors,
    ...log.consoleErrors.filter(
      (e) => !(allowFailSim && /Failed to load resource.*404|404 \(Not Found\)/.test(e)),
    ),
  ];
}

async function suite(name, browser) {
  const R = (report[name] = {});
  const isChrome = name === "chrome";

  // ------------------------------------------------ 1. slow scroll forward / back (desktop)
  {
    const { ctx, page, log } = await newPage(browser, base);
    const first = await waitFor(page, (s) => s.draws > 0);
    const b = await stageBounds(page);
    await page.mouse.move(700, 450);
    const fwd = [];
    const back = [];
    await wheelScroll(page, 0, b.max, 120, 40, async () => fwd.push(await stats(page)));
    await sleep(1200);
    const endFwd = await stats(page);
    await wheelScroll(page, b.max, 0, 120, 40, async () => back.push(await stats(page)));
    await sleep(1200);
    const endBack = await stats(page);
    const regress = (arr, sign) => {
      let n = 0;
      for (let i = 1; i < arr.length; i++) {
        const a = arr[i - 1];
        const c = arr[i];
        if (a.drawnAct === c.drawnAct && sign * (c.drawnFrame - a.drawnFrame) < 0) n++;
      }
      return n;
    };
    const actsFwd = [...new Set(fwd.map((s) => s.drawnAct))].filter((a) => a !== "-");
    R.scroll = {
      first: {
        tier: first?.tier,
        variant: first?.variant,
        canvas: first?.canvasPx,
        reasons: first?.tierReasons,
      },
      samples: fwd.length + back.length,
      fwdRegress: regress(fwd, 1),
      backRegress: regress(back, -1),
      actsFwd,
      endFwd: pick(endFwd),
      endBack: pick(endBack),
      maxL2MiB: Math.max(...fwd.concat(back).map((s) => s.l2MiB)),
    };
    check(name, "1. first frame drawn", first?.draws > 0, first?.canvasPx);
    check(
      name,
      "1. forward: frames never go back",
      R.scroll.fwdRegress === 0,
      `${R.scroll.fwdRegress} regressions`,
    );
    check(
      name,
      "1. backward: frames never go forward",
      R.scroll.backRegress === 0,
      `${R.scroll.backRegress} regressions`,
    );
    check(
      name,
      "1. both acts played without restart",
      actsFwd.join() === "test-a,test-b",
      actsFwd.join(),
    );
    check(
      name,
      "1. end of stage shows last frame",
      endFwd.drawnAct === "test-b" && endFwd.drawnFrame === endFwd.frameCount - 1,
      `${endFwd.drawnAct}#${endFwd.drawnFrame}`,
    );
    check(
      name,
      "1. back at top shows frame 0",
      endBack.drawnAct === "test-a" && endBack.drawnFrame === 0,
      `${endBack.drawnAct}#${endBack.drawnFrame}`,
    );

    // ---------------------------------------------- 2. flick / jump scroll on the same page
    const fast = [];
    let blank = 0;
    const sample = async () => {
      fast.push(await stats(page));
      if (isBlank(await canvasProbe(page))) blank++;
    };
    for (let k = 0; k < 6; k++) {
      await page.mouse.wheel(0, 4000);
      for (let j = 0; j < 4; j++) {
        await sleep(60);
        await sample();
      }
      await page.mouse.wheel(0, -2500);
      await sleep(60);
      await sample();
    }
    for (const frac of [1, 0, 0.5, 0.95, 0.1, 0.7]) {
      await page.evaluate((y) => window.scrollTo(0, y), Math.round(b.max * frac));
      await sleep(80);
      await sample();
    }
    const settled = await waitFor(
      page,
      (s) => s.drawnFrame === s.targetFrame && s.drawnAct === s.activeAct,
      4000,
    );
    R.flick = {
      samples: fast.length,
      blankCanvasSamples: blank,
      maxGap: Math.max(
        ...fast
          .filter((s) => s.drawnAct === s.activeAct)
          .map((s) => Math.abs(s.targetFrame - s.drawnFrame)),
      ),
      maxStaleDistance: settled.maxStaleDistance,
      settled: pick(settled),
      maxL2MiB: Math.max(...fast.map((s) => s.l2MiB)),
    };
    check(
      name,
      "2. flick: canvas never blank",
      blank === 0,
      `${blank}/${fast.length} blank samples`,
    );
    check(
      name,
      "2. flick: settles on exact target",
      settled.drawnFrame === settled.targetFrame,
      `${settled.drawnFrame} vs ${settled.targetFrame}`,
    );

    // ---------------------------------------------- 3. resize 1440×900 → 430×932 → 1280×720
    const where = () =>
      page.evaluate(() => {
        const secs = [...document.querySelectorAll("[data-act]")];
        for (const s of secs) {
          const r = s.getBoundingClientRect();
          // same range as the act's ScrollTrigger ("top top" → "bottom top"; last act "bottom bottom")
          const len = s === secs.at(-1) ? r.height - innerHeight : r.height;
          if (r.top <= 0 && -r.top < len)
            return { act: s.dataset.act, p: +(-r.top / len).toFixed(4) };
        }
        return { act: "-", p: 0 };
      });
    const canvasFill = () =>
      page.evaluate(() => {
        const r = document.querySelector("canvas").getBoundingClientRect();
        return { w: Math.round(r.width), h: Math.round(r.height), vw: innerWidth, vh: innerHeight };
      });
    await page.evaluate(
      (y) => window.scrollTo(0, y),
      Math.round(b.top + (b.bottom - b.top - b.vh) * 0.3),
    );
    await sleep(1200);
    const steps = [];
    for (const [w, h] of [
      [1440, 900],
      [430, 932],
      [1280, 720],
    ]) {
      const pos0 = await where();
      const ref0 = (await stats(page)).stRefreshes;
      const t0 = Date.now();
      await page.setViewportSize({ width: w, height: h });
      // FIX-7: the first sample after ScrollTrigger's refresh (debounced ~0.2 s after resize) must
      // already have the engine target on the frame of the restored scroll position — no scrub lag.
      let afterRefresh = null;
      while (Date.now() - t0 < 3000) {
        const [s0, p0] = await Promise.all([stats(page), where()]);
        if (s0.stRefreshes > ref0) {
          afterRefresh = {
            ms: Date.now() - t0,
            act: s0.activeAct,
            target: s0.targetFrame,
            scroll: p0,
            expected: Math.round(p0.p * (s0.frameCount - 1)),
          };
          break;
        }
        await sleep(15);
      }
      await sleep(300);
      const sett = await waitFor(page, (s) => s.drawnFrame === s.targetFrame, 4000);
      const pos1 = await where();
      const probe = await canvasProbe(page);
      const fill = await canvasFill();
      await page.screenshot({ path: path.join(OUT, `${name}-resize-${w}x${h}.png`) });
      steps.push({
        size: `${w}×${h}`,
        before: pos0,
        after: pos1,
        variant: sett.variant,
        canvasPx: sett.canvasPx,
        drawn: sett.drawnFrame,
        target: sett.targetFrame,
        targetAct: sett.activeAct,
        expectedFrame: Math.round(pos1.p * (sett.frameCount - 1)),
        afterRefresh,
        blank: isBlank(probe),
        fill,
      });
    }
    R.resize = steps;
    for (const s of steps.slice(1)) {
      const drift = s.before.act === s.after.act ? Math.abs(s.before.p - s.after.p) : 1;
      check(
        name,
        `3. resize ${s.size}: canvas fills viewport`,
        s.fill.w === s.fill.vw && s.fill.h === s.fill.vh,
        JSON.stringify(s.fill),
      );
      check(
        name,
        `3. resize ${s.size}: frame redrawn, not blank`,
        !s.blank && s.drawn === s.target,
        `${s.drawn}/${s.target}`,
      );
      check(
        name,
        `3. resize ${s.size}: variant ${s.size === "430×932" ? "mobile" : "desktop"}`,
        s.variant === (s.size === "430×932" ? "mobile" : "desktop"),
        s.variant,
      );
      check(
        name,
        `3. resize ${s.size}: engine frame matches scroll position (±1)`,
        s.targetAct === s.after.act && Math.abs(s.target - s.expectedFrame) <= 1,
        `engine ${s.targetAct}#${s.target}, scroll ⇒ ${s.after.act}#${s.expectedFrame}`,
      );
      const ar = s.afterRefresh;
      check(
        name,
        `3. resize ${s.size}: engine on scroll position right after refresh (FIX-7, ±1)`,
        ar && ar.act === ar.scroll.act && Math.abs(ar.target - ar.expected) <= 1,
        ar
          ? `+${ar.ms} ms: engine ${ar.act}#${ar.target}, scroll ⇒ ${ar.scroll.act}#${ar.expected}`
          : "no ScrollTrigger refresh within 3 s",
      );
      check(
        name,
        `3. resize ${s.size}: story position kept (≤3% of act)`,
        drift <= 0.03,
        `${s.before.act}@${s.before.p} → ${s.after.act}@${s.after.p}`,
      );
    }
    R.scroll.log = log;
    check(
      name,
      "8. no console errors (scroll/flick/resize)",
      unexpectedConsole(log).length === 0,
      unexpectedConsole(log).slice(0, 3).join(" | "),
    );
    check(
      name,
      "8. no 4xx/5xx/failed requests",
      unexpectedNetwork(log).length === 0,
      unexpectedNetwork(log).slice(0, 3).join(" | "),
    );
    await ctx.close();
  }

  // ------------------------------------------------ mobile emulation (Chrome only: isMobile)
  if (isChrome) {
    const { ctx, page, log } = await newPage(browser, base, {
      ctx: {
        viewport: { width: 390, height: 844 },
        deviceScaleFactor: 3,
        isMobile: true,
        hasTouch: true,
      },
    });
    const first = await waitFor(page, (s) => s.draws > 0);
    const b = await stageBounds(page);
    const samples = [];
    for (let y = 0; y <= b.max; y += 150) {
      await page.evaluate((v) => window.scrollTo(0, v), y);
      await sleep(30);
      samples.push(await stats(page));
    }
    const end = await waitFor(page, (s) => s.drawnFrame === s.targetFrame, 4000);
    R.mobile = {
      first: {
        tier: first.tier,
        variant: first.variant,
        canvas: first.canvasPx,
        l2Max: first.l2Max,
      },
      end: pick(end),
      maxL2MiB: Math.max(...samples.map((s) => s.l2MiB)),
      maxL1MiB: Math.max(...samples.map((s) => s.l1MiB)),
    };
    check(
      name,
      "3. mobile emulation uses mobile variant",
      first.variant === "mobile",
      first.variant,
    );
    check(
      name,
      "5. mobile engine L2 counter ≤ 60 MiB",
      R.mobile.maxL2MiB <= 60,
      `${R.mobile.maxL2MiB} MiB`,
    );
    check(
      name,
      "8. mobile: no console/network errors",
      !unexpectedConsole(log).length && !unexpectedNetwork(log).length,
      [...unexpectedConsole(log), ...unexpectedNetwork(log)].slice(0, 3).join(" | "),
    );
    await ctx.close();
  }
  if (R.scroll)
    check(
      name,
      "5. desktop engine L2 counter ≤ 140 MiB",
      Math.max(R.scroll.maxL2MiB, R.flick.maxL2MiB) <= 140,
      `${Math.max(R.scroll.maxL2MiB, R.flick.maxL2MiB)} MiB`,
    );

  // ------------------------------------------------ 6. tier C (forced + system reduced motion)
  for (const [label, ctxOpts, url] of [
    ["tierC-query", {}, "/lab/?tier=C"],
    ["tierC-reduced-motion", { reducedMotion: "reduce" }, "/lab/"],
  ]) {
    const { ctx, page, log } = await newPage(browser, base, { ctx: ctxOpts, url });
    await page.waitForFunction(() => !!window.__seqStats, null, { timeout: 5000 });
    const s = await stats(page);
    const b = await stageBounds(page);
    const posters = () =>
      page.evaluate(() =>
        [...document.querySelectorAll("img")].map((i) => ({
          src: i.currentSrc.split("/seq/")[1],
          opacity: getComputedStyle(i).opacity,
          loaded: i.complete && i.naturalWidth > 0,
        })),
      );
    await page.evaluate((y) => window.scrollTo(0, y), Math.round(b.top + 50));
    await sleep(1000);
    const actA = await posters();
    await page.evaluate((y) => window.scrollTo(0, y), Math.round(b.bottom - b.vh * 1.5));
    await sleep(1200);
    const actB = await posters();
    await page.screenshot({ path: path.join(OUT, `${name}-${label}.png`) });
    const hasCanvas = await page.evaluate(() => !!document.querySelector("canvas"));
    R[label] = { tier: s?.tier, reasons: s?.tierReasons, hasCanvas, actA, actB };
    const visB = actB.filter((p) => p.opacity === "1");
    check(
      name,
      `6. ${label}: tier C, no canvas`,
      s?.tier === "C" && !hasCanvas,
      `${s?.tier} ${s?.tierReasons}`,
    );
    check(
      name,
      `6. ${label}: act 2 poster visible & loaded`,
      visB.some((p) => p.src?.startsWith("test-b") && p.loaded),
      JSON.stringify(visB),
    );
    check(
      name,
      `8. ${label}: no console/network errors`,
      !unexpectedConsole(log).length && !unexpectedNetwork(log).length,
      [...unexpectedConsole(log), ...unexpectedNetwork(log)].slice(0, 3).join(" | "),
    );
    await ctx.close();
  }

  // ------------------------------------------------ 9. adaptive tier vs. rAF rate (FIX-3)
  // Injected requestAnimationFrame wrapper: `__raf.hz` throttles callbacks to ~30 Hz (iOS Low
  // Power Mode), `__raf.jankMs` busy-blocks the main thread once per frame while scrolling (real jank),
  // `__raf.hidden` makes document.visibilityState report "hidden" (background tab).
  const rafWrapper = () => {
    const native = window.requestAnimationFrame.bind(window);
    const nativeCancel = window.cancelAnimationFrame.bind(window);
    const ctl = (window.__raf = { hz: 0, jankMs: 0, hidden: false });
    let queue = new Map();
    let nextId = 1;
    let pending = false;
    let last = -1e9;
    let lastJank = -1;
    let lastScroll = -1e9;
    addEventListener("scroll", () => (lastScroll = performance.now()), { passive: true });
    const pump = (t) => {
      if (ctl.hz && t - last < 1000 / ctl.hz - 4) return native(pump);
      last = t;
      pending = false;
      // jank only while scrolling (like decode/draw work), so the idle rAF baseline stays honest
      if (ctl.jankMs && t !== lastJank && performance.now() - lastScroll < 200) {
        lastJank = t;
        const end = performance.now() + ctl.jankMs;
        while (performance.now() < end);
      }
      const q = queue;
      queue = new Map();
      for (const cb of q.values()) cb(t);
    };
    window.requestAnimationFrame = (cb) => {
      const id = nextId++;
      queue.set(id, cb);
      if (!pending) {
        pending = true;
        native(pump);
      }
      return id;
    };
    window.cancelAnimationFrame = (id) => {
      if (!queue.delete(id)) nativeCancel(id);
    };
    const vis = Object.getOwnPropertyDescriptor(Document.prototype, "visibilityState");
    Object.defineProperty(Document.prototype, "visibilityState", {
      configurable: true,
      get() {
        return ctl.hidden ? "hidden" : vis.get.call(this);
      },
    });
  };
  {
    const { ctx, page, log } = await newPage(browser, base, {
      beforeGoto: (_p, c) => c.addInitScript(rafWrapper),
    });
    await waitFor(page, (s) => s.draws > 0);
    const b = await stageBounds(page);
    await page.mouse.move(700, 450);
    const sweep = async (passes, onSample) => {
      for (let k = 0; k < passes; k++) {
        const y = await page.evaluate(() => scrollY);
        const to = k % 2 ? 0 : b.max;
        await wheelScroll(page, y, to, 100, 40, onSample);
      }
    };
    const phase = async (label, set, passes) => {
      await page.evaluate((v) => {
        Object.assign(window.__raf, v);
        document.dispatchEvent(new Event("visibilitychange"));
      }, set);
      await sleep(1500); // idle → baseline under the new rAF rate
      const s0 = await stats(page);
      let maxP75 = 0;
      await sweep(passes, async () => {
        const s = await stats(page);
        maxP75 = Math.max(maxP75, s.p75FrameMs);
      });
      const s1 = await stats(page);
      return {
        label,
        tier: s1.tier,
        downgrades: s1.tierDowngrades - s0.tierDowngrades,
        upgrades: s1.tierUpgrades - s0.tierUpgrades,
        windows: s1.perfWindows - s0.perfWindows,
        rafBaselineMs: s1.rafBaselineMs,
        frameLimitMs: s1.frameLimitMs,
        maxP75FrameMs: maxP75,
      };
    };
    await sleep(3500 - 1500); // engine warm-up (perfWarmupMs) minus the first phase's idle wait
    const hz30 = await phase("30 Hz", { hz: 30 }, 2);
    const hidden = await phase("jank 60 ms, hidden", { hz: 0, jankMs: 60, hidden: true }, 1);
    const jank = await phase("jank 60 ms, visible", { hidden: false }, 2);
    const recover = await phase("recovered (60 Hz)", { jankMs: 0 }, 6);
    R.rafTier = { hz30, hidden, jank, recover };
    check(
      name,
      "9. rAF 30 Hz (Low Power Mode): no tier downgrade",
      hz30.tier === "A" && hz30.downgrades === 0 && hz30.windows >= 2 && hz30.maxP75FrameMs >= 30,
      JSON.stringify(hz30),
    );
    check(
      name,
      "9. hidden page: not measured, no downgrade",
      hidden.downgrades === 0 && hidden.windows === 0,
      JSON.stringify(hidden),
    );
    check(
      name,
      "9. real jank (control): downgrade A → B",
      jank.tier === "B" && jank.downgrades === 1,
      JSON.stringify(jank),
    );
    check(
      name,
      "9. jank gone: recovers B → A after ≥5 good windows",
      recover.tier === "A" && recover.upgrades === 1 && recover.windows >= 5,
      JSON.stringify(recover),
    );
    check(
      name,
      "9. rAF tests: no console/network errors",
      !unexpectedConsole(log).length && !unexpectedNetwork(log).length,
      [...unexpectedConsole(log), ...unexpectedNetwork(log)].slice(0, 3).join(" | "),
    );
    await ctx.close();
  }

  // ------------------------------------------------ 8. simulated 20% frame loss
  {
    const { ctx, page, log } = await newPage(browser, base, { url: "/lab/?fail=0.2" });
    await waitFor(page, (s) => s.draws > 0);
    const b = await stageBounds(page);
    await page.mouse.move(700, 450);
    let blank = 0;
    let n = 0;
    await wheelScroll(page, 0, b.max, 200, 40, async () => {
      n++;
      if (isBlank(await canvasProbe(page))) blank++;
    });
    await sleep(2500);
    const end = await stats(page);
    await page.evaluate(
      (y) => window.scrollTo(0, y),
      Math.round(b.top + (b.bottom - b.top - b.vh) * 0.45),
    );
    await sleep(1500);
    const mid = await stats(page);
    const http404 = log.http.filter((l) => /^404 .*\/seq\//.test(l)).length;
    R.failSim = {
      end: pick(end),
      mid: pick(mid),
      http404,
      blank,
      samples: n,
      pageErrors: log.pageErrors,
      unexpectedConsole: unexpectedConsole(log, true),
      unexpectedNetwork: unexpectedNetwork(log, true),
    };
    check(
      name,
      "8. fail=0.2: frames really dropped (404)",
      http404 > 0 && end.failedFrames > 0,
      `${http404} × 404, failedFrames=${end.failedFrames}`,
    );
    check(
      name,
      "8. fail=0.2: animation continues, no act marked failed",
      end.failedActs.length === 0 && end.draws > 50,
      `draws=${end.draws} failedActs=${end.failedActs}`,
    );
    check(name, "8. fail=0.2: canvas never blank", blank === 0, `${blank}/${n}`);
    check(
      name,
      "8. fail=0.2: drawn frame near target (≤2)",
      Math.abs(mid.drawnFrame - mid.targetFrame) <= 2,
      `${mid.drawnFrame} vs ${mid.targetFrame}`,
    );
    check(
      name,
      "8. fail=0.2: no errors except intentional 404s",
      !R.failSim.unexpectedConsole.length && !R.failSim.unexpectedNetwork.length,
      [...R.failSim.unexpectedConsole, ...R.failSim.unexpectedNetwork].slice(0, 3).join(" | "),
    );
    await ctx.close();
  }
}

const server = await startServer(PORT);
const base = server.base;
try {
  for (const name of BROWSERS) {
    let browser;
    try {
      browser =
        name === "firefox"
          ? await firefox.launch({ headless: true })
          : await chromium.launch({ channel: "chrome", headless: true });
    } catch (e) {
      if (name === "firefox") {
        console.warn(
          `[test-lab] Firefox skipped (not installed? \`npx playwright-core install firefox\`): ${String(e).split("\n")[0]}`,
        );
        report.firefox = { skipped: true };
        continue;
      }
      throw e;
    }
    report[name] = { version: browser.version() };
    try {
      await suite(name, browser);
      report[name].version = browser.version();
    } finally {
      await browser.close();
    }
  }
} finally {
  server.stop();
}

await writeFile(
  path.join(OUT, "test-lab.json"),
  JSON.stringify({ when: new Date().toISOString(), checks, report }, null, 1),
);
let failed = 0;
let known = 0;
for (const c of checks) {
  const isKnown = !c.ok && c.known && !STRICT;
  if (!c.ok) {
    if (isKnown) known++;
    else failed++;
  }
  const label = c.ok ? "PASS" : isKnown ? `KNOWN(${c.known})` : "FAIL";
  console.log(`${label}  [${c.browser}] ${c.name}${c.detail ? `  — ${c.detail}` : ""}`);
}
console.log(
  `\n${checks.length - failed - known}/${checks.length} passed, ${known} known issue(s), ${failed} failed` +
    ` · report: ${path.relative(ROOT, OUT)}/test-lab.json`,
);
process.exit(failed ? 1 : 0);
