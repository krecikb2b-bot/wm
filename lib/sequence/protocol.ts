/** Main thread <-> loader.worker message protocol. */
export type ToWorker =
  | { type: "init"; l1BudgetBytes: number; retries: number }
  /** Fetch into L1 (blob) only — progressive prefetch. */
  | { type: "prefetch"; url: string }
  /** Ensure blob in L1 (fetch if needed), decode with createImageBitmap and transfer back. */
  | { type: "decode"; key: string; url: string }
  /** Drop every blob (variant change). */
  | { type: "clear" };

export type FromWorker =
  | { type: "fetched"; url: string; bytes: number; ms: number }
  | { type: "evicted"; url: string; bytes: number }
  | { type: "bitmap"; key: string; url: string; bitmap: ImageBitmap; decodeMs: number }
  | { type: "fetchFailed"; url: string; status: string }
  | { type: "decodeFailed"; key: string; url: string; status: string };
