"use client";
/**
 * KONTRAKT (AGENT 01): tĹ‚o jednego aktu.
 * Strona tylko importuje: import { ActBackground, ACTS } from "@/components/visual";
 * Komponent wypeĹ‚nia rodzica (absolute inset-0), pointer-events: none, aria-hidden.
 * Rodzic: <section className="relative ..."> z treĹ›ciÄ… HTML na wierzchu (z-10).
 *
 * Implementacja (AGENT 03, wizualia z kodu): proceduralna scena Canvas 2D per akt (lib/fx/scenes),
 * postÄ™p = ScrollTrigger scrub na sekcji (w obie strony), jedna wspĂłlna pÄ™tla rAF tylko dla
 * aktĂłw widocznych (IntersectionObserver), pauza przy ukrytej karcie, DPR â‰¤ 2 (mobile â‰¤ 1.5),
 * prefers-reduced-motion = jedna statyczna klatka. Warstwa rysunku jest sticky (wysokoĹ›Ä‡
 * viewportu), wiÄ™c canvas ma rozmiar ekranu niezaleĹĽnie od wysokoĹ›ci sekcji.
 */
import { useGSAP } from "@gsap/react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useRef } from "react";
import { grainDataUrl } from "@/lib/fx/grain";
import { createActRenderer } from "@/lib/fx/renderer";
import { addFrameJob } from "@/lib/fx/scheduler";
import { FALLBACK_BG } from "@/lib/fx/scenes";

gsap.registerPlugin(useGSAP, ScrollTrigger);

export const ACTS = ["01-forest", "02-cut", "03-earth", "04-build", "05-green", "06-park", "07-contact"] as const;
export type ActId = (typeof ACTS)[number];

export interface ActBackgroundProps {
  act: ActId;
  /** Element sekcji, do ktĂłrego tĹ‚o ma podpiÄ…Ä‡ postÄ™p scrolla (ScrollTrigger). */
  trigger?: React.RefObject<HTMLElement | null>;
  className?: string;
}

export function ActBackground({ act, trigger, className = "" }: ActBackgroundProps) {
  const rootRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const grainRef = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const root = rootRef.current;
      const stage = stageRef.current;
      const canvas = canvasRef.current;
      if (!root || !stage || !canvas) return;
      const r = createActRenderer(canvas, act);
      if (!r) return;

      const state = { p: r.reduced ? 0.5 : 0 };
      let visible = false;
      let stopJob: (() => void) | null = null;
      let shown = false;
      const reveal = () => {
        if (shown) return;
        shown = true;
        canvas.style.opacity = "1";
      };

      if (!r.reduced) {
        gsap.to(state, {
          p: 1,
          ease: "none",
          scrollTrigger: {
            trigger: trigger?.current ?? root,
            start: "top bottom",
            end: "bottom top",
            scrub: 0.6,
          },
        });
      }

      const job = (t: number, dt: number) => {
        r.frame(state.p, t, dt);
        reveal();
      };

      // reduced motion: one static frame, painted only when the act is (nearly) on screen
      let stillDirty = true;
      const drawStill = () => {
        if (!stillDirty) return;
        stillDirty = false;
        r.still(state.p);
        reveal();
      };

      // size: observed, never read per frame (no layout thrash)
      let pending = 0;
      const ro = new ResizeObserver((entries) => {
        const box = entries[0]?.contentRect;
        if (!box) return;
        cancelAnimationFrame(pending);
        pending = requestAnimationFrame(() => {
          r.resize(box.width, box.height);
          stillDirty = true;
          if (r.reduced && visible) drawStill();
          // animated + visible: the running job repaints on its next tick; off-screen: nothing (lazy)
        });
      });
      ro.observe(stage);

      // run the shared loop only while this act is on screen (margin = build before it enters)
      const io = new IntersectionObserver(
        (entries) => {
          visible = !!entries[entries.length - 1]?.isIntersecting;
          if (visible && r.reduced) drawStill();
          if (visible && !r.reduced && !stopJob) stopJob = addFrameJob(job);
          if (!visible && stopJob) {
            stopJob();
            stopJob = null;
          }
        },
        { rootMargin: "25% 0px" },
      );
      io.observe(root);

      // film grain: generated once, animated by transform only (compositor)
      const grain = grainRef.current;
      let grainAnim: Animation | null = null;
      if (grain) {
        grain.style.backgroundImage = `url(${grainDataUrl()})`;
        if (!r.reduced && typeof grain.animate === "function") {
          grainAnim = grain.animate(
            [
              { transform: "translate3d(0,0,0)" },
              { transform: "translate3d(-7%,4%,0)" },
              { transform: "translate3d(5%,-6%,0)" },
              { transform: "translate3d(-3%,8%,0)" },
              { transform: "translate3d(6%,2%,0)" },
            ],
            { duration: 600, iterations: Infinity, easing: "steps(5, end)" },
          );
        }
      }

      return () => {
        cancelAnimationFrame(pending);
        ro.disconnect();
        io.disconnect();
        stopJob?.();
        grainAnim?.cancel();
        r.dispose();
      };
    },
    { dependencies: [act], scope: rootRef },
  );

  return (
    <div
      ref={rootRef}
      aria-hidden
      className={`pointer-events-none absolute inset-0 overflow-clip ${className}`}
      style={{ background: FALLBACK_BG[act] }}
    >
      {/* sticky stage: always one viewport tall, travels with the section (overflow-clip keeps sticky working) */}
      <div ref={stageRef} className="sticky top-0 h-lvh w-full overflow-hidden">
        <canvas
          ref={canvasRef}
          className="absolute inset-0 block h-full w-full opacity-0 transition-opacity duration-700"
        />
        <div
          ref={grainRef}
          className="absolute -inset-1/2 opacity-[0.07] mix-blend-overlay max-md:hidden"
          style={{ backgroundSize: "128px 128px" }}
        />
      </div>
    </div>
  );
}
