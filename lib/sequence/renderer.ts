import type { Focal } from "./types";

/**
 * Canvas 2D renderer (TECHNICAL_ARCHITECTURE §4.5).
 * - backing store = CSS size × min(devicePixelRatio, cap), never larger than what the source
 *   resolution can fill in cover mode (no pointless upscaling),
 * - cover-fit with a focal point (0..1) that stays as central as the crop allows,
 * - no interpolation between frames (low-power 30 fps must look right).
 */
export class CanvasRenderer {
  private ctx: CanvasRenderingContext2D;
  private cssW = 0;
  private cssH = 0;
  private srcW = 1600;
  private srcH = 900;
  lastDrawMs = 0;

  constructor(
    private canvas: HTMLCanvasElement,
    private dprCap: number,
  ) {
    const ctx = canvas.getContext("2d", { alpha: false, desynchronized: false });
    if (!ctx) throw new Error("Canvas 2D context unavailable");
    this.ctx = ctx;
  }

  setDprCap(cap: number): void {
    this.dprCap = cap;
  }

  setSource(w: number, h: number): boolean {
    if (w === this.srcW && h === this.srcH) return false;
    this.srcW = w;
    this.srcH = h;
    return this.resize();
  }

  /** Returns true when the backing store changed (canvas was cleared → caller must redraw). */
  resize(): boolean {
    const rect = this.canvas.getBoundingClientRect();
    this.cssW = Math.max(1, rect.width);
    this.cssH = Math.max(1, rect.height);
    const dpr = Math.min(window.devicePixelRatio || 1, this.dprCap);
    let w = this.cssW * dpr;
    let h = this.cssH * dpr;
    const cover = Math.max(w / this.srcW, h / this.srcH);
    if (cover > 1) {
      w /= cover;
      h /= cover;
    }
    const bw = Math.max(1, Math.round(w));
    const bh = Math.max(1, Math.round(h));
    if (bw === this.canvas.width && bh === this.canvas.height) return false;
    this.canvas.width = bw;
    this.canvas.height = bh;
    this.ctx.imageSmoothingEnabled = true;
    this.ctx.imageSmoothingQuality = "high";
    return true;
  }

  get backingSize(): string {
    return `${this.canvas.width}×${this.canvas.height} (css ${Math.round(this.cssW)}×${Math.round(this.cssH)})`;
  }

  draw(bitmap: ImageBitmap, focal: Focal): void {
    const t0 = performance.now();
    const bw = this.canvas.width;
    const bh = this.canvas.height;
    const iw = bitmap.width;
    const ih = bitmap.height;
    const s = Math.max(bw / iw, bh / ih);
    const sw = bw / s;
    const sh = bh / s;
    const sx = clamp(focal.x * iw - sw / 2, 0, iw - sw);
    const sy = clamp(focal.y * ih - sh / 2, 0, ih - sh);
    this.ctx.drawImage(bitmap, sx, sy, sw, sh, 0, 0, bw, bh);
    this.lastDrawMs = performance.now() - t0;
  }
}

function clamp(v: number, lo: number, hi: number): number {
  return v < lo ? lo : v > hi ? hi : v;
}
