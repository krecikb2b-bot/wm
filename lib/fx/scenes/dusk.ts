import { bloom, finish, glow, makeCanvas, particles, type ParticleField, trunkLayer, vGradient } from "../draw";
import { clamp, lerp, mix, rgba, rng, smooth } from "../math";
import { C } from "../palette";
import { budget, type Scene, type SceneEnv } from "../types";

/** Classic park lamp silhouette (post + lantern), drawn once. */
function lampPost(hpx: number, dpr: number) {
  const W = Math.ceil(hpx * 0.22);
  const H = Math.ceil(hpx);
  const { c, ctx } = makeCanvas(W * dpr, H * dpr);
  ctx.scale(dpr, dpr);
  const cx = W / 2;
  ctx.fillStyle = rgba(C.forest950, 1);
  ctx.fillRect(cx - hpx * 0.008, hpx * 0.14, hpx * 0.016, H); // post
  ctx.fillRect(cx - hpx * 0.03, H - hpx * 0.05, hpx * 0.06, hpx * 0.05); // base
  // lantern housing
  ctx.beginPath();
  ctx.moveTo(cx - hpx * 0.045, hpx * 0.05);
  ctx.lineTo(cx + hpx * 0.045, hpx * 0.05);
  ctx.lineTo(cx + hpx * 0.03, hpx * 0.14);
  ctx.lineTo(cx - hpx * 0.03, hpx * 0.14);
  ctx.closePath();
  ctx.fill();
  ctx.beginPath();
  ctx.moveTo(cx - hpx * 0.055, hpx * 0.05);
  ctx.lineTo(cx, hpx * 0.015);
  ctx.lineTo(cx + hpx * 0.055, hpx * 0.05);
  ctx.closePath();
  ctx.fill();
  // glass
  ctx.fillStyle = rgba(C.lamp, 1);
  ctx.fillRect(cx - hpx * 0.032, hpx * 0.058, hpx * 0.064, hpx * 0.07);
  return { c, W, H, glassY: hpx * 0.093 };
}

/**
 * 07 — blue hour / contact. Deep blue sky with a residual warm horizon, stars appearing,
 * dark tree silhouettes, one warm park lamp that switches on and gathers a few moths.
 */
export function duskScene(): Scene {
  let env: SceneEnv = { w: 1, h: 1, dpr: 1, mobile: false, low: false };
  let far: ReturnType<typeof trunkLayer> | null = null;
  let near: ReturnType<typeof trunkLayer> | null = null;
  let lamp: ReturnType<typeof lampPost> | null = null;
  let stars: { x: number; y: number; z: number; ph: number }[] = [];
  let moths: ParticleField = particles(1);

  return {
    resize(e) {
      env = e;
      const { w, h, dpr, mobile } = e;
      far = trunkLayer({ w, h, dpr, seed: 701, count: mobile ? 14 : 24, minW: 4, maxW: 12, color: mix(C.dusk1, C.forest950, 0.35), rim: 0, ground: 0.2, branches: true });
      near = trunkLayer({ w, h, dpr, seed: 709, count: mobile ? 3 : 5, minW: 26, maxW: 70, color: C.dusk0, rim: 0.35, rimColor: C.lamp, ground: 0.12 });
      lamp = lampPost(h * (mobile ? 0.5 : 0.58), dpr);
      const r = rng(777);
      stars = Array.from({ length: budget(e, 140) }, () => ({ x: r() * w, y: r() * h * 0.55, z: 0.4 + r() * r() * 1.4, ph: r() * 6.28 }));
      moths = particles(budget(e, 26));
      for (let i = 0; i < moths.n; i++) moths.size[i] = 0.8 + Math.random() * 1.5;
    },

    draw(ctx, p, t) {
      const { w, h, mobile } = env;
      const night = smooth(0, 1, p);
      vGradient(ctx, w, h, [
        [0, mix(C.dusk1, C.dusk0, night)],
        [0.5, mix(C.dusk2, C.dusk1, night * 0.7)],
        [0.72, mix(mix(C.dusk2, C.ember500, 0.35), C.dusk1, night * 0.6)],
        [1, C.dusk0],
      ]);
      // stars fade in as the sky darkens
      const sv = smooth(0.15, 0.9, p);
      if (sv > 0) {
        ctx.fillStyle = rgba(C.bone100, 1);
        for (const s of stars) {
          const a = sv * (0.35 + 0.35 * Math.sin(t * 1.2 + s.ph)) * (1 - s.y / (h * 0.6));
          if (a < 0.03) continue;
          ctx.globalAlpha = a;
          ctx.fillRect(s.x, s.y, s.z, s.z);
        }
        ctx.globalAlpha = 1;
      }
      const travel = (p - 0.5) * w * 0.12;
      if (far) far.draw(ctx, -(far.width - w) / 2 - travel * 0.4, 0);

      // lamp: switches on early with a short flicker
      const lx = w * (mobile ? 0.72 : 0.7) - travel * 0.8;
      const ly = h * (1 - (mobile ? 0.5 : 0.58)) - h * 0.04;
      const ramp = smooth(0.08, 0.3, p);
      const flick = ramp < 1 ? (Math.sin(t * 40) > 0.2 ? 1 : 0.45) : 1;
      const on = ramp * (ramp < 1 ? flick : 0.95 + 0.05 * Math.sin(t * 2.3));
      if (lamp) {
        const gy = ly + lamp.glassY;
        ctx.globalCompositeOperation = "lighter";
        bloom(ctx, C.lamp, lx, gy, Math.max(w, h) * 0.45, on * (0.25 + night * 0.15));
        bloom(ctx, C.lamp, lx, gy, Math.max(w, h) * 0.12, on * 0.55);
        ctx.globalCompositeOperation = "source-over";
        // pool of light on the ground
        const pg = ctx.createRadialGradient(lx, h * 0.93, 4, lx, h * 0.93, w * 0.3);
        pg.addColorStop(0, rgba(C.lamp, 0.28 * on));
        pg.addColorStop(1, rgba(C.lamp, 0));
        ctx.fillStyle = pg;
        ctx.save();
        ctx.translate(0, h * 0.93);
        ctx.scale(1, 0.25);
        ctx.translate(0, -h * 0.93);
        ctx.fillRect(lx - w * 0.3, h * 0.93 - w * 0.3, w * 0.6, w * 0.6);
        ctx.restore();
        ctx.drawImage(lamp.c, lx - lamp.W / 2, ly, lamp.W, lamp.H);
        // glass hot core over the silhouette
        ctx.globalCompositeOperation = "lighter";
        bloom(ctx, C.bone100, lx, gy, h * 0.03, on * 0.9);
        ctx.globalCompositeOperation = "source-over";

        // moths circling the lantern
        const spr = glow(C.lamp, 16, 0.4);
        ctx.globalCompositeOperation = "lighter";
        for (let i = 0; i < moths.n; i++) {
          const s = moths.seed[i]!;
          const rr = h * (0.03 + s * 0.08);
          const a = t * (0.8 + s * 1.6) * (s > 0.5 ? 1 : -1) + s * 40;
          const x = lx + Math.cos(a) * rr + Math.sin(t * 3.1 + s * 9) * 6;
          const y = gy + Math.sin(a * 1.3) * rr * 0.6 + Math.cos(t * 2.7 + s * 5) * 5;
          const z = moths.size[i]! * 4;
          ctx.globalAlpha = clamp(on * 0.8);
          ctx.drawImage(spr, x - z / 2, y - z / 2, z, z);
        }
        ctx.globalAlpha = 1;
        ctx.globalCompositeOperation = "source-over";
      }
      if (near) near.draw(ctx, -(near.width - w) / 2 - travel, 0);
      ctx.fillStyle = rgba(C.dusk0, lerp(0.05, 0.25, night));
      ctx.fillRect(0, 0, w, h);
      finish(ctx, w, h, 0.16, 0.6);
    },
  };
}
