import { bloom, finish, glow, makeCanvas, particles, type ParticleField, vGradient } from "../draw";
import { clamp, lerp, mix, noise1, rgba, rng, smooth, type RGB } from "../math";
import { C } from "../palette";
import { budget, type Scene, type SceneEnv } from "../types";

/** Distant treeline silhouette, once per resize. */
function treeline(w: number, h: number, dpr: number) {
  const W = w * 1.2;
  const { c, ctx } = makeCanvas(W * dpr, h * dpr);
  ctx.scale(dpr, dpr);
  const r = rng(303);
  ctx.fillStyle = rgba(mix(C.soil, C.forest950, 0.5), 1);
  // organic ridge: low-frequency mass (groves with gaps) + high-frequency crown texture
  ctx.beginPath();
  ctx.moveTo(0, h);
  const gs = 6 / Math.max(300, W); // groves: ~6 per width, independent of viewport
  for (let x = 0; x <= W; x += 2) {
    const mass = clamp((noise1(x * gs, 1) * 0.7 + noise1(x * gs * 3, 4) * 0.3 - 0.3) * 1.6); // groves / clearings
    const crowns = noise1(x / 14, 2) * 0.22 + noise1(x / 5, 3) * 0.08; // rounded crowns, fixed px size
    ctx.lineTo(x, h - h * clamp(0.05 + mass * (0.35 + crowns)));
  }
  ctx.lineTo(W, h);
  ctx.closePath();
  ctx.fill();
  // a few lone trees in the clearings, grounded on the base line
  for (let i = 0; i < 5; i++) {
    const x = r() * W;
    const th = h * (0.25 + r() * 0.25);
    const cr = th * 0.28;
    ctx.fillRect(x - 0.7, h - th * 0.6, 1.4, th * 0.6);
    ctx.beginPath();
    ctx.ellipse(x, h - th + cr, cr * 0.8, cr, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  return { c, W };
}

/** Speckle / streak texture laid over the strata. */
function texture(w: number, h: number, dpr: number) {
  const s = Math.min(dpr, 1.5);
  const { c, ctx } = makeCanvas(w * s, h * s);
  ctx.scale(s, s);
  const r = rng(77);
  const n = Math.round((w * h) / 260);
  for (let i = 0; i < n; i++) {
    const light = r() > 0.6;
    ctx.fillStyle = light ? rgba(C.dust, 0.06 + r() * 0.1) : rgba(C.forest950, 0.15 + r() * 0.25);
    const z = r() < 0.06 ? 2 + r() * 4 : 0.6 + r() * 1.2;
    ctx.beginPath();
    ctx.ellipse(r() * w, r() * h, z, z * (0.6 + r() * 0.4), r() * 3, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.strokeStyle = rgba(C.forest950, 0.12);
  for (let i = 0; i < h / 6; i++) {
    const y = r() * h;
    ctx.lineWidth = 0.5 + r();
    ctx.beginPath();
    ctx.moveTo(0, y);
    for (let x = 0; x <= w; x += 30) ctx.lineTo(x, y + (noise1(x * 0.02, i) - 0.5) * 6);
    ctx.stroke();
  }
  return c;
}

const STRATA: { color: RGB; depth: number; amp: number; lift: number }[] = [
  { color: mix(C.soil, C.forest950, 0.35), depth: 0, amp: 1, lift: 0.0 },
  { color: C.soil, depth: 0.08, amp: 0.8, lift: 0.04 },
  { color: C.clay, depth: 0.2, amp: 0.6, lift: 0.08 },
  { color: mix(C.clay, C.sand, 0.6), depth: 0.33, amp: 0.45, lift: 0.12 },
  { color: mix(C.sand, C.stone300, 0.25), depth: 0.44, amp: 0.3, lift: 0.16 },
];

/**
 * 03 — earthworks. Contre-jour: low sun behind the horizon, dust lit from behind drifting
 * towards the camera, a cut through the ground showing strata that settle and level out with scroll.
 */
export function earthScene(): Scene {
  let env: SceneEnv = { w: 1, h: 1, dpr: 1, mobile: false, low: false };
  let trees: ReturnType<typeof treeline> | null = null;
  let tex: HTMLCanvasElement | null = null;
  let dust: ParticleField = particles(1);
  const step = 10;

  return {
    resize(e) {
      env = e;
      const { w, h, dpr } = e;
      trees = treeline(w, h * 0.2, dpr);
      tex = texture(w, h * 0.65, dpr);
      dust = particles(budget(e, 160));
      for (let i = 0; i < dust.n; i++) {
        dust.x[i] = Math.random() * w;
        dust.y[i] = Math.random() * h;
        dust.size[i] = Math.random() < 0.15 ? 6 + Math.random() * 14 : 0.7 + Math.random() * 2;
        dust.vx[i] = -(8 + Math.random() * 18);
        dust.vy[i] = -(2 + Math.random() * 8);
      }
    },

    draw(ctx, p, t, dt) {
      const { w, h, mobile } = env;
      const horizon = h * lerp(0.5, 0.42, smooth(0, 1, p));
      const level = smooth(0.1, 0.9, p); // ground gets graded flat
      const sunX = w * (mobile ? 0.6 : 0.64);
      const sunY = horizon - h * lerp(0.01, 0.06, p);
      vGradient(ctx, w, h, [
        [0, mix(C.forest950, C.soil, 0.35)],
        [clamp(horizon / h - 0.02), mix(C.clay, C.dust, 0.45)],
        [1, C.forest950],
      ]);
      ctx.globalCompositeOperation = "lighter";
      bloom(ctx, C.dust, sunX, sunY, Math.max(w, h) * 0.6, 0.45);
      bloom(ctx, C.bone100, sunX, sunY, Math.max(w, h) * 0.09, 0.8);
      ctx.globalCompositeOperation = "source-over";

      if (trees) ctx.drawImage(trees.c, -(trees.W - w) / 2 - (p - 0.5) * w * 0.05, horizon - h * 0.2 + 2, trees.W, h * 0.2);

      // strata, drawn top to bottom, each a wavy polygon filled to the bottom
      for (let s = 0; s < STRATA.length; s++) {
        const L = STRATA[s]!;
        const base = horizon + h * (L.depth * 0.9) - h * L.lift * p * 0.6;
        const amp = h * 0.035 * L.amp * (1 - level * 0.85);
        ctx.fillStyle = rgba(L.color, 1);
        ctx.beginPath();
        ctx.moveTo(0, h);
        for (let x = 0; x <= w + step; x += step) {
          const y = base + (noise1(x * 0.004 + s * 3.1, s) - 0.5) * amp * 2 + (noise1(x * 0.03, s + 9) - 0.5) * amp * 0.25;
          ctx.lineTo(x, y);
        }
        ctx.lineTo(w, h);
        ctx.closePath();
        ctx.fill();
        // backlit rim on the very top surface
        if (s === 0) {
          ctx.strokeStyle = rgba(C.dust, 0.35);
          ctx.lineWidth = 1.2;
          ctx.stroke();
        }
      }
      if (tex) {
        ctx.globalAlpha = 0.9;
        ctx.drawImage(tex, 0, horizon, w, h * 0.65);
        ctx.globalAlpha = 1;
      }
      // shadow side of the cut, darker towards camera
      const sg = ctx.createLinearGradient(0, horizon, 0, h);
      sg.addColorStop(0, rgba(C.forest950, 0.1));
      sg.addColorStop(1, rgba(C.forest950, 0.6));
      ctx.fillStyle = sg;
      ctx.fillRect(0, horizon, w, h - horizon);

      // contre-jour dust: bright when between camera and sun
      const spr = glow(C.dust, 64, 0.1);
      ctx.globalCompositeOperation = "lighter";
      const R = Math.max(w, h);
      for (let i = 0; i < dust.n; i++) {
        const sd = dust.seed[i]!;
        let x = dust.x[i]! + (dust.vx[i]! + Math.sin(t * 0.5 + sd * 9) * 6) * dt;
        let y = dust.y[i]! + (dust.vy[i]! + Math.cos(t * 0.4 + sd * 7) * 4) * dt;
        if (x < -30) x = w + 30;
        if (y < -30) y = h + 30;
        dust.x[i] = x;
        dust.y[i] = y;
        const d = Math.hypot(x - sunX, y - sunY) / R;
        const big = dust.size[i]! > 5;
        const a = (big ? 0.07 : 0.55) * (1 - clamp(d * 1.6)) * (0.5 + 0.5 * p);
        if (a < 0.015) continue;
        const z = dust.size[i]! * (big ? 2 : 3);
        ctx.globalAlpha = a;
        ctx.drawImage(spr, x - z / 2, y - z / 2, z, z);
      }
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = "source-over";
      finish(ctx, w, h);
    },
  };
}
