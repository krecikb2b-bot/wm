import type { SceneFactory } from "../types";
import { buildScene } from "./build";
import { cutScene } from "./cut";
import { duskScene } from "./dusk";
import { earthScene } from "./earth";
import { forestScene } from "./forest";
import { greenScene } from "./green";
import { parkScene } from "./park";

/**
 * Act id -> procedural scene. Keys mirror ACTS in components/visual/index.tsx.
 * TODO(seq): when public/seq/manifest.json lists a real frame sequence for an act, the act can
 * switch to the image-sequence engine (lib/sequence) — integration intentionally not done here.
 */
export const SCENES: Record<string, SceneFactory> = {
  "01-forest": forestScene,
  "02-cut": cutScene,
  "03-earth": earthScene,
  "04-build": buildScene,
  "05-green": greenScene,
  "06-park": parkScene,
  "07-contact": duskScene,
};

/** CSS fallback (SSR / before first canvas frame / no canvas). Matches each scene's mid-act tone. */
export const FALLBACK_BG: Record<string, string> = {
  "01-forest": "linear-gradient(180deg,#0B110D 0%,#3d463f 45%,#121A15 100%)",
  "02-cut": "linear-gradient(180deg,#0B110D 0%,#3a2516 55%,#0B110D 100%)",
  "03-earth": "linear-gradient(180deg,#0B110D 0%,#6e5a44 46%,#2a1f15 60%,#0B110D 100%)",
  "04-build": "linear-gradient(180deg,#0B110D 0%,#22201a 36%,#1b1d16 37%,#0B110D 100%)",
  "05-green": "linear-gradient(180deg,#0B110D 0%,#253320 50%,#0B110D 100%)",
  "06-park": "linear-gradient(180deg,#0B110D 0%,#1D2A1A 50%,#0B110D 100%)",
  "07-contact": "linear-gradient(180deg,#0B110D 0%,#1b2b44 50%,#070B14 100%)",
};
