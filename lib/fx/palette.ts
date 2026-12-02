import { hex } from "./math";

/**
 * Palette derived from docs/CREATIVE_DIRECTION.md (forest-950 … ember-500) plus scene-only tones.
 * EDGE is the shared seam colour: every act fades its top and bottom edge into it, so the
 * hand-off between two stacked act backgrounds is always continuous (no hard cut).
 */
export const C = {
  forest950: hex("#0B110D"),
  forest900: hex("#121A15"),
  forest800: hex("#1C2820"),
  moss600: hex("#4E5B3A"),
  olive400: hex("#8A8F5C"),
  stone300: hex("#BDB5A6"),
  bone100: hex("#ECE8DF"),
  ember500: hex("#C8873A"),
  // scene tones
  mist: hex("#7F8C80"),
  mistWarm: hex("#B9A98A"),
  dawn: hex("#E7B978"),
  wood: hex("#7A4A26"),
  woodLight: hex("#C68A52"),
  woodDark: hex("#2A1A10"),
  spark: hex("#FFC27A"),
  soil: hex("#3A2A1C"),
  clay: hex("#6B4B30"),
  sand: hex("#9C8058"),
  dust: hex("#E2C79A"),
  survey: hex("#D9A55C"),
  leaf: hex("#3F5A2E"),
  leafLight: hex("#7E9A4A"),
  gold: hex("#E8C06A"),
  lawn: hex("#1D2A1A"),
  path: hex("#CFC4AE"),
  crown: hex("#2E4426"),
  crownLight: hex("#5E7A3C"),
  dusk0: hex("#070B14"),
  dusk1: hex("#14233A"),
  dusk2: hex("#3A4E6B"),
  lamp: hex("#FFB866"),
} as const;

export const EDGE = C.forest950;
