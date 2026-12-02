/**
 * L2: window of decoded ImageBitmaps (TECHNICAL_ARCHITECTURE §4.3).
 * Keyed by frame URL. Eviction = farthest from the current global position; evicted bitmaps are
 * `close()`d immediately so the GPU/CPU memory is returned (critical on iOS Safari).
 */
export type L2Entry = {
  bitmap: ImageBitmap;
  act: number;
  frame: number;
  /** global position = act offset + frame */
  pos: number;
  bytes: number;
};

export class BitmapCache {
  private map = new Map<string, L2Entry>();
  private bytes = 0;

  constructor(public max: number) {}

  get size(): number {
    return this.map.size;
  }
  get totalBytes(): number {
    return this.bytes;
  }
  has(key: string): boolean {
    return this.map.has(key);
  }
  get(key: string): L2Entry | undefined {
    return this.map.get(key);
  }

  set(key: string, entry: L2Entry): void {
    const old = this.map.get(key);
    if (old) {
      if (old.bitmap !== entry.bitmap) old.bitmap.close();
      this.bytes -= old.bytes;
    }
    this.map.set(key, entry);
    this.bytes += entry.bytes;
  }

  /** Remove without closing (caller takes ownership of the bitmap). */
  take(key: string): L2Entry | undefined {
    const e = this.map.get(key);
    if (e) {
      this.map.delete(key);
      this.bytes -= e.bytes;
    }
    return e;
  }

  delete(key: string, protectedBitmap?: ImageBitmap | null): void {
    const e = this.take(key);
    if (e && e.bitmap !== protectedBitmap) e.bitmap.close();
  }

  /** Evict entries farthest from `pos` until size <= max. Never evicts `protectedKey`. */
  trim(pos: number, protectedKey: string | null): void {
    while (this.map.size > this.max) {
      let worstKey: string | null = null;
      let worstDist = -1;
      for (const [k, e] of this.map) {
        if (k === protectedKey) continue;
        const d = Math.abs(e.pos - pos);
        if (d > worstDist) {
          worstDist = d;
          worstKey = k;
        }
      }
      if (worstKey === null) return;
      this.delete(worstKey);
    }
  }

  /** Close everything matching the predicate (except protected key). */
  dropWhere(pred: (e: L2Entry) => boolean, protectedKey: string | null): void {
    for (const [k, e] of [...this.map]) {
      if (k !== protectedKey && pred(e)) this.delete(k);
    }
  }

  clear(protectedKey: string | null): L2Entry | undefined {
    let kept: L2Entry | undefined;
    for (const [k, e] of this.map) {
      if (k === protectedKey) kept = e;
      else e.bitmap.close();
    }
    this.map.clear();
    this.bytes = 0;
    return kept;
  }

  entries(): IterableIterator<[string, L2Entry]> {
    return this.map.entries();
  }
}
