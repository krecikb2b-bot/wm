import { gsap } from "gsap";
import { BitmapCache } from "./cache";
import { detectVariant } from "./capability";
import { frameUrl } from "./manifest";
import {
  PERF_BAD_WINDOWS,
  PERF_BASELINE_MAX_MS,
  PERF_BASELINE_MIN_MS,
  PERF_BASELINE_MIN_SAMPLES,
  PERF_DECODE_P75_LIMIT_MS,
  PERF_FRAME_BAD_FACTOR,
  PERF_MAX_RECOVERIES,
  PERF_MIN_SAMPLES,
  PERF_RECOVER_DECODE_MARGIN,
  PERF_RECOVER_FRAME_MARGIN,
  PERF_RECOVER_WINDOWS,
  PERF_WINDOW_MS,
  RollingMeter,
} from "./perf";
import type { FromWorker, ToWorker } from "./protocol";
import { CanvasRenderer } from "./renderer";
import type { ActManifest, EngineStats, Tier, Variant } from "./types";

type EngineTier = Exclude<Tier, "C">;

export type EngineOptions = {
  canvas: HTMLCanvasElement;
  acts: ActManifest[];
  tier: EngineTier;
  variant?: Variant;
  /** Debug only: fraction 0..1 of frames whose URL is rewritten to a 404 (simulated network loss). */
  failRate?: number;
  onFirstDraw?: () => void;
  onActFailed?: (actId: string) => void;
};

/** Tunables (documented in docs/IMAGE_SEQUENCE_ENGINE.md). */
export const ENGINE_CONFIG = {
  l2Count: { A: 24, B: 14 },
  l2BudgetMiB: { desktop: 140, mobile: 60 },
  l1BudgetMiB: { A: { desktop: 64, mobile: 32 }, B: { desktop: 32, mobile: 20 } },
  dprCap: { desktop: 1.5, mobile: 2 },
  maxDecodeInflight: { A: 3, B: 2 },
  maxFetchInflight: { A: 6, B: 4 },
  progressivePasses: [8, 4, 2, 1],
  /** share of the L2 window placed ahead of the target in the scroll direction */
  aheadShare: 0.65,
  /** next act starts loading when the active act passes this progress */
  nextActAt: 0.5,
  retries: 2,
  /** act is treated as failed (→ poster) when this share of frames failed */
  actFailShare: 0.5,
  scrollingWindowMs: 150,
  /** no tier downgrade during the first N ms (cold-start decode burst) */
  perfWarmupMs: 3000,
};

type FrameRef = { act: number; frame: number };

export class SequenceEngine {
  private acts: ActManifest[];
  private offsets: number[] = [];
  private tier: EngineTier;
  private variant: Variant;
  private renderer: CanvasRenderer;
  private worker: Worker;
  private l2: BitmapCache;
  /** mirror of worker L1: url -> bytes */
  private l1 = new Map<string, number>();
  private inflightDecode = new Set<string>();
  private inflightFetch = new Set<string>();
  private failedUrls = new Set<string>();
  private failedPerAct: number[];
  private failedActs = new Set<number>();
  private urls: string[][] = [];
  private urlIndex = new Map<string, FrameRef>();
  private preloadPriority = new Map<number, "high" | "low">();
  private progress: number[];
  private active = 0;
  private dir = 1;
  private lastPos = 0;
  private lastTargetChange = 0;
  private needsRender = true;
  private forceRender = false;
  private drawn: { key: string; act: number; frame: number; bitmap: ImageBitmap } | null = null;
  private firstDrawDone = false;
  private destroyed = false;
  private lastTick = 0;
  private lastPerfCheck = 0;
  private startedAt = performance.now();
  private frameMeter = new RollingMeter(2000);
  private drawMeter = new RollingMeter(2000);
  private decodeMeter = new RollingMeter(2000);
  /** rAF intervals while not scrolling → refresh-rate baseline (FIX-3) */
  private idleMeter = new RollingMeter(5000);
  private rafBaselineMs = PERF_BASELINE_MIN_MS;
  private initialTier: EngineTier;
  private lastWindowEval = 0;
  private badStreak = 0;
  private goodStreak = 0;
  private ro: ResizeObserver;
  private tierListeners = new Set<(t: Tier) => void>();
  private stats = {
    draws: 0,
    staleDraws: 0,
    maxStale: 0,
    tierDowngrades: 0,
    tierUpgrades: 0,
    perfWindows: 0,
  };
  private failRate: number;
  private opts: EngineOptions;

  constructor(opts: EngineOptions) {
    this.opts = opts;
    this.acts = opts.acts;
    this.tier = opts.tier;
    this.initialTier = opts.tier;
    this.variant = opts.variant ?? detectVariant();
    this.failRate = opts.failRate ?? 0;
    this.progress = this.acts.map(() => 0);
    this.failedPerAct = this.acts.map(() => 0);
    let o = 0;
    for (const a of this.acts) {
      this.offsets.push(o);
      o += a.frameCount;
    }

    this.renderer = new CanvasRenderer(opts.canvas, ENGINE_CONFIG.dprCap[this.variant]);
    this.l2 = new BitmapCache(this.computeL2Max());
    this.buildUrls();
    this.syncRendererSource();

    this.worker = new Worker(new URL("./loader.worker.ts", import.meta.url), { type: "module" });
    this.worker.onmessage = (ev: MessageEvent<FromWorker>) => this.onWorker(ev.data);
    this.worker.onerror = (ev) => console.warn("[sequence] worker error", ev.message);
    this.send({ type: "init", l1BudgetBytes: this.l1Budget(), retries: ENGINE_CONFIG.retries });

    this.ro = new ResizeObserver(() => this.handleResize());
    this.ro.observe(opts.canvas);

    document.addEventListener("visibilitychange", this.onVisibility);
    gsap.ticker.add(this.tick);
  }

  // ---------------------------------------------------------------- public API

  /** Scrubbed progress (0..1) of an act. Only the active act drives the canvas. */
  setTarget(actId: string, progress: number): void {
    const i = this.indexOf(actId);
    if (i < 0) return;
    this.progress[i] = clamp01(progress);
    if (i === this.active) this.onTargetMoved();
  }

  /** Called from ScrollTrigger onToggle. */
  setActiveAct(actId: string): void {
    const i = this.indexOf(actId);
    if (i < 0 || i === this.active) return;
    this.dir = i > this.active ? 1 : -1;
    this.active = i;
    this.syncRendererSource();
    // release acts farther than ±1 from L2 (TECHNICAL_ARCHITECTURE §4.4)
    this.l2.dropWhere((e) => Math.abs(e.act - i) > 1, this.drawn?.key ?? null);
    this.onTargetMoved();
  }

  preloadAct(
    actId: string,
    { priority }: { priority: "high" | "low" } = { priority: "low" },
  ): void {
    const i = this.indexOf(actId);
    if (i >= 0) this.preloadPriority.set(i, priority);
  }

  releaseAct(actId: string): void {
    const i = this.indexOf(actId);
    if (i < 0) return;
    this.preloadPriority.delete(i);
    this.l2.dropWhere((e) => e.act === i, this.drawn?.key ?? null);
  }

  onTierChange(cb: (t: Tier) => void): () => void {
    this.tierListeners.add(cb);
    return () => this.tierListeners.delete(cb);
  }

  getTier(): Tier {
    return this.tier;
  }

  getStats(): EngineStats {
    const act = this.acts[this.active];
    const drawnBytes =
      this.drawn && !this.l2.has(this.drawn.key)
        ? this.drawn.bitmap.width * this.drawn.bitmap.height * 4
        : 0;
    let l1Bytes = 0;
    for (const b of this.l1.values()) l1Bytes += b;
    return {
      tier: this.tier,
      variant: this.variant,
      activeAct: act?.id ?? "-",
      targetFrame: this.targetFrame(),
      drawnFrame: this.drawn?.frame ?? -1,
      drawnAct: this.drawn ? (this.acts[this.drawn.act]?.id ?? "-") : "-",
      frameCount: act?.frameCount ?? 0,
      l1Count: this.l1.size,
      l1MiB: round2(l1Bytes / 1048576),
      l2Count: this.l2.size,
      l2Max: this.l2.max,
      l2MiB: round2((this.l2.totalBytes + drawnBytes) / 1048576),
      inflightDecode: this.inflightDecode.size,
      inflightFetch: this.inflightFetch.size,
      failedFrames: this.failedUrls.size,
      failedActs: [...this.failedActs].map((i) => this.acts[i]?.id ?? String(i)),
      draws: this.stats.draws,
      staleDraws: this.stats.staleDraws,
      maxStaleDistance: this.stats.maxStale,
      p75FrameMs: round2(this.frameMeter.percentile(0.75)),
      p75DrawMs: round2(this.drawMeter.percentile(0.75)),
      p75DecodeMs: round2(this.decodeMeter.percentile(0.75)),
      canvasPx: this.renderer.backingSize,
      tierDowngrades: this.stats.tierDowngrades,
      tierUpgrades: this.stats.tierUpgrades,
      rafBaselineMs: round2(this.rafBaselineMs),
      frameLimitMs: round2(this.frameLimitMs()),
      perfWindows: this.stats.perfWindows,
    };
  }

  destroy(): void {
    if (this.destroyed) return;
    this.destroyed = true;
    gsap.ticker.remove(this.tick);
    document.removeEventListener("visibilitychange", this.onVisibility);
    this.ro.disconnect();
    this.worker.terminate();
    const kept = this.l2.clear(null);
    if (this.drawn && this.drawn.bitmap !== kept?.bitmap) this.drawn.bitmap.close();
    this.drawn = null;
    this.l1.clear();
    this.inflightDecode.clear();
    this.inflightFetch.clear();
    this.tierListeners.clear();
  }

  // ---------------------------------------------------------------- internals

  private send(msg: ToWorker): void {
    this.worker.postMessage(msg);
  }

  private indexOf(actId: string): number {
    return this.acts.findIndex((a) => a.id === actId);
  }

  private targetFrame(act = this.active): number {
    const a = this.acts[act];
    if (!a) return 0;
    return Math.round((this.progress[act] ?? 0) * (a.frameCount - 1));
  }

  private globalPos(): number {
    return (this.offsets[this.active] ?? 0) + this.targetFrame();
  }

  private onTargetMoved(): void {
    const pos = this.globalPos();
    if (pos !== this.lastPos) {
      this.dir = pos > this.lastPos ? 1 : -1;
      this.lastPos = pos;
      this.lastTargetChange = performance.now();
    }
    this.needsRender = true;
  }

  private computeL2Max(): number {
    let maxPx = 0;
    for (const a of this.acts) {
      const v = a.variants[this.variant];
      maxPx = Math.max(maxPx, v.width * v.height);
    }
    const frameMiB = (maxPx * 4) / 1048576 || 1;
    const byBudget = Math.floor(ENGINE_CONFIG.l2BudgetMiB[this.variant] / frameMiB);
    return Math.max(4, Math.min(ENGINE_CONFIG.l2Count[this.tier], byBudget));
  }

  private l1Budget(): number {
    return ENGINE_CONFIG.l1BudgetMiB[this.tier][this.variant] * 1048576;
  }

  private buildUrls(): void {
    this.urls = [];
    this.urlIndex.clear();
    this.acts.forEach((a, ai) => {
      const list: string[] = [];
      for (let f = 0; f < a.frameCount; f++) {
        let url = frameUrl(a, this.variant, f);
        if (this.failRate > 0 && hash01(ai, f) < this.failRate) {
          url = url.replace(/\.webp$/, ".missing.webp");
        }
        list.push(url);
        this.urlIndex.set(url, { act: ai, frame: f });
      }
      this.urls.push(list);
    });
  }

  private syncRendererSource(): void {
    const v = this.acts[this.active]?.variants[this.variant];
    if (v && this.renderer.setSource(v.width, v.height)) this.forceRender = true;
  }

  private handleResize(): void {
    if (this.destroyed) return;
    const v = detectVariant();
    if (v !== this.variant) this.setVariant(v);
    if (this.renderer.resize()) this.forceRender = true;
    this.needsRender = true;
  }

  /** Orientation / aspect change: swap desktop <-> mobile frames, keep last frame on screen. */
  private setVariant(v: Variant): void {
    this.variant = v;
    this.renderer.setDprCap(ENGINE_CONFIG.dprCap[v]);
    const drawnKey = this.drawn?.key ?? null;
    this.l2.clear(drawnKey);
    this.l2.max = this.computeL2Max();
    this.l1.clear();
    this.inflightDecode.clear();
    this.inflightFetch.clear();
    this.send({ type: "clear" });
    this.send({ type: "init", l1BudgetBytes: this.l1Budget(), retries: ENGINE_CONFIG.retries });
    this.buildUrls();
    this.syncRendererSource();
    this.forceRender = true;
    this.needsRender = true;
  }

  private onWorker(msg: FromWorker): void {
    if (this.destroyed) {
      if (msg.type === "bitmap") msg.bitmap.close();
      return;
    }
    switch (msg.type) {
      case "fetched":
        if (this.urlIndex.has(msg.url)) this.l1.set(msg.url, msg.bytes);
        this.inflightFetch.delete(msg.url);
        break;
      case "evicted":
        this.l1.delete(msg.url);
        break;
      case "fetchFailed":
        this.inflightFetch.delete(msg.url);
        this.markFailed(msg.url, msg.status);
        break;
      case "decodeFailed":
        this.inflightDecode.delete(msg.key);
        this.markFailed(msg.url, msg.status);
        break;
      case "bitmap": {
        this.inflightDecode.delete(msg.key);
        const ref = this.urlIndex.get(msg.url);
        if (!ref) {
          msg.bitmap.close(); // stale (variant changed meanwhile)
          return;
        }
        this.decodeMeter.push(msg.decodeMs);
        this.l2.set(msg.url, {
          bitmap: msg.bitmap,
          act: ref.act,
          frame: ref.frame,
          pos: (this.offsets[ref.act] ?? 0) + ref.frame,
          bytes: msg.bitmap.width * msg.bitmap.height * 4,
        });
        this.l2.trim(this.globalPos(), this.drawn?.key ?? null);
        if (ref.act === this.active) this.needsRender = true;
        break;
      }
    }
  }

  private markFailed(url: string, status: string): void {
    if (this.failedUrls.has(url)) return;
    const ref = this.urlIndex.get(url);
    if (!ref) return;
    this.failedUrls.add(url);
    const n = (this.failedPerAct[ref.act] ?? 0) + 1;
    this.failedPerAct[ref.act] = n;
    const act = this.acts[ref.act];
    if (process.env.NODE_ENV !== "production") {
      console.debug(`[sequence] frame failed after retries: ${url} (${status})`);
    }
    if (
      act &&
      !this.failedActs.has(ref.act) &&
      n >= Math.max(3, act.frameCount * ENGINE_CONFIG.actFailShare)
    ) {
      this.failedActs.add(ref.act);
      this.opts.onActFailed?.(act.id);
    }
  }

  private tick = (): void => {
    if (this.destroyed) return;
    const now = performance.now();
    const scrolling = now - this.lastTargetChange < ENGINE_CONFIG.scrollingWindowMs;
    // hidden tab / throttled background page: rAF timing says nothing about the device (FIX-3)
    const visible = document.visibilityState === "visible";
    if (this.lastTick && visible) {
      const dt = now - this.lastTick;
      if (scrolling) this.frameMeter.push(dt, now);
      else this.idleMeter.push(dt, now);
    }
    this.lastTick = visible ? now : 0;

    this.pump();
    if (this.needsRender || this.forceRender) this.render();
    if (now - this.lastPerfCheck > 500) {
      this.lastPerfCheck = now;
      this.checkPerf(now);
    }
  };

  /** nearestLoaded(target): exact frame, else the closest decoded frame of the active act. */
  private nearestLoaded(act: number, target: number): number {
    const a = this.acts[act];
    if (!a) return -1;
    const list = this.urls[act]!;
    for (let d = 0; d < a.frameCount; d++) {
      // prefer the frame behind the scroll direction on ties (it was the previous image)
      const behind = target - d * this.dir;
      const ahead = target + d * this.dir;
      if (behind >= 0 && behind < a.frameCount && this.l2.has(list[behind]!)) return behind;
      if (d && ahead >= 0 && ahead < a.frameCount && this.l2.has(list[ahead]!)) return ahead;
    }
    return -1;
  }

  private render(): void {
    const act = this.active;
    const target = this.targetFrame();
    const best = this.nearestLoaded(act, target);
    this.needsRender = false;
    if (best < 0) return; // keep whatever is on screen (or the HTML poster)
    const key = this.urls[act]![best]!;
    if (!this.forceRender && this.drawn?.key === key) return;
    const entry = this.l2.get(key);
    if (!entry) return;
    const focal = this.acts[act]!.variants[this.variant].focal;
    this.renderer.draw(entry.bitmap, focal);
    this.forceRender = false;
    this.drawMeter.push(this.renderer.lastDrawMs);
    this.stats.draws++;
    const stale = Math.abs(best - target);
    if (stale) {
      this.stats.staleDraws++;
      this.stats.maxStale = Math.max(this.stats.maxStale, stale);
    }
    // previous drawn bitmap that is no longer owned by L2 (e.g. after variant switch) → close
    const prev = this.drawn;
    this.drawn = { key, act, frame: best, bitmap: entry.bitmap };
    if (prev && prev.key !== key && !this.l2.has(prev.key)) prev.bitmap.close();
    if (!this.firstDrawDone) {
      this.firstDrawDone = true;
      this.opts.onFirstDraw?.();
    }
  }

  /** Frames that should be decoded, in priority order (global position space, crosses acts). */
  private windowFrames(): FrameRef[] {
    const W = this.l2.max;
    const T = this.globalPos();
    const total = (this.offsets.at(-1) ?? 0) + (this.acts.at(-1)?.frameCount ?? 0);
    const aheadN = Math.ceil((W - 1) * ENGINE_CONFIG.aheadShare);
    const behindN = W - 1 - aheadN;
    const out: FrameRef[] = [];
    const push = (pos: number) => {
      if (pos < 0 || pos >= total) return;
      const ref = this.refAt(pos);
      if (ref && Math.abs(ref.act - this.active) <= 1) out.push(ref);
    };
    push(T);
    for (let d = 1; d <= Math.max(aheadN, behindN); d++) {
      if (d <= aheadN) push(T + d * this.dir);
      if (d <= behindN) push(T - d * this.dir);
    }
    return out;
  }

  private refAt(pos: number): FrameRef | null {
    for (let i = this.acts.length - 1; i >= 0; i--) {
      const o = this.offsets[i]!;
      if (pos >= o) return { act: i, frame: pos - o };
    }
    return null;
  }

  private pump(): void {
    const maxDecode = ENGINE_CONFIG.maxDecodeInflight[this.tier];
    const maxFetch = ENGINE_CONFIG.maxFetchInflight[this.tier];

    // 1) decode window around the target (fetches on demand if not in L1)
    if (this.inflightDecode.size < maxDecode) {
      for (const ref of this.windowFrames()) {
        if (this.inflightDecode.size >= maxDecode) break;
        if (this.failedActs.has(ref.act)) continue;
        const url = this.urls[ref.act]![ref.frame]!;
        if (this.l2.has(url) || this.inflightDecode.has(url) || this.failedUrls.has(url)) continue;
        this.inflightDecode.add(url);
        this.send({ type: "decode", key: url, url });
      }
    }

    // 2) progressive prefetch into L1 (poster is an HTML <img>; here: every 8th → 4th → 2nd → all)
    let slots = maxFetch - this.inflightFetch.size;
    if (slots <= 0) return;
    for (const act of this.prefetchActs()) {
      if (slots <= 0) break;
      for (const url of this.prefetchCandidates(act, slots)) {
        this.inflightFetch.add(url);
        this.send({ type: "prefetch", url });
        slots--;
      }
    }
  }

  private prefetchActs(): number[] {
    const a = this.active;
    const list = [a];
    const p = this.progress[a] ?? 0;
    if (
      a + 1 < this.acts.length &&
      (p >= ENGINE_CONFIG.nextActAt || this.preloadPriority.has(a + 1))
    )
      list.push(a + 1);
    if (a - 1 >= 0 && this.dir < 0 && p < 1 - ENGINE_CONFIG.nextActAt) list.push(a - 1);
    for (const [i, prio] of this.preloadPriority) {
      if (!list.includes(i) && prio === "high") list.push(i);
    }
    return list.filter((i) => !this.failedActs.has(i));
  }

  private prefetchCandidates(act: number, limit: number): string[] {
    const a = this.acts[act]!;
    const urls = this.urls[act]!;
    const center =
      act === this.active ? this.targetFrame() : act > this.active ? 0 : a.frameCount - 1;
    const out: string[] = [];
    for (const step of ENGINE_CONFIG.progressivePasses) {
      const cands: number[] = [];
      for (let f = 0; f < a.frameCount; f++) {
        if (f % step !== 0 && f !== a.frameCount - 1) continue;
        const u = urls[f]!;
        if (this.l1.has(u) || this.inflightFetch.has(u) || this.failedUrls.has(u)) continue;
        if (this.inflightDecode.has(u) || this.l2.has(u)) continue;
        cands.push(f);
      }
      const cost = (f: number) => {
        const d = f - center;
        return Math.abs(d) * (Math.sign(d) === this.dir || d === 0 ? 1 : 1.5);
      };
      cands.sort((x, y) => cost(x) - cost(y));
      for (const f of cands) {
        out.push(urls[f]!);
        if (out.length >= limit) return out;
      }
    }
    return out;
  }

  /** Hidden → visible: drop samples that straddle the hidden period and start a fresh window. */
  private onVisibility = (): void => {
    this.lastTick = 0;
    this.frameMeter.clear();
    this.idleMeter.clear();
    this.lastWindowEval = performance.now();
  };

  /** p75 frame interval above this = bad window (FIX-3: relative to the screen's own rAF rate). */
  private frameLimitMs(): number {
    return PERF_FRAME_BAD_FACTOR * this.rafBaselineMs;
  }

  /**
   * Adaptive tier (TECHNICAL_ARCHITECTURE §4.7, FIX-3). Judged on non-overlapping ~2 s windows of
   * actual scrolling; A → B after PERF_BAD_WINDOWS consecutive bad windows; a runtime downgrade is
   * reverted after PERF_RECOVER_WINDOWS consecutive clearly-good windows (max PERF_MAX_RECOVERIES).
   */
  private checkPerf(now: number): void {
    if (document.visibilityState !== "visible") return;
    if (this.idleMeter.count(now) >= PERF_BASELINE_MIN_SAMPLES) {
      const p25 = this.idleMeter.percentile(0.25, now);
      this.rafBaselineMs = Math.min(PERF_BASELINE_MAX_MS, Math.max(PERF_BASELINE_MIN_MS, p25));
    }
    const mayDowngrade = this.tier === "A";
    const mayRecover =
      this.tier === "B" &&
      this.initialTier === "A" &&
      this.stats.tierUpgrades < PERF_MAX_RECOVERIES;
    if (!mayDowngrade && !mayRecover) return;
    // ignore the cold-start burst (initial decodes run in parallel before the user scrolls)
    if (now - this.startedAt < ENGINE_CONFIG.perfWarmupMs) return;
    if (now - this.lastWindowEval < PERF_WINDOW_MS) return;
    // judge only while the user is actually scrolling (~2 s of samples)
    if (this.frameMeter.count(now) < PERF_MIN_SAMPLES) return;
    this.lastWindowEval = now;
    this.stats.perfWindows++;

    const limit = this.frameLimitMs();
    const fp75 = this.frameMeter.percentile(0.75, now);
    const decodeSamples = this.decodeMeter.count(now) >= 10;
    const dp75 = this.decodeMeter.percentile(0.75, now);
    const msg = `p75 frame ${fp75.toFixed(1)} ms (limit ${limit.toFixed(1)}), p75 decode ${dp75.toFixed(1)} ms`;

    if (mayDowngrade) {
      const bad = fp75 > limit || (decodeSamples && dp75 > PERF_DECODE_P75_LIMIT_MS);
      this.badStreak = bad ? this.badStreak + 1 : 0;
      if (this.badStreak < PERF_BAD_WINDOWS) return;
      this.stats.tierDowngrades++;
      this.applyTier("B", `tier A → B (${msg})`);
    } else {
      const good =
        fp75 <= limit * PERF_RECOVER_FRAME_MARGIN &&
        (!decodeSamples || dp75 <= PERF_DECODE_P75_LIMIT_MS * PERF_RECOVER_DECODE_MARGIN);
      this.goodStreak = good ? this.goodStreak + 1 : 0;
      if (this.goodStreak < PERF_RECOVER_WINDOWS) return;
      this.stats.tierUpgrades++;
      this.applyTier("A", `tier B → A (${msg})`);
    }
  }

  private applyTier(t: EngineTier, why: string): void {
    this.tier = t;
    this.badStreak = 0;
    this.goodStreak = 0;
    this.l2.max = this.computeL2Max();
    this.l2.trim(this.globalPos(), this.drawn?.key ?? null);
    this.send({ type: "init", l1BudgetBytes: this.l1Budget(), retries: ENGINE_CONFIG.retries });
    console.info(`[sequence] ${why}`);
    for (const cb of this.tierListeners) cb(this.tier);
  }
}

export function createSequenceEngine(opts: EngineOptions): SequenceEngine {
  return new SequenceEngine(opts);
}

function clamp01(v: number): number {
  return v < 0 ? 0 : v > 1 ? 1 : v;
}
function round2(v: number): number {
  return Math.round(v * 100) / 100;
}
/** Deterministic pseudo-random 0..1 per (act, frame) — for the ?fail= debug switch. */
function hash01(a: number, f: number): number {
  let h = (a * 374761393 + f * 668265263) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}
