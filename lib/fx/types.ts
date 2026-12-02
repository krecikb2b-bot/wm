export interface SceneEnv {
  /** css px of the drawing surface */
  w: number;
  h: number;
  /** effective device pixel ratio (capped: 2 desktop, 1.5 mobile) */
  dpr: number;
  /** narrow / coarse pointer viewport -> mobile art direction (fewer particles, tighter framing) */
  mobile: boolean;
  /** low-end hint (few cores / save-data) -> further reduced particle counts */
  low: boolean;
}

export interface Scene {
  /** (re)build pre-rendered layers. Called on mount and on every size change. */
  resize(env: SceneEnv): void;
  /**
   * Draw one frame. ctx is already scaled to css px.
   * @param p  scroll progress of the act section 0..1 (scrubbed, reversible)
   * @param t  ambient time in seconds (frozen for reduced motion)
   * @param dt frame delta in seconds (clamped)
   */
  draw(ctx: CanvasRenderingContext2D, p: number, t: number, dt: number): void;
}

export type SceneFactory = () => Scene;

/** Particle budget helper: desktop / mobile / low-end. */
export function budget(env: SceneEnv, desktop: number) {
  const k = env.low ? 0.3 : env.mobile ? 0.45 : 1;
  return Math.max(8, Math.round(desktop * k));
}
