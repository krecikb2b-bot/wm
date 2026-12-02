import { bloom, finish, glow, vGradient } from "../draw";
import { clamp, lerp, mix, rgba, smooth } from "../math";
import { C } from "../palette";
import type { Scene, SceneEnv } from "../types";

/**
 * 04 — construction / setting out. Perspective survey grid on the ground, camera dollies forward
 * with scroll, the path outline (two edges + dashed axis) is drawn progressively, survey stakes
 * pop up as the line passes them. Everything is vector — crisp at any DPR, no pre-render needed.
 */
export function buildScene(): Scene {
  let env: SceneEnv = { w: 1, h: 1, dpr: 1, mobile: false, low: false };
  const zNear = 1.2;
  const zFar = 46;
  const camH = 1.7;
  const pathX = (z: number) => Math.sin(z * 0.11) * 2.2 + Math.sin(z * 0.035 + 1) * 3 - 1.2;
  const half = 1.1;

  return {
    resize(e) {
      env = e;
    },

    draw(ctx, p, t) {
      const { w, h, mobile } = env;
      const y0 = h * (mobile ? 0.34 : 0.36);
      const f = mobile ? h * 0.55 : Math.max(w * 0.55, h * 0.8);
      const cx = w * (mobile ? 0.5 : 0.58);
      const dolly = p * 14; // world units travelled
      const proj = (X: number, Zw: number) => {
        const Z = Zw - dolly;
        return [cx + (X * f) / Z, y0 + (camH * f) / Z, Z] as const;
      };

      vGradient(ctx, w, h, [
        [0, C.forest950],
        [clamp(y0 / h), mix(C.forest900, C.soil, 0.5)],
        [clamp(y0 / h + 0.01), mix(C.soil, C.forest900, 0.55)],
        [1, C.forest950],
      ]);
      ctx.globalCompositeOperation = "lighter";
      bloom(ctx, C.ember500, w * 0.15, y0, Math.max(w, h) * 0.5, 0.18);
      ctx.globalCompositeOperation = "source-over";

      // survey grid
      ctx.lineWidth = 1;
      const spacing = 2;
      const first = Math.ceil((dolly + zNear) / spacing) * spacing;
      for (let Zw = first; Zw < dolly + zFar; Zw += spacing) {
        const [, y, Z] = proj(0, Zw);
        const a = clamp(1 - Z / zFar) * 0.35;
        if (a < 0.01) continue;
        ctx.strokeStyle = rgba(C.olive400, a);
        ctx.beginPath();
        ctx.moveTo(0, y);
        ctx.lineTo(w, y);
        ctx.stroke();
      }
      const span = mobile ? 14 : 22;
      for (let X = -span; X <= span; X += spacing) {
        const [x0, yA] = proj(X, dolly + zNear);
        const [x1, yB] = proj(X, dolly + zFar);
        const g = ctx.createLinearGradient(0, yA, 0, yB);
        g.addColorStop(0, rgba(C.olive400, 0.28));
        g.addColorStop(1, rgba(C.olive400, 0));
        ctx.strokeStyle = g;
        ctx.beginPath();
        ctx.moveTo(x0, yA);
        ctx.lineTo(x1, yB);
        ctx.stroke();
      }

      // path outline drawn with scroll
      const reveal = smooth(0.05, 0.85, p);
      const zStart = dolly + zNear;
      const zEnd = lerp(zStart, dolly + zFar * 0.9, reveal);
      if (zEnd > zStart + 0.05) {
        const steps = mobile ? 60 : 110;
        const edge = (side: number) => {
          ctx.beginPath();
          for (let i = 0; i <= steps; i++) {
            const Zw = lerp(zStart, zEnd, i / steps);
            const [x, y] = proj(pathX(Zw) + side * half, Zw);
            if (i === 0) ctx.moveTo(x, y);
            else ctx.lineTo(x, y);
          }
          ctx.stroke();
        };
        ctx.lineCap = "round";
        // soft glow under the lines
        ctx.strokeStyle = rgba(C.survey, 0.12);
        ctx.lineWidth = 7;
        edge(-1);
        edge(1);
        ctx.strokeStyle = rgba(C.survey, 0.9);
        ctx.lineWidth = 1.6;
        edge(-1);
        edge(1);
        ctx.setLineDash([10, 9]);
        ctx.lineDashOffset = -t * 18;
        ctx.strokeStyle = rgba(C.bone100, 0.4);
        ctx.lineWidth = 1;
        edge(0);
        ctx.setLineDash([]);

        // stakes every 3 world units along both edges
        const sp = glow(C.survey, 32, 0.3);
        for (let Zw = Math.ceil(zStart / 3) * 3; Zw < zEnd; Zw += 3) {
          for (const side of [-1, 1]) {
            const [x, y, Z] = proj(pathX(Zw) + side * (half + 0.25), Zw);
            const s = clamp((zEnd - Zw) / 2); // pop-in just behind the pen
            const hpx = (0.55 * f) / Z * s;
            ctx.strokeStyle = rgba(C.stone300, 0.75 * s);
            ctx.lineWidth = Math.max(1, 6 / Z);
            ctx.beginPath();
            ctx.moveTo(x, y);
            ctx.lineTo(x, y - hpx);
            ctx.stroke();
            ctx.fillStyle = rgba(C.ember500, s);
            ctx.fillRect(x - 2.5, y - hpx - 2.5, 5, 5);
            ctx.globalAlpha = 0.5 * s;
            ctx.drawImage(sp, x - 8, y - hpx - 8, 16, 16);
            ctx.globalAlpha = 1;
          }
        }
        // pen head
        if (reveal < 0.999) {
          const [hx, hy] = proj(pathX(zEnd), zEnd);
          ctx.globalCompositeOperation = "lighter";
          bloom(ctx, C.survey, hx, hy, 40 + 20 * Math.sin(t * 6), 0.7);
          ctx.globalCompositeOperation = "source-over";
        }
      }

      // reticle in the upper-right corner: quiet geodesy cue (no text)
      const rx = w * (mobile ? 0.82 : 0.88);
      const ry = h * 0.2;
      const rr = Math.min(w, h) * 0.05;
      ctx.strokeStyle = rgba(C.stone300, 0.25);
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.arc(rx, ry, rr, 0, Math.PI * 2);
      ctx.moveTo(rx - rr * 1.6, ry);
      ctx.lineTo(rx + rr * 1.6, ry);
      ctx.moveTo(rx, ry - rr * 1.6);
      ctx.lineTo(rx, ry + rr * 1.6);
      ctx.stroke();
      ctx.strokeStyle = rgba(C.ember500, 0.5);
      ctx.beginPath();
      ctx.arc(rx, ry, rr * 0.6, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * reveal);
      ctx.stroke();

      finish(ctx, w, h);
    },
  };
}
