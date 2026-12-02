"use client";

import { useGSAP } from "@gsap/react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useCallback, useEffect, useRef, useState } from "react";
import { createSequenceEngine, detectTier, type SequenceEngine } from "@/lib/sequence";
import type { ActManifest, EngineStats, Tier } from "@/lib/sequence/types";
import { DebugPanel } from "@/components/lab/DebugPanel";

gsap.registerPlugin(useGSAP, ScrollTrigger);

export type StageBlock = {
  /** distance from the top of the act section, in svh */
  offsetSvh: number;
  label?: string;
  heading: string;
  body: string;
};

export type StageAct = {
  act: ActManifest;
  /** section height in svh (SCROLL_TIMELINE) */
  heightSvh: number;
  blocks: StageBlock[];
};

type Props = {
  acts: StageAct[];
  /** show the debug panel (can be hidden with ?debug=0) */
  debug?: boolean;
};

type Runtime = { tier: Tier; reasons: string[]; failRate: number; debug: boolean };

declare global {
  interface Window {
    __seqStats?: () =>
      | (EngineStats & { tierReasons: string[]; stRefreshes: number })
      | { tier: "C"; tierReasons: string[]; stRefreshes: number };
  }
}

/**
 * One sticky canvas behind all act sections (TECHNICAL_ARCHITECTURE §4.6, SCROLL_TIMELINE).
 * Text is plain HTML in normal flow; canvas is decoration (aria-hidden). No scroll hijacking:
 * no preventDefault, no scroll-snap, no normalizeScroll, no pinning — the scene is position: sticky.
 */
export function Stage({ acts, debug = false }: Props) {
  const rootRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const engineRef = useRef<SequenceEngine | null>(null);
  const [rt, setRt] = useState<Runtime | null>(null);
  const [tier, setTier] = useState<Tier | null>(null);
  const [canvasVisible, setCanvasVisible] = useState(false);
  const [activeIdx, setActiveIdx] = useState(0);
  const [failedActs, setFailedActs] = useState<string[]>([]);

  // Runtime detection (client only — static HTML always ships the poster of act 1).
  // Deferred to an idle callback so engine start-up (worker, ScrollTriggers, first fetches) does not
  // share a long task with hydration (TBT / INP).
  useEffect(() => {
    const start = () => {
      const params = new URLSearchParams(window.location.search);
      const report = detectTier(params.get("tier"));
      const failRate = Math.min(1, Math.max(0, Number(params.get("fail") ?? 0) || 0));
      setRt({
        tier: report.tier,
        reasons: report.reasons,
        failRate,
        debug: debug && params.get("debug") !== "0",
      });
      setTier(report.tier);
    };
    if (typeof window.requestIdleCallback === "function") {
      const id = window.requestIdleCallback(start, { timeout: 1500 });
      return () => window.cancelIdleCallback(id);
    }
    const t = window.setTimeout(start, 200);
    return () => window.clearTimeout(t);
  }, [debug]);

  useGSAP(
    () => {
      if (!rt || !rootRef.current) return;
      ScrollTrigger.config({ ignoreMobileResize: true });

      let engine: SequenceEngine | null = null;
      if (rt.tier !== "C" && canvasRef.current) {
        engine = createSequenceEngine({
          canvas: canvasRef.current,
          acts: acts.map((a) => a.act),
          tier: rt.tier,
          failRate: rt.failRate,
          onFirstDraw: () => setCanvasVisible(true),
          onActFailed: (id) => setFailedActs((prev) => (prev.includes(id) ? prev : [...prev, id])),
        });
        engine.onTierChange((t) => setTier(t));
        engineRef.current = engine;
      }

      let refreshes = 0;
      window.__seqStats = () =>
        engine
          ? { ...engine.getStats(), tierReasons: rt.reasons, stRefreshes: refreshes }
          : { tier: "C", tierReasons: rt.reasons, stRefreshes: refreshes };

      const triggers: { id: string; st: ScrollTrigger }[] = [];
      const sections = gsap.utils.toArray<HTMLElement>("[data-act]", rootRef.current);
      sections.forEach((section, i) => {
        const id = section.dataset.act!;
        const last = i === sections.length - 1;
        const st: ScrollTrigger.Vars = {
          trigger: section,
          start: "top top",
          // contiguous ranges: act N ends exactly where act N+1 starts; last act ends with the stage
          end: last ? "bottom bottom" : "bottom top",
          onToggle: (self) => {
            if (!self.isActive) return;
            engine?.setActiveAct(id);
            setActiveIdx(i);
          },
        };
        if (engine) {
          const proxy = { p: 0 };
          const tween = gsap.to(proxy, {
            p: 1,
            ease: "none",
            scrollTrigger: { ...st, scrub: 0.5 },
            onUpdate: () => engine.setTarget(id, proxy.p),
          });
          triggers.push({ id, st: tween.scrollTrigger! });
        } else {
          triggers.push({ id, st: ScrollTrigger.create(st) });
        }
      });

      // FIX-1: sections are sized in svh, but the browser keeps scrollY in px, so a viewport height
      // change (resize, rotation) would move the viewer within the story. Remember {act, progress}
      // before ScrollTrigger re-measures and jump (no animation) to the same story position after.
      // Address-bar show/hide on touch devices does not refresh (ignoreMobileResize) and does not
      // change svh anyway, so it never restores. One instant scrollTo per refresh — no scroll lock.
      let saved: { i: number; p: number } | null = null;
      const storyPosition = () => {
        const y = window.scrollY;
        for (let i = 0; i < triggers.length; i++) {
          const { start, end } = triggers[i]!.st;
          if (!(end > start)) return null; // not measured yet
          const last = i === triggers.length - 1;
          if (y >= start && (y < end || (last && y <= end)))
            return { i, p: (y - start) / (end - start) };
        }
        return null; // above or below the stage: px position is what the user expects
      };
      const onRefreshInit = () => {
        saved = storyPosition();
      };
      const onRefresh = () => {
        refreshes++;
        const pos = saved;
        saved = null;
        if (pos) {
          const { start, end } = triggers[pos.i]!.st;
          const y = Math.round(start + pos.p * (end - start));
          if (Math.abs(y - window.scrollY) > 1) {
            window.scrollTo({ top: y, behavior: "instant" });
            ScrollTrigger.update();
          }
        }
        // FIX-7: skip the 0.5 s scrub catch-up after a re-layout and hand the engine the frame that
        // matches the (restored) scroll position right away.
        for (const { id, st } of triggers) {
          st.getTween()?.progress(1);
          engine?.setTarget(id, st.progress);
        }
        const active = triggers.find(({ st }) => st.isActive);
        if (active) engine?.setActiveAct(active.id);
      };
      ScrollTrigger.addEventListener("refreshInit", onRefreshInit);
      ScrollTrigger.addEventListener("refresh", onRefresh);

      return () => {
        ScrollTrigger.removeEventListener("refreshInit", onRefreshInit);
        ScrollTrigger.removeEventListener("refresh", onRefresh);
        engine?.destroy();
        engineRef.current = null;
        delete window.__seqStats;
      };
    },
    { scope: rootRef, dependencies: [rt, acts] },
  );

  const getStats = useCallback(() => engineRef.current?.getStats() ?? null, []);

  const first = acts[0]?.act;
  const showAllPosters = tier === "C";

  return (
    <div ref={rootRef} className="relative">
      {/* Sticky scene: decoration only */}
      <div
        className="sticky top-0 h-svh w-full overflow-hidden"
        style={{ backgroundColor: first?.fallbackColor }}
        aria-hidden="true"
      >
        {acts.map(({ act }, i) => {
          const isFirst = i === 0;
          const failed = failedActs.includes(act.id);
          if (!isFirst && !showAllPosters && !failed) return null;
          // tier C: posters stack (all up to the active act visible) → clean crossfade both ways
          const visible = showAllPosters
            ? i <= activeIdx
            : isFirst
              ? !canvasVisible || (failed && activeIdx === 0)
              : failed && activeIdx === i;
          return (
            <picture key={act.id}>
              <source media="(orientation: portrait)" srcSet={act.variants.mobile.poster} />
              <img
                src={act.variants.desktop.poster}
                alt=""
                width={act.variants.desktop.width}
                height={act.variants.desktop.height}
                fetchPriority={isFirst ? "high" : "low"}
                loading={isFirst ? "eager" : "lazy"}
                decoding="async"
                className="absolute inset-0 h-full w-full object-cover transition-opacity duration-700 motion-reduce:transition-none"
                style={{
                  opacity: visible ? 1 : 0,
                  objectPosition: `${act.variants.desktop.focal.x * 100}% ${act.variants.desktop.focal.y * 100}%`,
                  zIndex: failed ? 2 : 0,
                }}
              />
            </picture>
          );
        })}
        {tier !== "C" && (
          <canvas
            ref={canvasRef}
            className="absolute inset-0 z-[1] h-full w-full transition-opacity duration-300"
            style={{ opacity: canvasVisible ? 1 : 0 }}
          />
        )}
        <div className="pointer-events-none absolute inset-0 z-[3] bg-gradient-to-r from-forest-950/70 via-forest-950/10 to-transparent" />
      </div>

      {/* Story sections: real content, in normal flow, over the sticky scene */}
      <div className="relative z-10 -mt-[100svh]">
        {acts.map(({ act, heightSvh, blocks }) => (
          <section
            key={act.id}
            data-act={act.id}
            aria-labelledby={`h-${act.id}`}
            className="relative"
            style={{ height: `${heightSvh}svh` }}
          >
            {blocks.map((b, j) => (
              <div
                key={j}
                className="absolute left-0 w-full px-5 sm:px-10"
                style={{ top: `${b.offsetSvh}svh` }}
              >
                <div className="max-w-md rounded-sm bg-forest-950/75 p-5 backdrop-blur-sm sm:p-7">
                  {b.label && (
                    <p className="text-xs font-semibold tracking-[0.14em] text-olive-400 uppercase">
                      {b.label}
                    </p>
                  )}
                  {j === 0 ? (
                    <h2
                      id={`h-${act.id}`}
                      className="mt-2 text-3xl leading-tight font-semibold sm:text-5xl"
                    >
                      {b.heading}
                    </h2>
                  ) : (
                    <h3 className="mt-2 text-2xl leading-tight font-semibold">{b.heading}</h3>
                  )}
                  <p className="mt-3 text-stone-300">{b.body}</p>
                  {act.isAI && <p className="mt-3 text-xs text-stone-300">Wizualizacja</p>}
                </div>
              </div>
            ))}
          </section>
        ))}
      </div>

      {rt?.debug && (
        <DebugPanel getStats={getStats} tier={tier} reasons={rt.reasons} failRate={rt.failRate} />
      )}
    </div>
  );
}
