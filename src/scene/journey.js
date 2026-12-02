// Uruchomienie sceny: tekstury i HDRI (z postępem), renderer + potok obrazu, Lenis (jedyna instancja),
// ScrollTrigger na sekcjach, pętla renderu na żądanie, kalibracja jakości (DPR → profil „lite” → fallback).
import * as THREE from 'three';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import 'lenis/dist/lenis.css';
import { createWorld, ALL_STAGES } from './world.js';
import { loadAssets } from './assets.js';
import { createPipeline } from './pipeline.js';

gsap.registerPlugin(ScrollTrigger);

const BUDGET = { high: 12, mobile: 16, lite: 16 };

export async function startJourney(canvas, secs, { mobile, quality = 'auto' }) {
  const order = secs.map((s) => s.dataset.stage).filter((id) => ALL_STAGES.includes(id));
  const maxDpr = mobile ? 1.5 : 2;
  let dpr = Math.min(window.devicePixelRatio || 1, maxDpr);
  let profile = quality !== 'auto' ? quality : mobile ? 'mobile' : 'high';

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: 'high-performance', alpha: false, stencil: false, depth: true });
  renderer.setPixelRatio(dpr);

  let assets;
  try {
    assets = await loadAssets(renderer, { small: profile !== 'high' });
  } catch (err) {
    console.warn('[scene] nie udało się wczytać tekstur:', err);
    renderer.dispose();
    return { ok: false, reason: 'assets' };
  }

  const world = createWorld(renderer, { order, assets, profile });
  const { scene, camera } = world;
  let pipe = createPipeline(renderer, scene, camera, { profile });

  // --- rozmiar
  let w = 0, h = 0;
  let dirty = true;
  const applySize = () => {
    renderer.setPixelRatio(dpr);
    renderer.setSize(w, h, false);
    pipe.setSize(w, h);
  };
  const resize = () => {
    const nw = canvas.clientWidth || innerWidth;
    const nh = canvas.clientHeight || innerHeight;
    if (nw === w && nh === h) return;
    w = nw;
    h = nh;
    applySize();
    world.setAspect(w / h);
    dirty = true;
  };
  resize();
  const ro = new ResizeObserver(resize);
  ro.observe(canvas);

  const frame = (p, time) => {
    world.update(p, time);
    const L = world.look;
    pipe.setLook(L);
    pipe.setDOF(L.dof, L.focus, 7);
    pipe.render();
  };

  // --- kompilacja shaderów z góry (ukryte obiekty też – bez szarpnięcia przy pierwszym pojawieniu się)
  world.update(0, 0);
  const hidden = [];
  scene.traverse((o) => {
    if (!o.visible) {
      hidden.push(o);
      o.visible = true;
    }
  });
  await renderer.compileAsync(scene, camera).catch(() => {});
  frame(0, 0);
  hidden.forEach((o) => (o.visible = false));

  // --- kalibracja: realny czas klatki GPU (readPixels czeka na koniec renderu).
  // Za wolno → niższy DPR; nadal za wolno → profil „lite” (bez AO, bloomu, cieni); nadal → fallback.
  const minDpr = mobile ? 0.75 : 1;
  let cost = measure(renderer, world, frame);
  if (import.meta.env?.DEV) console.info('[scene] pierwszy pomiar', JSON.stringify({ profile, dpr, cost: +cost.toFixed(2) }));
  while (cost > BUDGET[profile] && dpr > minDpr) {
    dpr = Math.max(minDpr, Math.round(dpr * 0.8 * 100) / 100);
    applySize();
    cost = measure(renderer, world, frame);
  }
  if (cost > BUDGET[profile] * 1.4 && profile !== 'lite' && quality === 'auto') {
    profile = 'lite';
    pipe.dispose();
    renderer.shadowMap.enabled = false;
    scene.traverse((o) => o.material && (o.material.needsUpdate = true));
    pipe = createPipeline(renderer, scene, camera, { profile });
    dpr = Math.min(window.devicePixelRatio || 1, maxDpr);
    applySize();
    cost = measure(renderer, world, frame);
    while (cost > BUDGET.lite && dpr > minDpr) {
      dpr = Math.max(minDpr, Math.round(dpr * 0.8 * 100) / 100);
      applySize();
      cost = measure(renderer, world, frame);
    }
  }
  world.update(0, 0);
  if (import.meta.env?.DEV) console.info('[scene] kalibracja', JSON.stringify({ profile, dpr, cost: +cost.toFixed(2) }));
  if (cost > 40 && !(import.meta.env?.DEV && location.search.includes('force'))) {
    pipe.dispose();
    world.dispose();
    assets.dispose();
    renderer.dispose();
    ro.disconnect();
    return { ok: false, reason: 'slow' };
  }

  // --- Lenis + ScrollTrigger
  const lenis = new Lenis({ autoRaf: false, anchors: true, lerp: 0.1, smoothWheel: true });
  lenis.on('scroll', ScrollTrigger.update);
  const raf = (time) => lenis.raf(time * 1000);
  gsap.ticker.add(raf);
  gsap.ticker.lagSmoothing(0);

  const prog = new Array(secs.length).fill(0);
  const top = (el) => el.getBoundingClientRect().top + window.scrollY;
  const triggers = secs.map((sec, i) =>
    ScrollTrigger.create({
      trigger: sec,
      start: () => Math.max(0, i === 0 ? top(sec) : top(sec) - innerHeight / 2),
      end: () => {
        const s = Math.max(0, i === 0 ? top(sec) : top(sec) - innerHeight / 2);
        const e = Math.min(top(sec) + sec.offsetHeight - innerHeight / 2, ScrollTrigger.maxScroll(window));
        return Math.max(e, s + 1);
      },
      invalidateOnRefresh: true,
      onUpdate: (self) => (prog[i] = self.progress),
      onRefresh: (self) => (prog[i] = self.progress),
    }),
  );
  ScrollTrigger.refresh();

  const target = () => prog.reduce((a, b) => a + b, 0);
  let p = target();
  let lastStage = -1;
  let lastFrame = performance.now();
  let lastMove = performance.now();
  let slowFrames = 0;
  let lost = false;
  let readySent = false;

  const tick = () => {
    if (lost) return;
    const now = performance.now();
    const dt = Math.min(0.1, (now - lastFrame) / 1000);
    lastFrame = now;
    const tp = target();
    const prev = p;
    p += (tp - p) * (1 - Math.exp(-dt * 9));
    if (Math.abs(tp - p) < 1e-4) p = tp;
    const moving = Math.abs(p - prev) > 1e-6;
    if (moving) lastMove = now;
    // efekty w czasie (migotanie żarówki, pył, ruch kamery w spoczynku) – najwyżej 30 s bez przewijania
    const timeFx = world.needsTime() && now - lastMove < 30000 && !document.hidden;
    if (!moving && !timeFx && !dirty) return;
    dirty = false;
    frame(p, now / 1000);
    if (!readySent) {
      readySent = true;
      window.dispatchEvent(new CustomEvent('journey:ready', { detail: { profile, dpr } }));
    }

    const si = Math.min(order.length - 1, Math.floor(p));
    if (si !== lastStage) {
      lastStage = si;
      window.dispatchEvent(new CustomEvent('journey:stage', { detail: { id: order[si], index: si } }));
    }

    // bezpiecznik: ciągle bardzo długie klatki w ruchu (poniżej ~22 fps) → niższy DPR
    if (dt > 0.045 && moving) slowFrames++;
    else slowFrames = Math.max(0, slowFrames - 1);
    if (slowFrames > 20 && dpr > 0.75) {
      dpr = Math.max(0.75, dpr - 0.25);
      applySize();
      slowFrames = 0;
    }
  };
  gsap.ticker.add(tick);

  if (import.meta.env?.DEV) {
    window.__sceneDebug = {
      world,
      renderer,
      get pipe() { return pipe; },
      prog,
      get p() { return p; },
      info: () => ({ profile, dpr, cost: +cost.toFixed(2), renderer: renderer.getContext().getParameter(0x1f01) }),
      // przewiń do postępu P (np. 2.5 = połowa etapu nr 3)
      goto(P) {
        const i = Math.min(triggers.length - 1, Math.floor(P));
        const tr = triggers[i];
        lenis.scrollTo(tr.start + (tr.end - tr.start) * (P - i), { immediate: true });
      },
      // czas klatki GPU (ms) przy DPR 1 i maksymalnym, dla bieżącego profilu
      measure() {
        const keep = dpr;
        const res = {};
        for (const d of [1, Math.min(window.devicePixelRatio || 1, maxDpr)]) {
          dpr = d;
          applySize();
          res[`dpr${d}`] = +measure(renderer, world, frame, 15).toFixed(2);
        }
        dpr = keep;
        applySize();
        dirty = true;
        return res;
      },
    };
  }

  const onLost = (e) => {
    e.preventDefault();
    lost = true;
    window.dispatchEvent(new CustomEvent('journey:fallback', { detail: { reason: 'context-lost' } }));
  };
  canvas.addEventListener('webglcontextlost', onLost);

  function destroy() {
    gsap.ticker.remove(tick);
    gsap.ticker.remove(raf);
    triggers.forEach((t) => t.kill());
    lenis.destroy();
    ro.disconnect();
    canvas.removeEventListener('webglcontextlost', onLost);
    pipe.dispose();
    world.dispose();
    assets.dispose();
    renderer.dispose();
  }

  return { ok: true, destroy, lenis, profile };
}

// Mediana czasu klatki GPU minus koszt samego czyszczenia + readPixels (stały narzut sterownika).
const EMPTY = new THREE.Scene();
function measure(renderer, world, frame, n = 7) {
  const gl = renderer.getContext();
  const px = new Uint8Array(4);
  const full = [], base = [];
  for (let i = 0; i < 3; i++) frame(i * 1.7, 0); // rozgrzewka (kompilacja programów, wgranie tekstur)
  gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
  for (let i = 0; i < n; i++) {
    renderer.setRenderTarget(null);
    let s = performance.now();
    renderer.render(EMPTY, world.camera);
    gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
    base.push(performance.now() - s);
    s = performance.now();
    frame((i % 7) * 0.85, 0);
    gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
    full.push(performance.now() - s);
  }
  const med = (a) => a.sort((x, y) => x - y)[a.length >> 1];
  return Math.max(0, med(full) - med(base));
}
