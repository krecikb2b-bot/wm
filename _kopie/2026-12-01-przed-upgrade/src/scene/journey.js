// Uruchomienie sceny: renderer, Lenis (jedyna instancja), ScrollTrigger na sekcjach, pętla renderu na żądanie.
import * as THREE from 'three';
import { gsap } from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';
import 'lenis/dist/lenis.css';
import { createWorld, ALL_STAGES } from './world.js';

gsap.registerPlugin(ScrollTrigger);

export async function startJourney(canvas, secs, { mobile }) {
  const order = secs.map((s) => s.dataset.stage).filter((id) => ALL_STAGES.includes(id));
  const maxDpr = mobile ? 1.5 : 2;
  let dpr = Math.min(window.devicePixelRatio || 1, maxDpr);

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, powerPreference: 'high-performance', alpha: false });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.setPixelRatio(dpr);

  const world = createWorld(renderer, { order });
  const { scene, camera } = world;

  // --- rozmiar
  let w = 0, h = 0;
  const resize = () => {
    const nw = canvas.clientWidth || innerWidth;
    const nh = canvas.clientHeight || innerHeight;
    if (nw === w && nh === h) return;
    w = nw;
    h = nh;
    renderer.setSize(w, h, false);
    world.setAspect(w / h);
    dirty = true;
  };
  let dirty = true;
  resize();
  const ro = new ResizeObserver(resize);
  ro.observe(canvas);

  // --- kompilacja shaderów z góry (bez szarpnięcia przy pierwszym przewinięciu)
  // (ukryte obiekty też – inaczej shader kompilowałby się w chwili ich pojawienia się)
  world.update(0, 0);
  const hidden = [];
  scene.traverse((o) => {
    if (!o.visible) {
      hidden.push(o);
      o.visible = true;
    }
  });
  await renderer.compileAsync(scene, camera).catch(() => {});
  renderer.render(scene, camera); // pierwsze wgranie buforów i tekstur
  hidden.forEach((o) => (o.visible = false));

  // --- kalibracja: realny czas klatki GPU (readPixels czeka na koniec renderu).
  // Za wolno → niższy DPR; nadal za wolno → fallback. Odporne na limit 30 fps (tryb oszczędzania).
  const minDpr = mobile ? 0.75 : 1;
  let cost = measure(renderer, world);
  while (cost > 13 && dpr > minDpr) {
    dpr = Math.max(minDpr, Math.round(dpr * 0.8 * 100) / 100);
    renderer.setPixelRatio(dpr);
    renderer.setSize(w, h, false);
    cost = measure(renderer, world);
  }
  world.update(0, 0);
  if (cost > 40) {
    world.dispose();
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
  let slowFrames = 0;
  let lost = false;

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
    const timeFx = world.needsTime();
    if (!moving && !timeFx && !dirty) return;
    dirty = false;
    world.update(p, now / 1000);
    renderer.render(scene, camera);

    // etap dla strony (np. podświetlenie nawigacji)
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
      renderer.setPixelRatio(dpr);
      renderer.setSize(w, h, false);
      slowFrames = 0;
    }
  };
  gsap.ticker.add(tick);
  if (import.meta.env?.DEV) {
    window.__sceneDebug = {
      world,
      renderer,
      prog,
      get p() { return p; },
      // przewiń do postępu P (np. 2.5 = połowa etapu nr 3)
      goto(P) {
        const i = Math.min(triggers.length - 1, Math.floor(P));
        const tr = triggers[i];
        lenis.scrollTo(tr.start + (tr.end - tr.start) * (P - i), { immediate: true });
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
    world.dispose();
    renderer.dispose();
  }

  return { ok: true, destroy, lenis };
}

// Mediana czasu klatki GPU minus koszt samego czyszczenia + readPixels (stały narzut sterownika).
const EMPTY = new THREE.Scene();
function measure(renderer, world) {
  const gl = renderer.getContext();
  const px = new Uint8Array(4);
  const full = [], base = [];
  for (let i = 0; i < 7; i++) {
    let s = performance.now();
    renderer.render(EMPTY, world.camera);
    gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
    base.push(performance.now() - s);
    world.update(i * 0.85, 0);
    s = performance.now();
    renderer.render(world.scene, world.camera);
    gl.readPixels(0, 0, 1, 1, gl.RGBA, gl.UNSIGNED_BYTE, px);
    full.push(performance.now() - s);
  }
  const med = (a) => a.sort((x, y) => x - y)[a.length >> 1];
  return Math.max(0, med(full) - med(base));
}
