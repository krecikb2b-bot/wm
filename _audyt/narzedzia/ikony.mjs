#!/usr/bin/env node
// Ikony strony z logo „ŁP” (sesja 2): public/icons/apple-touch-icon.png (180), icon-192.png, icon-512.png,
// icon-maskable-512.png i public/favicon-32.png. Rysuje headless Chrome z krojem Figtree (Google Fonts).
//   node _audyt/narzedzia/ikony.mjs
import { spawn } from 'node:child_process';
import { mkdir, writeFile, mkdtemp, rm } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const root = resolve(import.meta.dirname, '../..');
const browserPath = ['C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find(existsSync);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

// rozmiar, zaokrąglenie (0 = pełny kwadrat, iOS i Android same przycinają), skala znaku, plik
const ICONS = [
  [180, 0, 1, 'icons/apple-touch-icon.png'],
  [192, 0.22, 1, 'icons/icon-192.png'],
  [512, 0.22, 1, 'icons/icon-512.png'],
  [512, 0, 0.78, 'icons/icon-maskable-512.png'],
  [32, 0.2, 1.05, 'favicon-32.png'],
];

const html = (size, radius, scale) => `<!doctype html><html><head>
<link rel="stylesheet" href="https://fonts.googleapis.com/css2?family=Figtree:wght@700&display=block">
<style>html,body{margin:0;background:transparent}
.m{width:${size}px;height:${size}px;border-radius:${radius * size}px;background:#2f5d4a;display:grid;place-items:center;
color:#fff;font:700 ${Math.round(size * 0.44 * scale)}px/1 Figtree,sans-serif;letter-spacing:-0.03em;
background-image:radial-gradient(120% 90% at 30% 15%, rgba(255,255,255,.12), rgba(255,255,255,0) 60%)}
.m span{transform:translateY(${size * 0.02}px)}</style></head>
<body><div class="m"><span>ŁP</span></div></body></html>`;

const profile = await mkdtemp(join(tmpdir(), 'qa-icons-'));
const port = 9700 + Math.floor(Math.random() * 90);
const br = spawn(browserPath, ['--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`, '--no-first-run', '--window-size=600,600', 'about:blank'], { stdio: 'ignore' });
try {
  let targets;
  for (let i = 0; i < 60 && !targets; i++) {
    await sleep(200);
    targets = await fetch(`http://127.0.0.1:${port}/json/list`).then((r) => r.json()).catch(() => null);
  }
  const ws = new WebSocket(targets.find((t) => t.type === 'page').webSocketDebuggerUrl);
  await new Promise((r) => (ws.onopen = r));
  let id = 0;
  const pending = new Map();
  ws.onmessage = (e) => {
    const m = JSON.parse(e.data);
    if (m.id && pending.has(m.id)) pending.get(m.id)(m), pending.delete(m.id);
  };
  const send = (method, params = {}) => new Promise((r) => { const i = ++id; pending.set(i, r); ws.send(JSON.stringify({ id: i, method, params })); });
  await send('Page.enable');
  await send('Emulation.setDefaultBackgroundColorOverride', { color: { r: 0, g: 0, b: 0, a: 0 } });
  const { result: { frameTree } } = await send('Page.getFrameTree');
  for (const [size, radius, scale, file] of ICONS) {
    await send('Page.setDocumentContent', { frameId: frameTree.frame.id, html: html(size, radius, scale) });
    await send('Runtime.evaluate', { expression: 'document.fonts.ready.then(() => document.fonts.load("700 40px Figtree"))', awaitPromise: true });
    await sleep(400);
    const r = await send('Page.captureScreenshot', { format: 'png', clip: { x: 0, y: 0, width: size, height: size, scale: 1 } });
    const out = join(root, 'public', file);
    await mkdir(join(out, '..'), { recursive: true });
    await writeFile(out, Buffer.from(r.result.data, 'base64'));
    console.log(file);
  }
  ws.close();
} finally {
  br.kill();
  await sleep(300);
  await rm(profile, { recursive: true, force: true }).catch(() => {});
}
