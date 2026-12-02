import { bloom, finish, glow, makeCanvas, particles, raySprite, trunkLayer, vGradient, type ParticleField } from "../draw";
import { bell, clamp, lerp, mix, noise1, rgba, rng, smooth } from "../math";
import { C } from "../palette";
import { budget, type Scene, type SceneEnv } from "../types";

/** Log end-grain (tree rings), rendered once. */
function logFace(R: number, dpr: number) {
  const S = Math.ceil(R * 2 + 8);
  const { c, ctx } = makeCanvas(S * dpr, S * dpr);
  ctx.scale(dpr, dpr);
  const cx = S / 2;
  const cy = S / 2;
  const r = rng(42);
  // bark
  ctx.fillStyle = rgba(C.woodDark, 1);
  ctx.beginPath();
  for (let a = 0; a <= Math.PI * 2 + 0.01; a += 0.05) {
    const rr = R * (0.98 + noise1(a * 6, 2) * 0.04);
    ctx.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr);
  }
  ctx.fill();
  // face
  const face = R * 0.9;
  const g = ctx.createRadialGradient(cx - face * 0.1, cy - face * 0.1, 0, cx, cy, face);
  g.addColorStop(0, rgba(C.woodLight, 1));
  g.addColorStop(0.7, rgba(mix(C.woodLight, C.wood, 0.5), 1));
  g.addColorStop(1, rgba(C.wood, 1));
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(cx, cy, face, 0, Math.PI * 2);
  ctx.fill();
  // rings
  const rings = Math.round(face / 5);
  for (let i = 1; i < rings; i++) {
    const base = (i / rings) * face;
    ctx.strokeStyle = rgba(C.woodDark, 0.12 + r() * 0.25);
    ctx.lineWidth = 0.6 + r() * 1.4;
    ctx.beginPath();
    for (let a = 0; a <= Math.PI * 2 + 0.01; a += 0.04) {
      const rr = base * (1 + (noise1(a * 3 + i * 0.3, 5) - 0.5) * 0.06);
      ctx.lineTo(cx + Math.cos(a) * rr, cy + Math.sin(a) * rr);
    }
    ctx.stroke();
  }
  // radial checks (drying cracks)
  ctx.strokeStyle = rgba(C.woodDark, 0.55);
  for (let i = 0; i < 5; i++) {
    const a = r() * Math.PI * 2;
    const l0 = face * (0.15 + r() * 0.3);
    const l1 = face * (0.6 + r() * 0.35);
    ctx.lineWidth = 1 + r() * 1.5;
    ctx.beginPath();
    ctx.moveTo(cx + Math.cos(a) * l0, cy + Math.sin(a) * l0);
    ctx.lineTo(cx + Math.cos(a + 0.04) * l1, cy + Math.sin(a + 0.04) * l1);
    ctx.stroke();
  }
  return { c, S };
}

/**
 * 02 — tree work. Warm key light from the left, sawdust + sparks thrown into it,
 * a freshly cut log end rolling into frame on the right, darker forest behind.
 */
export function cutScene(): Scene {
  let env: SceneEnv = { w: 1, h: 1, dpr: 1, mobile: false, low: false };
  let back: ReturnType<typeof trunkLayer> | null = null;
  let mid: ReturnType<typeof trunkLayer> | null = null;
  let log: ReturnType<typeof logFace> | null = null;
  let R = 100;
  let dust: ParticleField = particles(1);
  let acc = 0;

  return {
    resize(e) {
      env = e;
      const { w, h, dpr, mobile } = e;
      back = trunkLayer({ w, h, dpr, seed: 211, count: mobile ? 12 : 20, minW: 5, maxW: 14, color: mix(C.woodDark, C.forest900, 0.4), rim: 0.2, rimColor: C.ember500, ground: 0.14, branches: true });
      mid = trunkLayer({ w, h, dpr, seed: 223, count: mobile ? 4 : 7, minW: 18, maxW: 46, color: mix(C.woodDark, C.forest950, 0.6), rim: 0.9, rimColor: C.ember500, ground: 0.1 });
      R = mobile ? Math.min(w * 0.5, h * 0.3) : Math.min(w * 0.26, h * 0.48);
      log = logFace(R, Math.min(dpr, 1.5));
      dust = particles(budget(e, 260));
      acc = 0;
    },

    draw(ctx, p, t, dt) {
      const { w, h, mobile } = env;
      const heat = bell(-0.1, 1.05, p); // activity peaks mid-act
      vGradient(ctx, w, h, [
        [0, mix(C.forest950, C.woodDark, 0.5)],
        [0.55, mix(C.woodDark, C.wood, 0.18 + heat * 0.12)],
        [1, C.forest950],
      ]);
      const lx = w * (mobile ? 0.02 : 0.06);
      const ly = h * (mobile ? 0.42 : 0.5);
      ctx.globalCompositeOperation = "lighter";
      bloom(ctx, C.ember500, lx, ly, Math.max(w, h) * 0.7, 0.2 + heat * 0.25);
      ctx.globalCompositeOperation = "source-over";

      const travel = (p - 0.5) * w * 0.2;
      if (back) back.draw(ctx, -(back.width - w) / 2 - travel * 0.3, 0);
      // light cone sweeping right
      const ray = raySprite(C.spark);
      ctx.globalCompositeOperation = "lighter";
      ctx.save();
      ctx.translate(lx, ly);
      ctx.rotate(-Math.PI / 2 + lerp(0.12, -0.05, p));
      ctx.globalAlpha = 0.12 + heat * 0.18;
      ctx.drawImage(ray, -h * 0.35, 0, h * 0.7, w * 1.2);
      ctx.restore();
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = "source-over";
      if (mid) mid.draw(ctx, -(mid.width - w) / 2 - travel * 0.7, 0);

      // log end grain, rolls in and slowly rotates
      if (log) {
        const cx = mobile ? lerp(w * 1.25, w * 0.92, smooth(0, 0.6, p)) : lerp(w * 1.25, w * 0.86, smooth(0, 0.6, p));
        const cy = h * (mobile ? 0.78 : 0.62);
        ctx.save();
        ctx.translate(cx, cy);
        ctx.rotate(-p * 0.9);
        ctx.drawImage(log.c, -log.S / 2, -log.S / 2, log.S, log.S);
        ctx.restore();
        // light from the left on the face, shadow on the right
        const g = ctx.createLinearGradient(cx - R, 0, cx + R, 0);
        g.addColorStop(0, rgba(C.spark, 0.18 * heat));
        g.addColorStop(0.45, rgba(C.forest950, 0.25));
        g.addColorStop(1, rgba(C.forest950, 0.8));
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(cx, cy, R, 0, Math.PI * 2);
        ctx.fill();
      }

      // sawdust + sparks emitted from the light, thrown right, gravity + drag
      const rate = (mobile ? 45 : 110) * (0.15 + heat);
      acc += rate * dt;
      for (let i = 0; i < dust.n && acc >= 1; i++) {
        if (dust.life[i]! > 0) continue;
        acc -= 1;
        const a = -0.55 + Math.random() * 0.8;
        const sp = (mobile ? 0.5 : 0.35) * w * (0.4 + Math.random() * 0.9);
        dust.x[i] = lx + Math.random() * w * 0.08;
        dust.y[i] = ly + (Math.random() - 0.5) * h * 0.12;
        dust.vx[i] = Math.cos(a) * sp;
        dust.vy[i] = Math.sin(a) * sp;
        dust.life[i] = 1.2 + Math.random() * 1.8;
        dust.size[i] = Math.random() < 0.25 ? 2.6 + Math.random() * 2 : 0.8 + Math.random() * 1.4;
      }
      if (acc > 4) acc = 4;
      const spark = glow(C.spark, 32, 0.25);
      const chip = glow(C.dust, 32, 0.5);
      ctx.globalCompositeOperation = "lighter";
      const drag = Math.pow(0.35, dt);
      for (let i = 0; i < dust.n; i++) {
        let life = dust.life[i]!;
        if (life <= 0) continue;
        life -= dt;
        dust.life[i] = life;
        dust.vx[i] = dust.vx[i]! * drag;
        dust.vy[i] = dust.vy[i]! * drag + 140 * dt;
        const x = (dust.x[i] = dust.x[i]! + dust.vx[i]! * dt);
        const y = (dust.y[i] = dust.y[i]! + dust.vy[i]! * dt);
        if (y > h + 10 || x > w + 10) {
          dust.life[i] = -1;
          continue;
        }
        const big = dust.size[i]! > 2.5;
        const a = clamp(life) * (big ? 0.5 : 0.9);
        const z = dust.size[i]! * (big ? 3 : 5);
        ctx.globalAlpha = a;
        ctx.drawImage(big ? chip : spark, x - z / 2, y - z / 2, z, z);
      }
      ctx.globalAlpha = 1;
      ctx.globalCompositeOperation = "source-over";
      finish(ctx, w, h);
    },
  };
}
