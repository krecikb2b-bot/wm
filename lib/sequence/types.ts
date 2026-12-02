/** Contract with AGENT 02 — mirrors public/seq/manifest.json (TECHNICAL_ARCHITECTURE §3). */
export type Variant = "desktop" | "mobile";
export type Tier = "A" | "B" | "C";

export type ProductionActId =
  "01-forest" | "02-cut" | "03-earth" | "04-build" | "05-green" | "06-park" | "07-contact";
/** Test acts (`test-*`) are allowed by the generator; real acts use ProductionActId. */
export type ActId = ProductionActId | `test-${string}`;

export type Focal = { x: number; y: number };

export type VariantInfo = {
  /** e.g. "/seq/02-cut/desktop/02-cut_{0000}.webp" — `{0000}` = 0-based, zero-padded index */
  urlPattern: string;
  width: number;
  height: number;
  poster: string;
  focal: Focal;
  bytesTotal: number;
};

export type ActManifest = {
  id: ActId;
  frameCount: number;
  fallbackColor: string;
  isAI: boolean;
  variants: Record<Variant, VariantInfo>;
};

export type SequenceManifest = {
  version: 1;
  generatedAt?: string;
  acts: ActManifest[];
};

export type EngineStats = {
  tier: Tier;
  variant: Variant;
  activeAct: string;
  targetFrame: number;
  drawnFrame: number;
  drawnAct: string;
  frameCount: number;
  l1Count: number;
  l1MiB: number;
  l2Count: number;
  l2Max: number;
  l2MiB: number;
  inflightDecode: number;
  inflightFetch: number;
  failedFrames: number;
  failedActs: string[];
  draws: number;
  staleDraws: number;
  maxStaleDistance: number;
  p75FrameMs: number;
  p75DrawMs: number;
  p75DecodeMs: number;
  canvasPx: string;
  tierDowngrades: number;
  /** runtime B → A recoveries (FIX-3, max 1 per session) */
  tierUpgrades: number;
  /** idle rAF interval baseline used by the tier rule (FIX-3) */
  rafBaselineMs: number;
  /** p75 frame interval limit = 1.9 × baseline */
  frameLimitMs: number;
  /** number of 2 s scroll windows judged by the tier rule */
  perfWindows: number;
};
