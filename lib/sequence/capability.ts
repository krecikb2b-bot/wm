import type { Tier, Variant } from "./types";

type NavigatorExtras = Navigator & {
  deviceMemory?: number;
  connection?: { saveData?: boolean; effectiveType?: string };
};

export type CapabilityReport = { tier: Tier; reasons: string[] };

/**
 * TECHNICAL_ARCHITECTURE §4.1.
 * C: prefers-reduced-motion, saveData, deviceMemory <= 2, no createImageBitmap / Worker / OffscreenCanvas-free env.
 * B: deviceMemory <= 4, hardwareConcurrency <= 4, slow connection (2g/3g).
 * A: everything else.
 */
export function detectTier(override?: string | null): CapabilityReport {
  if (override === "A" || override === "B" || override === "C") {
    return { tier: override, reasons: [`forced by ?tier=${override}`] };
  }
  const reasons: string[] = [];
  if (typeof window === "undefined") return { tier: "C", reasons: ["ssr"] };
  const nav = navigator as NavigatorExtras;

  if (window.matchMedia?.("(prefers-reduced-motion: reduce)").matches)
    reasons.push("prefers-reduced-motion");
  if (nav.connection?.saveData) reasons.push("saveData");
  if (typeof nav.deviceMemory === "number" && nav.deviceMemory <= 2)
    reasons.push(`deviceMemory=${nav.deviceMemory}`);
  if (typeof createImageBitmap !== "function") reasons.push("no createImageBitmap");
  if (typeof Worker !== "function") reasons.push("no Worker");
  if (reasons.length) return { tier: "C", reasons };

  if (typeof nav.deviceMemory === "number" && nav.deviceMemory <= 4)
    reasons.push(`deviceMemory=${nav.deviceMemory}`);
  if (typeof nav.hardwareConcurrency === "number" && nav.hardwareConcurrency <= 4)
    reasons.push(`cores=${nav.hardwareConcurrency}`);
  const et = nav.connection?.effectiveType;
  if (et === "slow-2g" || et === "2g" || et === "3g") reasons.push(`net=${et}`);
  if (reasons.length) return { tier: "B", reasons };

  return { tier: "A", reasons: ["default"] };
}

/** Portrait viewport → mobile (9:16) frames, landscape → desktop (16:9). */
export function detectVariant(): Variant {
  if (typeof window === "undefined") return "desktop";
  return window.innerHeight > window.innerWidth ? "mobile" : "desktop";
}
