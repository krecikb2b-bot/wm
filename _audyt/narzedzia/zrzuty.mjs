#!/usr/bin/env node
// Zrzuty kontrolne strony (sesja 2, QA): każdy etap podróży w kilku rozmiarach ekranu.
//
//   node _audyt/narzedzia/zrzuty.mjs --url http://localhost:5181 --out _audyt/zrzuty/2026-12-01-przed
//   opcje: --sizes 1440x900,1024x768,390x844  --points 0.15,1.5,2.5,...  --extra 1 (sekcje po podróży)
//          --gpu 0 (wymusza programowy GL → strona pokaże fallback)
//
// Headless Chrome z prawdziwym GPU (ANGLE d3d11). Przewija przez window.__sceneDebug.goto(P) (tryb dev),
// a bez sceny liczy pozycję sam z sekcji [data-stage].
import { spawn } from 'node:child_process';
import { mkdir, writeFile, mkdtemp, rm } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, resolve } from 'node:path';

const args = Object.fromEntries(
  process.argv.slice(2).reduce((acc, a, i, all) => (a.startsWith('--') ? [...acc, [a.slice(2), all[i + 1]]] : acc), []),
);
const base = (args.url || 'http://localhost:5181').replace(/\/$/, '');
const page = args.page || '/';
const out = resolve(args.out || '_audyt/zrzuty/teraz');
const sizes = (args.sizes || '1440x900,1024x768,390x844').split(',').map((s) => s.split('x').map(Number));
// środek etapu i jego koniec; 0.02 = pierwszy kadr strony
const points = (args.points || '0.02,0.5,1.3,1.75,2.3,2.85,3.3,3.85,4.3,4.85,5.4,5.97').split(',').map(Number);
const extra = args.extra !== '0';
const gpu = args.gpu !== '0';
const names = ['przed', 'sciany', 'sufit', 'podloga', 'lazienka', 'po'];

const browserPath = [args.browser, 'C:/Program Files/Google/Chrome/Application/chrome.exe', 'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe'].find(
  (p) => p && existsSync(p),
);
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function run([w, h]) {
  const mobile = w < 640;
  const profile = await mkdtemp(join(tmpdir(), 'qa-shots-'));
  const port = 9800 + Math.floor(Math.random() * 400);
  const flags = gpu
    ? ['--use-angle=d3d11', '--enable-gpu', '--ignore-gpu-blocklist', '--enable-unsafe-webgpu']
    : ['--use-angle=swiftshader', '--enable-unsafe-swiftshader'];
  const br = spawn(
    browserPath,
    ['--headless=new', `--remote-debugging-port=${port}`, `--user-data-dir=${profile}`, ...flags, '--no-first-run', '--hide-scrollbars', `--window-size=${w},${h}`, 'about:blank'],
    { stdio: 'ignore' },
  );
  const log = [];
  try {
    let targets;
    for (let i = 0; i < 60 && !targets; i++) {
      await sleep(200);
      targets = await fetch(`http://127.0.0.1:${port}/json/list`).then((r) => r.json()).catch(() => null);
    }
    const t = targets.find((x) => x.type === 'page');
    const ws = new WebSocket(t.webSocketDebuggerUrl);
    await new Promise((r, j) => ((ws.onopen = r), (ws.onerror = j)));
    let id = 0;
    const pending = new Map();
    ws.onmessage = (e) => {
      const m = JSON.parse(e.data);
      if (m.id && pending.has(m.id)) {
        pending.get(m.id)(m);
        pending.delete(m.id);
      } else if (m.method === 'Runtime.consoleAPICalled' && /error|warn/.test(m.params.type)) {
        log.push(`[${m.params.type}] ` + m.params.args.map((a) => a.value ?? a.description ?? '').join(' '));
      } else if (m.method === 'Runtime.exceptionThrown') {
        log.push('[exception] ' + (m.params.exceptionDetails.exception?.description || m.params.exceptionDetails.text));
      } else if (m.method === 'Log.entryAdded' && m.params.entry.level === 'error') {
        log.push('[log] ' + m.params.entry.text + ' ' + (m.params.entry.url || ''));
      }
    };
    const send = (method, params = {}) =>
      new Promise((r) => {
        const i = ++id;
        pending.set(i, r);
        ws.send(JSON.stringify({ id: i, method, params }));
      });
    const ev = async (expression) => {
      const res = await send('Runtime.evaluate', { expression, awaitPromise: true, returnByValue: true });
      return res.result?.result?.value;
    };
    await send('Page.enable');
    await send('Runtime.enable');
    await send('Log.enable');
    await send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: mobile ? 2 : 1, mobile });
    if (mobile) await send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
    await send('Page.navigate', { url: base + page });
    // czekamy na scenę albo fallback
    let state = '';
    for (let i = 0; i < 120; i++) {
      await sleep(250);
      state = await ev(`document.documentElement.classList.contains('has-3d') ? '3d' : document.documentElement.classList.contains('no-3d') ? 'fallback' : ''`);
      if (state) break;
    }
    await sleep(1500);
    const renderer = await ev(`(() => { const r = window.__sceneDebug?.renderer; if (!r) return ''; const gl = r.getContext(); const d = gl.getExtension('WEBGL_debug_renderer_info'); return d ? gl.getParameter(d.UNMASKED_RENDERER_WEBGL) : '' })()`);
    const dir = join(out, `${w}x${h}`);
    await mkdir(dir, { recursive: true });
    const shot = async (name) => {
      const r = await send('Page.captureScreenshot', { format: 'jpeg', quality: 82 });
      await writeFile(join(dir, name + '.jpg'), Buffer.from(r.result.data, 'base64'));
    };
    for (const P of points) {
      await ev(`(() => {
        const P = ${P};
        if (window.__sceneDebug) { window.__sceneDebug.goto(P); return; }
        const secs = [...document.querySelectorAll('[data-stage]')];
        const i = Math.min(secs.length - 1, Math.floor(P));
        const s = secs[i]; const top = s.getBoundingClientRect().top + scrollY;
        const st = i === 0 ? top : top - innerHeight / 2; const en = top + s.offsetHeight - innerHeight / 2;
        scrollTo(0, Math.max(0, st + (en - st) * (P - i)));
      })()`);
      await sleep(P < 0.1 ? 400 : 2200);
      const i = Math.min(5, Math.floor(P));
      await shot(`${String(P.toFixed(2)).replace('.', '_')}-${names[i]}`);
    }
    if (extra) {
      for (const sel of ['#przebieg', '#sprzet', '#obszar', '#pytania', '#kontakt']) {
        await ev(`(() => { const el = document.querySelector('${sel}'); if (!el) return; const y = el.getBoundingClientRect().top + scrollY - (parseFloat(getComputedStyle(document.documentElement).getPropertyValue('--nav')) || 64); window.__lenis ? window.__lenis.scrollTo(y, { immediate: true }) : scrollTo(0, y); })()`);
        await sleep(900);
        await shot('z-' + sel.slice(1));
      }
    }
    const metrics = await ev(`JSON.stringify({ state: document.documentElement.className, sh: document.documentElement.scrollHeight })`);
    ws.close();
    return { size: `${w}x${h}`, state, renderer, metrics, log };
  } finally {
    br.kill();
    await sleep(300);
    await rm(profile, { recursive: true, force: true }).catch(() => {});
  }
}

const report = [];
for (const s of sizes) report.push(await run(s));
await writeFile(join(out, 'raport.json'), JSON.stringify(report, null, 2));
for (const r of report) console.log(r.size, r.state, r.renderer, r.log.length ? '\n  ' + r.log.join('\n  ') : '');
