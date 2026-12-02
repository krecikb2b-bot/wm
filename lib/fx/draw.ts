import { C, EDGE } from "./palette";
import { clamp, mix, noise1, rgba, rng, type RGB } from "./math";

export type Ctx = CanvasRenderingContext2D;

export function makeCanvas(w: number, h: number) {
  const c = document.createElement("canvas");
  c.width = Math.max(1, Math.round(w));
  c.height = Math.max(1, Math.round(h));
  const ctx = c.getContext("2d");
  if (!ctx) throw new Error("2d context unavailable");
  return { c, ctx };
}

/* ------------------------------------------------------------------ sprites (cached) */

const spriteCache = new Map<string, HTMLCanvasElement>();

/** Soft radial glow sprite (white core -> transparent). Drawn with drawImage, tinted by colour. */
export function glow(color: RGB, size = 64, hardness = 0.15): HTMLCanvasElement {
  const key = `g${color.join(",")}|${size}|${hardness}`;
  const hit = spriteCache.get(key);
  if (hit) return hit;
  const { c, ctx } = makeCanvas(size, size);
  const r = size / 2;
  const g = ctx.createRadialGradient(r, r, 0, r, r, r);
  g.addColorStop(0, rgba(color, 1));
  g.addColorStop(Math.min(hardness, 0.4), rgba(color, 0.85));
  g.addColorStop(0.45, rgba(color, 0.22));
  g.addColorStop(1, rgba(color, 0));
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  spriteCache.set(key, c);
  return c;
}

/** Out-of-focus bokeh disc: flat core, soft rim. */
export function disc(color: RGB, size = 64): HTMLCanvasElement {
  const key = `d${color.join(",")}|${size}`;
  const hit = spriteCache.get(key);
  if (hit) return hit;
  const { c, ctx } = makeCanvas(size, size);
  const r = size / 2;
  const g = ctx.createRadialGradient(r, r, 0, r, r, r);
  g.addColorStop(0, rgba(color, 0.75));
  g.addColorStop(0.78, rgba(color, 0.9));
  g.addColorStop(0.9, rgba(color, 0.5));
  g.addColorStop(1, rgba(color, 0));
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, size, size);
  spriteCache.set(key, c);
  return c;
}

/** Long soft light shaft (vertical), used rotated for god rays. */
export function raySprite(color: RGB): HTMLCanvasElement {
  const key = `ray${color.join(",")}`;
  const hit = spriteCache.get(key);
  if (hit) return hit;
  const W = 128;
  const H = 512;
  const { c, ctx } = makeCanvas(W, H);
  const lg = ctx.createLinearGradient(0, 0, 0, H);
  lg.addColorStop(0, rgba(color, 0.9));
  lg.addColorStop(0.5, rgba(color, 0.35));
  lg.addColorStop(1, rgba(color, 0));
  ctx.fillStyle = lg;
  // trapezoid widening downwards, drawn several times narrower for a soft falloff
  for (let i = 0; i < 6; i++) {
    const k = 1 - i / 6;
    ctx.globalAlpha = 0.22;
    ctx.beginPath();
    ctx.moveTo(W / 2 - 8 * k, 0);
    ctx.lineTo(W / 2 + 8 * k, 0);
    ctx.lineTo(W / 2 + 60 * k, H);
    ctx.lineTo(W / 2 - 60 * k, H);
    ctx.closePath();
    ctx.fill();
  }
  spriteCache.set(key, c);
  return c;
}

/* ------------------------------------------------------------------ frame helpers */

export function vGradient(ctx: Ctx, w: number, h: number, stops: [number, RGB][]) {
  const g = ctx.createLinearGradient(0, 0, 0, h);
  for (const [o, col] of stops) g.addColorStop(o, rgba(col, 1));
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, h);
}

/** Glow blob at (x,y) radius r, additive. */
export function bloom(ctx: Ctx, color: RGB, x: number, y: number, r: number, alpha: number) {
  if (alpha <= 0.002) return;
  ctx.globalAlpha = clamp(alpha);
  ctx.drawImage(glow(color, 128, 0.05), x - r, y - r, r * 2, r * 2);
  ctx.globalAlpha = 1;
}

/** Top/bottom fade into the shared seam colour + soft corner vignette. Always last in a frame. */
export function finish(ctx: Ctx, w: number, h: number, edge = 0.16, vig = 0.55) {
  const e = h * edge;
  let g = ctx.createLinearGradient(0, 0, 0, e);
  g.addColorStop(0, rgba(EDGE, 1));
  g.addColorStop(1, rgba(EDGE, 0));
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, w, e);
  g = ctx.createLinearGradient(0, h - e, 0, h);
  g.addColorStop(0, rgba(EDGE, 0));
  g.addColorStop(1, rgba(EDGE, 1));
  ctx.fillStyle = g;
  ctx.fillRect(0, h - e, w, e);
  const r = Math.max(w, h) * 0.75;
  const rg = ctx.createRadialGradient(w / 2, h / 2, r * 0.35, w / 2, h / 2, r);
  rg.addColorStop(0, rgba(EDGE, 0));
  rg.addColorStop(1, rgba(EDGE, vig));
  ctx.fillStyle = rg;
  ctx.fillRect(0, 0, w, h);
}

/* ------------------------------------------------------------------ pre-rendered layers */

export interface TrunkLayerOpts {
  w: number;
  h: number;
  dpr?: number;
  seed: number;
  count: number;
  /** trunk width range in css px */
  minW: number;
  maxW: number;
  color: RGB;
  /** warm rim light on the left edge (0..1) */
  rim: number;
  rimColor?: RGB;
  /** ground band height fraction (0 = none) */
  ground: number;
  /** extra width beyond viewport for parallax travel */
  overscan?: number;
  branches?: boolean;
}

export interface TrunkLayer {
  /** layer width in css px (viewport + overscan) */
  width: number;
  /** draw at offset (x, y) with scale (sx, sy) — vector, GPU friendly, no bitmap memory */
  draw(ctx: Ctx, x: number, y: number, sx?: number, sy?: number): void;
}

/**
 * Forest trunk silhouettes as cached Path2D geometry (built once per resize).
 * Vector instead of pre-rendered bitmaps: zero texture memory (7 acts x several layers at DPR 2
 * would be >200 MB), crisp at any DPR, and fills of a few dozen polygons are cheap on the GPU.
 */
export function trunkLayer(o: TrunkLayerOpts): TrunkLayer {
  const over = o.overscan ?? 0.3;
  const W = o.w * (1 + over);
  const r = rng(o.seed);
  const body = new Path2D();
  const twigsThin = new Path2D();
  const twigsThick = new Path2D();
  const rimHot = new Path2D();
  const rimSoft = new Path2D();
  const ferns = new Path2D();
  const rimC = o.rimColor ?? C.dawn;
  const top = -o.h * 0.1;
  const bot = o.h * (1 - o.ground * 0.5);
  for (let i = 0; i < o.count; i++) {
    const x = (i + 0.15 + r() * 0.7) * (W / o.count);
    const tw = o.minW + (o.maxW - o.minW) * r() * r();
    const lean = (r() - 0.5) * tw * 0.6;
    body.moveTo(x - tw * 0.42 + lean, top);
    body.lineTo(x + tw * 0.42 + lean, top);
    body.lineTo(x + tw * 0.55, bot);
    body.quadraticCurveTo(x + tw * 0.9, bot + 8, x + tw * 1.2, bot + 14);
    body.lineTo(x - tw * 1.2, bot + 14);
    body.quadraticCurveTo(x - tw * 0.9, bot + 8, x - tw * 0.55, bot);
    body.closePath();
    if (o.branches && r() > 0.35) {
      const nb = 1 + Math.floor(r() * 3);
      for (let b = 0; b < nb; b++) {
        const by = o.h * (0.1 + r() * 0.45);
        const dir = r() > 0.5 ? 1 : -1;
        const len = tw * (2 + r() * 4);
        const p = tw > 14 ? twigsThick : twigsThin;
        p.moveTo(x + lean * 0.5, by);
        p.quadraticCurveTo(x + dir * len * 0.5, by - len * 0.15, x + dir * len, by - len * (0.2 + r() * 0.4));
      }
    }
    if (o.rim > 0 && tw > 3) {
      // light from the left: hot thin edge + wider soft falloff (two strips approximate a gradient)
      const lx = (y: number) => x - tw * (0.42 + ((y - top) / (bot - top)) * 0.13) + lean * (1 - (y - top) / (bot - top));
      for (const [path, k] of [[rimHot, 0.12], [rimSoft, 0.32]] as const) {
        path.moveTo(lx(top), top);
        path.lineTo(lx(top) + tw * k, top);
        path.lineTo(lx(bot) + tw * k, bot);
        path.lineTo(lx(bot), bot);
        path.closePath();
      }
    }
  }
  let groundPath: Path2D | null = null;
  if (o.ground > 0) {
    const gy = o.h * (1 - o.ground);
    groundPath = new Path2D();
    groundPath.moveTo(0, o.h + 2);
    for (let x = 0; x <= W + 12; x += 12) {
      groundPath.lineTo(x, gy + noise1(x * 0.01, o.seed) * o.h * o.ground * 0.6 + noise1(x * 0.07, o.seed + 3) * 10);
    }
    groundPath.lineTo(W, o.h + 2);
    groundPath.closePath();
    for (let i = 0; i < W / 6; i++) {
      const x = r() * W;
      const y = gy + noise1(x * 0.01, o.seed) * o.h * o.ground * 0.6 + 6;
      const l = 6 + r() * 22;
      ferns.moveTo(x, y);
      ferns.quadraticCurveTo(x + (r() - 0.5) * l, y - l * 0.6, x + (r() - 0.5) * l * 1.4, y - l);
    }
  }
  const col = rgba(o.color, 1);
  const hot = rgba(rimC, 0.5 * o.rim);
  const soft = rgba(rimC, 0.12 * o.rim);
  const thinW = Math.max(1, o.minW * 0.15);
  const thickW = Math.max(1.5, o.maxW * 0.08);
  return {
    width: W,
    draw(ctx, x, y, sx = 1, sy = sx) {
      ctx.save();
      ctx.translate(x, y);
      ctx.scale(sx, sy);
      ctx.fillStyle = col;
      ctx.fill(body);
      if (groundPath) ctx.fill(groundPath);
      ctx.strokeStyle = col;
      ctx.lineCap = "round";
      ctx.lineWidth = thinW;
      ctx.stroke(twigsThin);
      ctx.lineWidth = thickW;
      ctx.stroke(twigsThick);
      if (groundPath) {
        ctx.lineWidth = 1.2;
        ctx.stroke(ferns);
      }
      if (o.rim > 0) {
        ctx.fillStyle = soft;
        ctx.fill(rimSoft);
        ctx.fillStyle = hot;
        ctx.fill(rimHot);
      }
      ctx.restore();
    },
  };
}
/** Horizontal fog band made of many soft blobs; tiled horizontally while drifting. */
export function fogBand(w: number, h: number, dpr: number, color: RGB, seed: number, density = 1) {
  const s = Math.min(dpr, 1); // fog is blurry: render at 1x, saves memory/fill-rate
  const { c, ctx } = makeCanvas(w * s, h * s);
  ctx.scale(s, s);
  const r = rng(seed);
  const spr = glow(color, 128, 0.0);
  const n = Math.round((w / 40) * density);
  for (let i = 0; i < n; i++) {
    const x = r() * w;
    const y = h * (0.3 + r() * 0.5);
    const rad = h * (0.25 + r() * 0.45);
    ctx.globalAlpha = 0.05 + r() * 0.12;
    // draw wrapped so the band tiles seamlessly
    for (const dx of [-w, 0, w]) ctx.drawImage(spr, x + dx - rad * 1.6, y - rad, rad * 3.2, rad * 2);
  }
  ctx.globalAlpha = 1;
  return c;
}

/** Draw a horizontally tiling layer with offset (css px). */
export function drawTiled(ctx: Ctx, img: HTMLCanvasElement, x: number, y: number, w: number, h: number, alpha = 1) {
  if (alpha <= 0.002) return;
  const ox = ((x % w) + w) % w;
  ctx.globalAlpha = alpha;
  ctx.drawImage(img, ox - w, y, w, h);
  ctx.drawImage(img, ox, y, w, h);
  ctx.globalAlpha = 1;
}

/* ------------------------------------------------------------------ particles */

export interface ParticleField {
  n: number;
  x: Float32Array;
  y: Float32Array;
  vx: Float32Array;
  vy: Float32Array;
  life: Float32Array;
  size: Float32Array;
  seed: Float32Array;
}

export function particles(n: number): ParticleField {
  return {
    n,
    x: new Float32Array(n),
    y: new Float32Array(n),
    vx: new Float32Array(n),
    vy: new Float32Array(n),
    life: new Float32Array(n).fill(-1),
    size: new Float32Array(n),
    seed: new Float32Array(n).map(() => Math.random()),
  };
}

/** Mix helper re-exported for scenes. */
export { mix };
