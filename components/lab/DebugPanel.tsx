"use client";

import { useEffect, useState } from "react";
import type { EngineStats, Tier } from "@/lib/sequence/types";

type Props = {
  getStats: () => EngineStats | null;
  tier: Tier | null;
  reasons: string[];
  failRate: number;
};

/** /lab debug overlay — polls engine stats at 4 Hz (never on the scroll path). */
export function DebugPanel({ getStats, tier, reasons, failRate }: Props) {
  const [s, setS] = useState<EngineStats | null>(null);
  const [open, setOpen] = useState(true);

  useEffect(() => {
    const id = window.setInterval(() => setS(getStats()), 250);
    return () => window.clearInterval(id);
  }, [getStats]);

  const rows: [string, string][] = s
    ? [
        [
          "tier",
          `${s.tier}${s.tierDowngrades ? ` (↓${s.tierDowngrades})` : ""}${s.tierUpgrades ? ` (↑${s.tierUpgrades})` : ""}`,
        ],
        ["variant", s.variant],
        ["act", s.activeAct],
        ["frame target", `${s.targetFrame} / ${s.frameCount - 1}`],
        ["frame drawn", `${s.drawnFrame} (${s.drawnAct})`],
        ["L1 blobs", `${s.l1Count} · ${s.l1MiB} MiB`],
        ["L2 bitmaps", `${s.l2Count}/${s.l2Max} · ${s.l2MiB} MiB`],
        ["in flight", `decode ${s.inflightDecode} · fetch ${s.inflightFetch}`],
        [
          "failed",
          `${s.failedFrames}${s.failedActs.length ? ` · acts: ${s.failedActs.join(",")}` : ""}`,
        ],
        ["draws", `${s.draws} · stale ${s.staleDraws} (max Δ${s.maxStaleDistance})`],
        ["p75 frame", `${s.p75FrameMs} ms (limit ${s.frameLimitMs}, rAF ${s.rafBaselineMs})`],
        ["p75 draw", `${s.p75DrawMs} ms`],
        ["p75 decode", `${s.p75DecodeMs} ms`],
        ["canvas", s.canvasPx],
      ]
    : [["tier", tier ?? "…"]];

  return (
    <aside
      aria-label="Panel diagnostyczny silnika"
      className="fixed top-2 right-2 z-50 max-w-[min(20rem,calc(100vw-1rem))] rounded-sm bg-black/80 p-2 font-mono text-[11px] leading-snug text-bone-100"
    >
      <button
        type="button"
        onClick={() => setOpen((o) => !o)}
        className="w-full text-left font-semibold text-ember-500"
        aria-expanded={open}
      >
        debug {open ? "▾" : "▸"}
      </button>
      {open && (
        <dl id="seq-debug" className="mt-1 grid grid-cols-[auto_1fr] gap-x-2">
          {rows.map(([k, v]) => (
            <div key={k} className="contents">
              <dt className="text-stone-300">{k}</dt>
              <dd data-k={k}>{v}</dd>
            </div>
          ))}
          <dt className="text-stone-300">why</dt>
          <dd>{reasons.join(", ") || "-"}</dd>
          {failRate > 0 && (
            <>
              <dt className="text-stone-300">fail sim</dt>
              <dd>{Math.round(failRate * 100)}%</dd>
            </>
          )}
        </dl>
      )}
    </aside>
  );
}
