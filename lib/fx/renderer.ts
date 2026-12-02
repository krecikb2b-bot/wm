import { SCENES } from "./scenes";
import type { Scene, SceneEnv } from "./types";

export interface DeviceProfile {
  mobile: boolean;
  low: boolean;
  reduced: boolean;
  dprCap: number;
}

export function deviceProfile(): DeviceProfile {
  const mm = (q: string) => typeof matchMedia === "function" && matchMedia(q).matches;
  const mobile = mm("(max-width: 767px)") || mm("(pointer: coarse)");
  const nav = navigator as Navigator & { deviceMemory?: number; connection?: { saveData?: boolean } };
  const low = (nav.hardwareConcurrency ?? 8) <= 4 || (nav.deviceMemory ?? 8) <= 3 || !!nav.connection?.saveData;
  return { mobile, low, reduced: mm("(prefers-reduced-motion: reduce)"), dprCap: mobile ? 1.5 : 2 };
}

/**
 * Max backing-store pixels per canvas; beyond that DPR is lowered (soft, vignetted, grained
 * backgrounds hide it). Measured: 1440x900 @ DPR 2 (2.6 Mpx) was fill-rate bound on an integrated
 * GPU; ~2.4 Mpx keeps every act at 60 fps there.
 */
const PIXEL_BUDGET = 2_400_000;
/** Adaptive quality: if frames stay slower than this, the backing store is shrunk (once per step). */
const SLOW_DT = 1 / 45;

export interface ActRenderer {
  readonly reduced: boolean;
  resize(w: number, h: number): void;
  /** draw one frame for progress p (0..1) */
  frame(p: number, t: number, dt: number): void;
  /** static frame for reduced motion: warms particle systems up, then draws once */
  still(p: number): void;
  dispose(): void;
}

export function createActRenderer(canvas: HTMLCanvasElement, act: string): ActRenderer | null {
  const factory = SCENES[act];
  const ctx = canvas.getContext("2d", { alpha: false });
  if (!factory || !ctx) return null;
  const prof = deviceProfile();
  const scene: Scene = factory();
  let env: SceneEnv | null = null;
  let built = false;
  let quality = 1; // multiplier on DPR, lowered by the adaptive governor
  let lastW = 0;
  let lastH = 0;
  let slowEma = 1 / 60;
  let slowFrames = 0;
  // lazy: geometry/sprites are built on the first frame, so off-screen acts cost nothing until needed
  const ensure = () => {
    if (!env) return false;
    if (!built) {
      scene.resize(env);
      built = true;
    }
    return true;
  };

  return {
    reduced: prof.reduced,
    resize(w, h) {
      if (w < 2 || h < 2) return;
      lastW = w;
      lastH = h;
      let dpr = Math.min(window.devicePixelRatio || 1, prof.dprCap) * quality;
      if (w * h * dpr * dpr > PIXEL_BUDGET) dpr = Math.sqrt(PIXEL_BUDGET / (w * h));
      dpr = Math.max(quality < 1 ? 0.75 : 1, Math.min(dpr, prof.dprCap));
      const bw = Math.round(w * dpr);
      const bh = Math.round(h * dpr);
      if (env && canvas.width === bw && canvas.height === bh) return;
      canvas.width = bw;
      canvas.height = bh;
      env = { w, h, dpr, mobile: prof.mobile, low: prof.low };
      built = false;
    },
    frame(p, t, dt) {
      if (!ensure() || !env) return;
      // governor: sustained slow frames -> drop backing-store resolution by 20% (min 0.6)
      if (dt > 0) {
        slowEma = slowEma * 0.95 + dt * 0.05;
        slowFrames = slowEma > SLOW_DT ? slowFrames + 1 : 0;
        if (slowFrames > 90 && quality > 0.6) {
          quality = Math.max(0.6, quality * 0.8);
          slowFrames = 0;
          slowEma = 1 / 60;
          const w = lastW;
          const h = lastH;
          lastW = 0;
          env = null;
          this.resize(w, h);
          if (!ensure() || !env) return;
        }
      }
      ctx.setTransform(env.dpr, 0, 0, env.dpr, 0, 0);
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = "source-over";
      scene.draw(ctx, p, t, dt);
    },
    still(p) {
      if (!ensure() || !env) return;
      ctx.setTransform(env.dpr, 0, 0, env.dpr, 0, 0);
      for (let i = 0; i < 40; i++) scene.draw(ctx, p, i / 30, 1 / 30);
    },
    dispose() {
      canvas.width = 1;
      canvas.height = 1;
    },
  };
}
