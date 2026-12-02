import { bloom, disc, finish, makeCanvas, particles, type ParticleField, vGradient } from "../draw";
import { clamp, lerp, mix, rgba, rng, smooth, type RGB } from "../math";
import { C } from "../palette";
import { budget, type Scene, type SceneEnv } from "../types";

/** Leaf sprite: simple pointed ellipse with midrib, a few tints. */
function leafSprite(color: RGB) {
  const { c, ctx } = makeCanvas(48, 24);
  ctx.fillStyle = rgba(color, 1);
  ctx.beginPath();
  ctx.moveTo(2, 12);
  ctx.quadraticCurveTo(22, -2, 46, 12);
  ctx.quadraticCurveTo(22, 26, 2, 12);
  ctx.fill();
  ctx.strokeStyle = rgba(C.forest950, 0.35);
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(4, 12);
  ctx.lineTo(44, 12);
  ctx.stroke();
  return c;
}

/**
 * 05 — planting / greenery. Golden backlight top-right, out-of-focus bokeh, leaves drifting
 * through the frame, grass blades growing from the bottom edge as the act progresses.
 */
export function greenScene(): Scene {
  let env: SceneEnv = { w: 1, h: 1, dpr: 1, mobile: false, low: false };
  let leaves: ParticleField = particles(1);
  let sprites: HTMLCanvasElement[] = [];
  let blades: { x: number; h: number; lean: number; tone: number; ph: number }[] = [];
  let bokeh: { x: number; y: number; r: number; a: number; d: number }[] = [];

  return {
    resize(e) {
      env = e;
      const { w, h } = e;
      sprites = [C.leaf, C.leafLight, mix(C.leafLight, C.gold, 0.4), mix(C.leaf, C.forest950, 0.4)].map(leafSprite);
      leaves = particles(budget(e, 70));
      for (let i = 0; i < leaves.n; i++) {
        leaves.x[i] = Math.random() * w;
        leaves.y[i] = Math.random() * h;
        leaves.size[i] = 0.4 + Math.random() * Math.random() * 1.6;
        leaves.vx[i] = -(6 + Math.random() * 16);
        leaves.vy[i] = 12 + Math.random() * 26;
        leaves.life[i] = Math.random() * Math.PI * 2; // rotation phase
      }
      const r = rng(505);
      const nb = Math.round(budget(e, 220));
      blades = Array.from({ length: nb }, () => ({ x: r() * w, h: 0.08 + r() * r() * 0.22, lean: (r() - 0.5) * 0.5, tone: r(), ph: r() * 6.28 }));
      blades.sort((a, b) => a.tone - b.tone); // darker (behind) first
      bokeh = Array.from({ length: Math.round(budget(e, 26)) }, () => ({ x: r(), y: r() * 0.7, r: 10 + r() * 50, a: 0.04 + r() * 0.1, d: r() }));
    },

    draw(ctx, p, t, dt) {
      const { w, h } = env;
      const gold = smooth(0, 0.8, p);
      const grow = smooth(0.0, 0.75, p);
      vGradient(ctx, w, h, [
        [0, mix(C.forest950, C.leaf, 0.25)],
        [0.5, mix(C.forest900, C.leaf, 0.35 + gold * 0.15)],
        [1, C.forest950],
      ]);
      const gx = w * 0.82;
      const gy = h * lerp(0.12, 0.2, p);
      ctx.globalCompositeOperation = "lighter";
      bloom(ctx, C.gold, gx, gy, Math.max(w, h) * 0.75, 0.18 + gold * 0.3);
      bloom(ctx, C.bone100, gx, gy, Math.max(w, h) * 0.1, 0.2 + gold * 0.35);
      // bokeh discs (out-of-focus foliage highlights)
      const bok = disc(C.gold, 64);
      for (const b of bokeh) {
        const x = b.x * w + Math.sin(t * 0.1 + b.d * 9) * 10 - (p - 0.5) * w * 0.1 * (0.5 + b.d);
        const y = b.y * h + Math.cos(t * 0.13 + b.d * 7) * 8;
        ctx.globalAlpha = b.a * (0.4 + gold * 0.8);
        ctx.drawImage(bok, x - b.r, y - b.r, b.r * 2, b.r * 2);
      }
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = "source-over";

      // grass blades growing from the bottom
      const base = h + 4;
      const wind = Math.sin(t * 0.8) * 0.08;
      ctx.lineCap = "round";
      // batched in tone buckets: one stroke() per bucket instead of per blade
      const BUCKETS = 6;
      let bi = 0;
      for (let k = 0; k < BUCKETS; k++) {
        const tone = (k + 0.5) / BUCKETS;
        ctx.strokeStyle = rgba(mix(mix(C.forest950, C.leaf, 0.6), mix(C.leafLight, C.gold, 0.35 * gold), tone), 1);
        ctx.lineWidth = 1 + tone * 2.2;
        ctx.beginPath();
        while (bi < blades.length && blades[bi]!.tone < (k + 1) / BUCKETS) {
          const b = blades[bi++]!;
          const bh = h * b.h * grow * (0.6 + b.tone * 0.6);
          if (bh < 2) continue;
          const sway = (b.lean + wind + Math.sin(t * 1.3 + b.ph) * 0.05) * bh;
          ctx.moveTo(b.x, base);
          ctx.quadraticCurveTo(b.x + sway * 0.3, base - bh * 0.6, b.x + sway, base - bh);
        }
        ctx.stroke();
      }

      // drifting leaves
      for (let i = 0; i < leaves.n; i++) {
        const s = leaves.seed[i]!;
        let x = leaves.x[i]! + (leaves.vx[i]! + Math.sin(t * 0.9 + s * 10) * 20) * dt;
        let y = leaves.y[i]! + leaves.vy[i]! * dt;
        if (y > h + 30) {
          y = -30;
          x = Math.random() * w * 1.2;
        }
        if (x < -30) x = w + 30;
        leaves.x[i] = x;
        leaves.y[i] = y;
        leaves.life[i] = leaves.life[i]! + dt * (0.6 + s * 1.5);
        const z = leaves.size[i]!;
        const spr = sprites[i % sprites.length]!;
        const rot = leaves.life[i]!;
        ctx.save();
        ctx.translate(x, y);
        ctx.rotate(rot);
        ctx.scale(z, z * Math.abs(Math.cos(rot * 1.7)) + 0.1 * z); // flutter
        ctx.globalAlpha = clamp(0.35 + z * 0.4) * (0.4 + 0.6 * smooth(0, 0.3, p));
        ctx.drawImage(spr, -24, -12);
        ctx.restore();
      }
      ctx.globalAlpha = 1;
      finish(ctx, w, h);
    },
  };
}
