#!/usr/bin/env node
// Renderuje statyczne kadry etapów do public/fallback/<id>.webp przez headless Chrome lub Edge.
//
//   node src/scene/tools/render-fallback.mjs                 # sam uruchamia serwer Vite
//   node src/scene/tools/render-fallback.mjs --url http://localhost:5173   # użyj działającego serwera
//   opcje: --width 1280 --height 800 --max-kb 150 --browser "C:\\...\\chrome.exe"
//
// Kadr każdego etapu ustawia `still` w src/scene/stages.js.
import { spawn } from 'node:child_process';
import { mkdir, writeFile, mkdtemp, rm } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../../..');
const args = Object.fromEntries(
  process.argv.slice(2).reduce((acc, a, i, all) => (a.startsWith('--') ? [...acc, [a.slice(2), all[i + 1]]] : acc), []),
);
const width = +(args.width || 1280);
const height = +(args.height || 800);
const maxKb = +(args['max-kb'] || 150);

const CANDIDATES = [
  args.browser,
  process.env.CHROME_PATH,
  'C:/Program Files/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
  'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
  'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
  '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
  '/usr/bin/google-chrome',
  '/usr/bin/chromium',
].filter(Boolean);
const browserPath = CANDIDATES.find((p) => existsSync(p));
if (!browserPath) throw new Error('Nie znaleziono Chrome ani Edge. Podaj --browser <ścieżka>.');

let server = null;
let base = args.url;
if (!base) {
  const { createServer } = await import('vite');
  server = await createServer({ root, server: { port: 0, strictPort: false }, logLevel: 'error' });
  await server.listen();
  base = server.resolvedUrls.local[0].replace(/\/$/, '');
}
const pageUrl = `${base.replace(/\/$/, '')}/src/scene/playground.html?stills`;

const profile = await mkdtemp(join(tmpdir(), 'scene-stills-'));
const port = 9300 + Math.floor(Math.random() * 500);
const browser = spawn(
  browserPath,
  [
    '--headless=new',
    `--remote-debugging-port=${port}`,
    `--user-data-dir=${profile}`,
    '--use-angle=swiftshader',
    '--enable-unsafe-swiftshader',
    '--ignore-gpu-blocklist',
    '--no-first-run',
    '--no-default-browser-check',
    `--window-size=${width},${height}`,
    'about:blank',
  ],
  { stdio: 'ignore' },
);

const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
async function cleanup() {
  browser.kill();
  await sleep(300);
  await rm(profile, { recursive: true, force: true }).catch(() => {});
  if (server) await server.close();
}

try {
  let targets;
  for (let i = 0; i < 50 && !targets; i++) {
    await sleep(200);
    targets = await fetch(`http://127.0.0.1:${port}/json/list`).then((r) => r.json()).catch(() => null);
  }
  const page = targets?.find((t) => t.type === 'page');
  if (!page) throw new Error('Przeglądarka nie wystartowała z portem DevTools.');

  const ws = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((r, j) => ((ws.onopen = r), (ws.onerror = j)));
  let id = 0;
  const pending = new Map();
  ws.onmessage = (e) => {
    const m = JSON.parse(e.data);
    if (m.id && pending.has(m.id)) {
      pending.get(m.id)(m);
      pending.delete(m.id);
    }
  };
  const send = (method, params = {}) =>
    new Promise((r) => {
      const i = ++id;
      pending.set(i, r);
      ws.send(JSON.stringify({ id: i, method, params }));
    });
  const evaluate = async (expression) => {
    const res = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
    if (res.result?.exceptionDetails) throw new Error(res.result.exceptionDetails.exception?.description || 'błąd w stronie');
    return res.result?.result?.value;
  };

  await send('Page.enable');
  await send('Page.navigate', { url: pageUrl });
  let ready = false;
  for (let i = 0; i < 150 && !ready; i++) {
    await sleep(200);
    ready = await evaluate('!!window.__stillsReady').catch(() => false);
  }
  if (!ready) throw new Error(`Strona ${pageUrl} nie udostępniła __renderStills.`);

  const json = await evaluate(`__renderStills({ width: ${width}, height: ${height}, maxBytes: ${maxKb * 1024} }).then(JSON.stringify)`);
  const stills = JSON.parse(json);
  const outDir = join(root, 'public', 'fallback');
  await mkdir(outDir, { recursive: true });
  for (const [stage, dataUrl] of Object.entries(stills)) {
    const buf = Buffer.from(dataUrl.split(',')[1], 'base64');
    if (buf.subarray(8, 12).toString() !== 'WEBP') throw new Error(`${stage}: przeglądarka nie zwróciła webp`);
    await writeFile(join(outDir, `${stage}.webp`), buf);
    console.log(`${stage}.webp  ${(buf.length / 1024).toFixed(1)} KB`);
  }
  ws.close();
} finally {
  await cleanup();
}
