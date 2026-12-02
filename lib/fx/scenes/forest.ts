import { bloom, drawTiled, finish, fogBand, glow, particles, raySprite, trunkLayer, vGradient, type ParticleField, type TrunkLayer } from "../draw";
import { clamp, lerp, mix, shade, smooth } from "../math";
import { C } from "../palette";
import { budget, type Scene, type SceneEnv } from "../types";

/**
 * 01 — forest at dawn. Four trunk planes in parallax (camera dolly forward with scroll),
 * two drifting fog bands between planes, god rays from the left, dust motes inside the rays.
 */
export function forestScene(): Scene {
  let env: SceneEnv = { w: 1, h: 1, dpr: 1, mobile: false, low: false };
  let layers: (TrunkLayer & { speed: number; depth: number })[] = [];
  let fogA: HTMLCanvasElement | null = null;
  let fogB: HTMLCanvasElement | null = null;
  let motes: ParticleField = particles(1);

  return {
    resize(e) {
      env = e;
      const { w, h, dpr, mobile } = e;
      const k = mobile ? 0.7 : 1; // fewer, slightly thicker trunks on portrait
      const defs = [
        { count: Math.round(26 * k), minW: 3, maxW: 9, color: mix(C.mist, C.forest800, 0.35), rim: 0, ground: 0.12, speed: 0.05, depth: 0 },
        { count: Math.round(18 * k), minW: 6, maxW: 16, color: mix(C.mist, C.forest800, 0.62), rim: 0.15, ground: 0.16, speed: 0.11, depth: 1 },
        { count: Math.round(11 * k), minW: 12, maxW: 34, color: mix(C.forest800, C.forest950, 0.3), rim: 0.45, ground: 0.2, speed: 0.2, depth: 2 },
        { count: Math.round(5 * k), minW: 34, maxW: 90, color: C.forest950, rim: 0.8, ground: 0.12, speed: 0.36, depth: 3 },
      ];
      layers = defs.map((d, i) => ({
        ...trunkLayer({ w, h, dpr, seed: 101 + i * 17, count: d.count, minW: d.minW * (mobile ? 0.8 : 1), maxW: d.maxW * (mobile ? 0.8 : 1), color: d.color, rim: d.rim, ground: d.ground, branches: i < 3 }),
        speed: d.speed,
        depth: d.depth,
      }));
      fogA = fogBand(w, h * 0.5, dpr, C.mist, 7, 1.2);
      fogB = fogBand(w, h * 0.45, dpr, C.mistWarm, 13, 0.9);
      motes = particles(budget(e, 90));
      for (let i = 0; i < motes.n; i++) {
        motes.x[i] = Math.random() * w;
        motes.y[i] = Math.random() * h;
        motes.size[i] = 0.6 + Math.random() * 1.8;
      }
    },

    draw(ctx, p, t, dt) {
      const { w, h } = env;
      const light = smooth(0, 0.85, p); // dawn intensifies through the act
      // sky / air
      vGradient(ctx, w, h, [
        [0, mix(C.forest950, C.forest800, 0.4 + light * 0.3)],
        [0.45, shade(mix(C.mist, C.mistWarm, light * 0.6), 0.45 + light * 0.3)],
        [1, C.forest900],
      ]);
      // low sun behind trees, top-left
      const sx = w * lerp(0.05, 0.12, p);
      const sy = h * lerp(0.38, 0.26, p);
      ctx.globalCompositeOperation = "lighter";
      bloom(ctx, C.dawn, sx, sy, Math.max(w, h) * 0.55, 0.18 + light * 0.32);
      bloom(ctx, C.bone100, sx, sy, Math.max(w, h) * 0.12, 0.25 + light * 0.35);
      ctx.globalCompositeOperation = "source-over";

      const travel = (p - 0.5) * w * 0.35;
      for (let i = 0; i < layers.length; i++) {
        const L = layers[i]!;
        const zoom = 1 + p * 0.06 * (L.depth + 1);
        const lw = L.width * zoom;
        const lh = h * zoom;
        const x = -(lw - w) / 2 - travel * L.speed * 2 + Math.sin(t * 0.05 + i) * 2;
        const y = -(lh - h) * 0.6;
        L.draw(ctx, x, y, zoom);
        if (i === 0 && fogA) drawTiled(ctx, fogA, t * 6 - travel * 0.2, h * 0.38, w, h * 0.5, 0.55 - light * 0.15);
        if (i === 1) {
          // god rays between mid planes so near trunks occlude them
          const ray = raySprite(mix(C.dawn, C.bone100, 0.4));
          ctx.globalCompositeOperation = "lighter";
          const n = env.mobile ? 3 : 4;
          for (let r = 0; r < n; r++) {
            const a = 0.05 + light * 0.12 + Math.sin(t * 0.4 + r * 1.7) * 0.025;
            ctx.save();
            ctx.translate(sx + r * w * 0.04, sy - h * 0.1);
            ctx.rotate(-0.62 + r * 0.12 + (p - 0.5) * 0.08);
            ctx.globalAlpha = clamp(a);
            const rw = w * (0.12 + (r % 3) * 0.05);
            ctx.drawImage(ray, -rw / 2, 0, rw, Math.hypot(w, h) * 1.1);
            ctx.restore();
          }
          ctx.globalAlpha = 1;
          ctx.globalCompositeOperation = "source-over";
        }
        if (i === 2 && fogB) drawTiled(ctx, fogB, -t * 9 - travel * 0.5, h * 0.55, w, h * 0.45, 0.35 + light * 0.1);
      }

      // dust motes lit by the rays (brighter near the light side)
      const spr = glow(C.dawn, 32, 0.2);
      ctx.globalCompositeOperation = "lighter";
      for (let i = 0; i < motes.n; i++) {
        const s = motes.seed[i]!;
        let x = motes.x[i]! + Math.sin(t * 0.3 + s * 20) * 6 * dt + dt * (4 + s * 6);
        let y = motes.y[i]! + Math.cos(t * 0.25 + s * 13) * 5 * dt - dt * 2;
        if (x > w + 10) x = -10;
        if (y < -10) y = h + 10;
        motes.x[i] = x;
        motes.y[i] = y;
        const near = 1 - clamp(Math.hypot(x - sx, y - sy) / (Math.max(w, h) * 0.9));
        const a = (0.15 + near * 0.7) * (0.3 + light * 0.7) * (0.6 + 0.4 * Math.sin(t * 1.3 + s * 30));
        if (a < 0.03) continue;
        const z = motes.size[i]! * 4;
        ctx.globalAlpha = clamp(a);
        ctx.drawImage(spr, x - z / 2, y - z / 2, z, z);
      }
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = "source-over";
      finish(ctx, w, h, 0.16, 0.62);
    },
  };
}
