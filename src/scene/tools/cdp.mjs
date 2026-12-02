// Wspólny pomocnik narzędzi sceny: uruchamia headless Chrome/Edge i daje proste API przez DevTools Protocol.
//   const b = await launch({ width, height, gpu: true });
//   await b.goto(url); await b.waitFor('window.__ready'); const v = await b.evaluate('1+1'); await b.close();
import { spawn } from 'node:child_process';
import { mkdtemp, rm } from 'node:fs/promises';
import { existsSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

export const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

export function findBrowser(explicit) {
  const c = [
    explicit,
    process.env.CHROME_PATH,
    'C:/Program Files/Google/Chrome/Application/chrome.exe',
    'C:/Program Files (x86)/Google/Chrome/Application/chrome.exe',
    'C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe',
    'C:/Program Files/Microsoft/Edge/Application/msedge.exe',
    '/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',
    '/usr/bin/google-chrome',
    '/usr/bin/chromium',
  ].filter(Boolean);
  const p = c.find((x) => existsSync(x));
  if (!p) throw new Error('Nie znaleziono Chrome ani Edge. Podaj --browser <ścieżka>.');
  return p;
}

/**
 * gpu: true → prawdziwe GPU (ANGLE/D3D11 na Windows), false → SwiftShader (CPU, wolno, ale wszędzie).
 */
export async function launch({ width = 1440, height = 900, gpu = true, browser } = {}) {
  const profile = await mkdtemp(join(tmpdir(), 'scene-cdp-'));
  const port = 9300 + Math.floor(Math.random() * 500);
  const flags = gpu
    ? ['--use-angle=' + (process.platform === 'win32' ? 'd3d11' : 'default'), '--enable-gpu', '--ignore-gpu-blocklist', '--enable-webgl', '--disable-gpu-sandbox']
    : ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist'];
  const proc = spawn(
    findBrowser(browser),
    [
      '--headless=new',
      `--remote-debugging-port=${port}`,
      `--user-data-dir=${profile}`,
      ...flags,
      '--disable-gpu-vsync',
      '--disable-frame-rate-limit',
      '--hide-scrollbars',
      '--no-first-run',
      '--no-default-browser-check',
      `--window-size=${width},${height}`,
      'about:blank',
    ],
    { stdio: 'ignore' },
  );

  let targets;
  for (let i = 0; i < 60 && !targets; i++) {
    await sleep(200);
    targets = await fetch(`http://127.0.0.1:${port}/json/list`).then((r) => r.json()).catch(() => null);
  }
  const page = targets?.find((t) => t.type === 'page');
  if (!page) {
    proc.kill();
    throw new Error('Przeglądarka nie wystartowała z portem DevTools.');
  }
  const ws = new WebSocket(page.webSocketDebuggerUrl);
  await new Promise((r, j) => ((ws.onopen = r), (ws.onerror = j)));
  let id = 0;
  const pending = new Map();
  const logs = [];
  ws.onmessage = (e) => {
    const m = JSON.parse(e.data);
    if (m.id && pending.has(m.id)) {
      pending.get(m.id)(m);
      pending.delete(m.id);
    } else if (m.method === 'Runtime.consoleAPICalled') {
      logs.push(`[${m.params.type}] ` + m.params.args.map((a) => a.value ?? a.description ?? '').join(' '));
    } else if (m.method === 'Runtime.exceptionThrown') {
      logs.push('[exception] ' + (m.params.exceptionDetails?.exception?.description || m.params.exceptionDetails?.text));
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
  await send('Runtime.enable');

  const api = {
    send,
    evaluate,
    logs,
    async viewport(w, h, dpr = 1, mobile = false) {
      await send('Emulation.setDeviceMetricsOverride', { width: w, height: h, deviceScaleFactor: dpr, mobile, screenWidth: w, screenHeight: h });
      if (mobile) await send('Emulation.setTouchEmulationEnabled', { enabled: true, maxTouchPoints: 5 });
    },
    async goto(url) {
      await send('Page.navigate', { url });
    },
    async waitFor(expr, timeout = 60000) {
      const t0 = Date.now();
      while (Date.now() - t0 < timeout) {
        const ok = await evaluate(`!!(${expr})`).catch(() => false);
        if (ok) return true;
        await sleep(150);
      }
      throw new Error(`Timeout: ${expr}`);
    },
    async screenshot({ format = 'png', quality } = {}) {
      const r = await send('Page.captureScreenshot', { format, quality, captureBeyondViewport: false });
      return Buffer.from(r.result.data, 'base64');
    },
    async close() {
      ws.close();
      proc.kill();
      await sleep(300);
      await rm(profile, { recursive: true, force: true }).catch(() => {});
    },
  };
  return api;
}
