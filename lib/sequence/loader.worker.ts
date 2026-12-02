/// <reference lib="webworker" />
/**
 * Loader worker (TECHNICAL_ARCHITECTURE §4.2–4.3):
 * fetch → Blob in L1 (LRU, byte budget) → createImageBitmap on demand → transfer to main thread.
 * Retries a failed fetch ×N (default 2) with back-off, then reports the failure.
 */
import type { FromWorker, ToWorker } from "./protocol";

declare const self: DedicatedWorkerGlobalScope;

let l1Budget = 48 * 1024 * 1024;
let retries = 2;
let generation = 0;

/** L1: url -> blob. Map keeps insertion order → LRU via delete+set on hit. */
const l1 = new Map<string, Blob>();
let l1Bytes = 0;
const inflight = new Map<string, Promise<Blob>>();

const post = (msg: FromWorker, transfer: Transferable[] = []) => self.postMessage(msg, transfer);

function touch(url: string, blob: Blob) {
  l1.delete(url);
  l1.set(url, blob);
}

function store(url: string, blob: Blob) {
  if (l1.has(url)) return;
  l1.set(url, blob);
  l1Bytes += blob.size;
  for (const [u, b] of l1) {
    if (l1Bytes <= l1Budget) break;
    if (u === url) continue;
    l1.delete(u);
    l1Bytes -= b.size;
    post({ type: "evicted", url: u, bytes: b.size });
  }
}

const sleep = (ms: number) => new Promise((r) => setTimeout(r, ms));

async function fetchBlob(url: string): Promise<Blob> {
  const hit = l1.get(url);
  if (hit) {
    touch(url, hit);
    return hit;
  }
  const pending = inflight.get(url);
  if (pending) return pending;

  const gen = generation;
  const p = (async () => {
    let lastErr = "";
    for (let attempt = 0; attempt <= retries; attempt++) {
      if (attempt > 0) await sleep(250 * attempt * attempt);
      const t0 = performance.now();
      try {
        const res = await fetch(url);
        if (!res.ok) {
          lastErr = `HTTP ${res.status}`;
          // 404/410 will not heal — do not hammer the server
          if (res.status === 404 || res.status === 410) break;
          continue;
        }
        const blob = await res.blob();
        if (gen === generation) {
          store(url, blob);
          post({ type: "fetched", url, bytes: blob.size, ms: performance.now() - t0 });
        }
        return blob;
      } catch (e) {
        lastErr = e instanceof Error ? e.message : String(e);
      }
    }
    throw new Error(lastErr || "fetch failed");
  })();
  inflight.set(url, p);
  try {
    return await p;
  } finally {
    inflight.delete(url);
  }
}

self.onmessage = async (ev: MessageEvent<ToWorker>) => {
  const msg = ev.data;
  switch (msg.type) {
    case "init":
      l1Budget = msg.l1BudgetBytes;
      retries = msg.retries;
      break;
    case "clear":
      generation++;
      l1.clear();
      l1Bytes = 0;
      break;
    case "prefetch":
      try {
        await fetchBlob(msg.url);
      } catch (e) {
        post({ type: "fetchFailed", url: msg.url, status: (e as Error).message });
      }
      break;
    case "decode": {
      let blob: Blob;
      try {
        blob = await fetchBlob(msg.url);
      } catch (e) {
        post({ type: "decodeFailed", key: msg.key, url: msg.url, status: (e as Error).message });
        break;
      }
      try {
        const t0 = performance.now();
        const bitmap = await createImageBitmap(blob);
        post(
          { type: "bitmap", key: msg.key, url: msg.url, bitmap, decodeMs: performance.now() - t0 },
          [bitmap],
        );
      } catch (e) {
        post({
          type: "decodeFailed",
          key: msg.key,
          url: msg.url,
          status: "decode: " + (e as Error).message,
        });
      }
      break;
    }
  }
};
