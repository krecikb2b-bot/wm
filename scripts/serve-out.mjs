#!/usr/bin/env node
/**
 * Minimal static server for the `out/` export (npm run preview). No dependencies.
 * Usage: node scripts/serve-out.mjs [--port 4173]
 */
import { createServer } from "node:http";
import { createReadStream } from "node:fs";
import { stat } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..", "out");
const i = process.argv.indexOf("--port");
const PORT = Number(i >= 0 ? process.argv[i + 1] : process.env.PORT) || 4173;

const TYPES = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".webp": "image/webp",
  ".avif": "image/avif",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".svg": "image/svg+xml",
  ".ico": "image/x-icon",
  ".txt": "text/plain; charset=utf-8",
  ".woff2": "font/woff2",
};

async function resolveFile(urlPath) {
  const clean = path.normalize(decodeURIComponent(urlPath)).replace(/^([/\\])+/, "");
  const full = path.join(ROOT, clean);
  if (!full.startsWith(ROOT)) return null;
  const cands = [full, path.join(full, "index.html"), full + ".html"];
  // Next 16 segment prefetch asks for "__next.lab.__PAGE__.txt"; export writes "__next.lab/__PAGE__.txt".
  const base = path.basename(full);
  const seg = /^__next\.([^.]+)\.(.+\.txt)$/.exec(base);
  if (seg) cands.push(path.join(path.dirname(full), `__next.${seg[1]}`, seg[2].replace(/\.(?=[^.]*\.txt$|[^.]+\.)/g, "/")));
  for (const cand of cands) {
    try {
      const s = await stat(cand);
      if (s.isFile()) return { file: cand, size: s.size };
    } catch {
      /* try next */
    }
  }
  return null;
}

createServer(async (req, res) => {
  const url = new URL(req.url ?? "/", "http://localhost");
  const hit = await resolveFile(url.pathname);
  if (!hit) {
    const nf = await resolveFile("/404.html");
    res.writeHead(404, { "content-type": TYPES[".html"] });
    if (nf) createReadStream(nf.file).pipe(res);
    else res.end("404");
    return;
  }
  const ext = path.extname(hit.file).toLowerCase();
  const immutable = url.pathname.startsWith("/_next/static/") || url.pathname.startsWith("/seq/");
  res.writeHead(200, {
    "content-type": TYPES[ext] ?? "application/octet-stream",
    "content-length": hit.size,
    "cache-control": immutable ? "public, max-age=31536000, immutable" : "no-cache",
  });
  if (req.method === "HEAD") return res.end();
  createReadStream(hit.file).pipe(res);
}).listen(PORT, () => {
  console.log(`Serving ${ROOT} at http://localhost:${PORT}/  (lab: http://localhost:${PORT}/lab/)`);
});
