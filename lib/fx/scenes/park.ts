import { bloom, finish, glow, makeCanvas, vGradient } from "../draw";
import { clamp, lerp, mix, rgba, rng, smooth, type RGB } from "../math";
import { C } from "../palette";
import { budget, type Scene, type SceneEnv } from "../types";

function crownSprite(color: RGB) {
  const S = 128;
  const { c, ctx } = makeCanvas(S, S);
  const r = rng(Math.round(color[0] * 7 + color[1]));
  const dark = mix(color, C.forest950, 0.6);
  // base mass
  ctx.fillStyle = rgba(dark, 1);
  ctx.beginPath();
  ctx.arc(S / 2, S / 2, S * 0.4, 0, Math.PI * 2);
  ctx.fill();
  // foliage clumps, each lit from the upper-left (low sun) -> canopy texture instead of a ball
  const clumps = 11;
  for (let i = 0; i < clumps; i++) {
    const a = r() * Math.PI * 2;
    const d = Math.sqrt(r()) * S * 0.26;
    const x = S / 2 + Math.cos(a) * d;
    const y = S / 2 + Math.sin(a) * d;
    const cr = S * (0.12 + r() * 0.1);
    const g = ctx.createRadialGradient(x - cr * 0.4, y - cr * 0.45, 1, x, y, cr);
    const lit = 0.25 + 0.5 * (1 - (x + y) / (S * 1.4)); // brighter towards the sun side
    g.addColorStop(0, rgba(mix(color, C.gold, clamp(lit * 0.6)), 1));
    g.addColorStop(0.6, rgba(color, 1));
    g.addColorStop(1, rgba(dark, 1));
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, cr, 0, Math.PI * 2);
    ctx.fill();
  }
  return c;
}

type Pt = { x: number; y: number };
type Path = { pts: Pt[]; len: number; width: number; delay: number };

function poly(fn: (u: number) => Pt, n: number, width: number, delay: number): Path {
  const pts: Pt[] = [];
  let len = 0;
  for (let i = 0; i <= n; i++) {
    const q = fn(i / n);
    const prev = pts[pts.length - 1];
    if (prev) len += Math.hypot(q.x - prev.x, q.y - prev.y);
    pts.push(q);
  }
  return { pts, len, width, delay };
}

/**
 * 06 â€” finished park seen from above. Paths draw themselves as lines, tree crowns pop in as
 * shaded discs with long low-sun shadows, the camera slowly rotates and pulls back; lamps light
 * up at the end of the act (hand-off to blue hour).
 */
export function parkScene(): Scene {
  let env: SceneEnv = { w: 1, h: 1, dpr: 1, mobile: false, low: false };
  let crowns: { x: number; y: number; r: number; tone: number; delay: number }[] = [];
  let sprites: HTMLCanvasElement[] = [];
  let lawn: HTMLCanvasElement | null = null;
  const paths: Path[] = [
    poly((u) => ({ x: Math.cos(u * Math.PI * 2) * 0.42, y: Math.sin(u * Math.PI * 2) * 0.3 + Math.sin(u * Math.PI * 6) * 0.02 }), 120, 0.014, 0),
    poly((u) => ({ x: lerp(-0.9, 0.9, u), y: lerp(0.55, -0.5, u) + Math.sin(u * 5) * 0.06 }), 80, 0.01, 0.12),
    poly((u) => ({ x: lerp(-0.8, 0.85, u) + Math.sin(u * 4) * 0.05, y: lerp(-0.55, 0.6, u) }), 80, 0.008, 0.22),
    poly((u) => ({ x: lerp(0.42, 0.95, u), y: Math.sin(u * 3) * 0.08 }), 40, 0.007, 0.3),
  ];
  const lamps: Pt[] = [];
  for (let i = 0; i < 12; i++) {
    const a = (i / 12) * Math.PI * 2;
    lamps.push({ x: Math.cos(a) * 0.45, y: Math.sin(a) * 0.33 });
  }

  return {
    resize(e) {
      env = e;
      const { w, h } = e;
      sprites = [C.crown, C.crownLight, mix(C.crown, C.moss600, 0.6), mix(C.crownLight, C.olive400, 0.4)].map(crownSprite);
      const r = rng(606);
      const n = budget(e, 300);
      crowns = [];
      // groves: most crowns cluster, some stand alone (reads as a planted park, not noise)
      const groves = Array.from({ length: 26 }, () => ({ x: (r() - 0.5) * 2.2, y: (r() - 0.5) * 1.6 }));
      let guard = 0;
      while (crowns.length < n && guard++ < n * 20) {
        let x = (r() - 0.5) * 2.2;
        let y = (r() - 0.5) * 1.6;
        if (r() < 0.75) {
          const g = groves[Math.floor(r() * groves.length)]!;
          const a = r() * Math.PI * 2;
          const d = Math.sqrt(r()) * 0.14;
          x = g.x + Math.cos(a) * d;
          y = g.y + Math.sin(a) * d * 0.8;
        }
        // keep crowns off the main loop and the pond
        const loop = Math.abs(Math.hypot(x / 0.42, y / 0.3) - 1);
        if (loop < 0.12) continue;
        if (Math.hypot((x + 0.08) / 0.2, (y - 0.02) / 0.12) < 1.2) continue;
        crowns.push({ x, y, r: 0.03 + r() * r() * 0.045, tone: Math.floor(r() * 4), delay: clamp(Math.hypot(x, y) * 0.45 + r() * 0.1) });
      }
      // mottled lawn texture (1x, blurry by nature)
      const L = makeCanvas(w, h);
      lawn = L.c;
      const lr = rng(616);
      for (let i = 0; i < 160; i++) {
        L.ctx.globalAlpha = 0.05 + lr() * 0.07;
        const s = glow(lr() > 0.5 ? C.moss600 : C.forest950, 64, 0);
        const z = 40 + lr() * 180;
        L.ctx.drawImage(s, lr() * w - z / 2, lr() * h - z / 2, z, z);
      }
    },

    draw(ctx, p, t) {
      const { w, h, mobile } = env;
      vGradient(ctx, w, h, [
        [0, mix(C.lawn, C.forest950, 0.4)],
        [0.5, C.lawn],
        [1, mix(C.lawn, C.forest950, 0.5)],
      ]);
      if (lawn) ctx.drawImage(lawn, 0, 0, w, h);

      const U = Math.hypot(w, h) * (mobile ? 0.55 : 0.5);
      const zoom = lerp(1.5, 1.0, smooth(0, 1, p));
      const rot = lerp(-0.22, 0.18, p) + Math.sin(t * 0.05) * 0.01;
      ctx.save();
      ctx.translate(w * (mobile ? 0.5 : 0.6), h * 0.52);
      ctx.rotate(rot);
      ctx.scale(U * zoom, U * zoom);

      // pond
      const pg = ctx.createRadialGradient(-0.1, 0, 0.01, -0.08, 0.02, 0.2);
      pg.addColorStop(0, rgba(mix(C.dusk2, C.forest800, 0.45), 1));
      pg.addColorStop(1, rgba(mix(C.dusk1, C.forest950, 0.4), 1));
      ctx.fillStyle = pg;
      ctx.beginPath();
      ctx.ellipse(-0.08, 0.02, 0.17, 0.09, 0.3, 0, Math.PI * 2);
      ctx.fill();

      // paths, progressively drawn
      ctx.lineCap = "round";
      ctx.lineJoin = "round";
      for (const P of paths) {
        const k = smooth(P.delay, P.delay + 0.55, p);
        if (k <= 0) continue;
        const target = P.len * k;
        const trace = () => {
          ctx.beginPath();
          let acc = 0;
          ctx.moveTo(P.pts[0]!.x, P.pts[0]!.y);
          for (let i = 1; i < P.pts.length; i++) {
            const a = P.pts[i - 1]!;
            const b = P.pts[i]!;
            const seg = Math.hypot(b.x - a.x, b.y - a.y);
            if (acc + seg >= target) {
              const f = (target - acc) / seg;
              ctx.lineTo(lerp(a.x, b.x, f), lerp(a.y, b.y, f));
              break;
            }
            acc += seg;
            ctx.lineTo(b.x, b.y);
          }
        };
        trace();
        ctx.strokeStyle = rgba(C.forest950, 0.5);
        ctx.lineWidth = P.width * 1.6;
        ctx.stroke();
        ctx.strokeStyle = rgba(C.path, 0.7);
        ctx.lineWidth = P.width;
        ctx.stroke();
      }

      // shadows first (low sun from upper-left -> shadows to lower-right), then crowns
      const pop = (c: (typeof crowns)[number]) => smooth(c.delay * 0.7 + 0.05, c.delay * 0.7 + 0.25, p);
      ctx.fillStyle = rgba(C.forest950, 0.45);
      ctx.beginPath();
      for (const c of crowns) {
        const s = pop(c);
        if (s <= 0) continue;
        const r = c.r * s;
        ctx.moveTo(c.x + r * 1.2 + r * 1.5, c.y + r * 0.9);
        ctx.ellipse(c.x + r * 1.2, c.y + r * 0.9, r * 1.5, r * 0.95, 0.6, 0, Math.PI * 2);
      }
      ctx.fill();
      for (const c of crowns) {
        const s = pop(c);
        if (s <= 0) continue;
        const r = c.r * s;
        ctx.drawImage(sprites[c.tone]!, c.x - r, c.y - r, r * 2, r * 2);
      }

      // dusk creeping in at the end of the act (continuity into 07); lamps stay above it
      const dusk = smooth(0.6, 1, p);
      if (dusk > 0) {
        ctx.save();
        ctx.setTransform(env.dpr, 0, 0, env.dpr, 0, 0);
        ctx.fillStyle = rgba(C.dusk1, dusk * 0.35);
        ctx.fillRect(0, 0, w, h);
        ctx.restore();
      }
      // lamps switch on at the end
      const on = smooth(0.72, 0.95, p);
      if (on > 0) {
        ctx.globalCompositeOperation = "lighter";
        for (let i = 0; i < lamps.length; i++) {
          const L = lamps[i]!;
          const a = on * (0.75 + 0.25 * Math.sin(t * 3 + i * 1.3));
          bloom(ctx, C.lamp, L.x, L.y, 0.035, a);
          bloom(ctx, C.bone100, L.x, L.y, 0.006, a);
        }
        ctx.globalCompositeOperation = "source-over";
      }
      ctx.restore();


      finish(ctx, w, h, 0.16, 0.65);
    },
  };
}
