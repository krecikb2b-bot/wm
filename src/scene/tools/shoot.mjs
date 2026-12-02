#!/usr/bin/env node
// Zrzuty porównawcze etapów (początek, środek, koniec) na prawdziwym GPU w headless Chrome.
//
//   node src/scene/tools/shoot.mjs --url http://localhost:5181 --out _audyt/zrzuty/po --tag po
//   opcje: --sizes 1440x900,390x844   --page playground|site   --points 0,0.5,1.0,...   --measure
//
// Pliki: <out>/<tag>-<szer>x<wys>-<etap>-<a|b|c>.png (a = początek, b = środek, c = koniec), plus p0 = pierwszy kadr.
// --measure dopisuje czas klatki GPU (ms) do <out>/<tag>-pomiar.json.
import { mkdir, writeFile } from 'node:fs/promises';
import { join, resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';
import { launch, sleep } from './cdp.mjs';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '../../..');
const args = Object.fromEntries(
  process.argv.slice(2).reduce((acc, a, i, all) => (a.startsWith('--') ? [...acc, [a.slice(2), all[i + 1]?.startsWith('--') ? true : all[i + 1] ?? true]] : acc), []),
);
const base = (args.url || 'http://localhost:5181').replace(/\/$/, '');
const out = resolve(root, args.out || '_audyt/zrzuty');
const tag = args.tag || 'zrzut';
const sizes = String(args.sizes || '1440x900,390x844').split(',').map((s) => s.split('x').map(Number));
const STAGES = ['przed', 'sciany', 'sufit', 'podloga', 'lazienka', 'po'];
const pageUrl = args.page === 'site' ? `${base}/` : `${base}/src/scene/playground.html?clean${args.quality ? '&force&quality=' + args.quality : ''}`;
const only = args.stages ? String(args.stages).split(',') : STAGES;
const phases = { a: 0.12, b: 0.5, c: 0.999 };

await mkdir(out, { recursive: true });
const results = {};
for (const [w, h] of sizes) {
  const mobile = w < 768;
  const b = await launch({ width: w, height: h, gpu: !args.cpu });
  try {
    await b.viewport(w, h, 1, mobile);
    await b.goto(pageUrl);
    await b.waitFor('window.__sceneDebug || (window.__journey && !window.__journey.ok)', 90000);
    const ok = await b.evaluate('!!window.__sceneDebug');
    if (!ok) {
      console.log(`${w}x${h}: fallback`, await b.evaluate('window.__journey && window.__journey.reason'));
      continue;
    }
    const info = await b.evaluate('JSON.stringify(window.__sceneDebug.info ? window.__sceneDebug.info() : {})');
    console.log(`${w}x${h}`, info);
    await sleep(800);
    const shots = [['p0', 0]];
    STAGES.forEach((id, i) => {
      if (!only.includes(id)) return;
      for (const [ph, t] of Object.entries(phases)) shots.push([`${id}-${ph}`, i + t]);
    });
    for (const [name, P] of shots) {
      await b.evaluate(`window.__sceneDebug.goto(${P})`);
      await b.waitFor(`Math.abs(window.__sceneDebug.p - ${P}) < 0.002`, 15000).catch(() => {});
      await sleep(450);
      const png = await b.screenshot();
      await writeFile(join(out, `${tag}-${w}x${h}-${name}.png`), png);
    }
    if (args.measure) {
      const m = await b.evaluate('window.__sceneDebug.measure ? window.__sceneDebug.measure() : null');
      results[`${w}x${h}`] = { info: JSON.parse(info), ms: m };
      console.log(`${w}x${h} klatka GPU:`, m);
    }
    const errs = b.logs.filter((l) => /error|exception/i.test(l));
    if (errs.length) console.log('Konsola:', errs.slice(0, 10).join('\n'));
  } finally {
    await b.close();
  }
}
if (args.measure) await writeFile(join(out, `${tag}-pomiar.json`), JSON.stringify(results, null, 2));
console.log('gotowe →', out);
