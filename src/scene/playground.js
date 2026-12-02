// Plac zabaw sesji A. Parametry adresu:
//   ?reduced    – wymuś fallback (jak prefers-reduced-motion)
//   ?stills     – tylko udostępnij window.__renderStills (dla tools/render-fallback.mjs)
//   ?clean      – bez etykiet i HUD (zrzuty porównawcze, tools/shoot.mjs)
import { mountJourney } from './index.js';

const params = new URLSearchParams(location.search);
const hud = document.getElementById('hud');
if (params.has('clean')) document.documentElement.classList.add('clean');

if (params.has('stills')) {
  const { renderStills } = await import('./still.js');
  window.__renderStills = renderStills;
  window.__stillsReady = true;
  hud.textContent = 'stills ready';
} else {
  const canvas = document.getElementById('scene');
  const res = await mountJourney(canvas, {
    sections: document.querySelectorAll('[data-stage]'),
    reducedMotion: params.has('reduced') ? true : undefined,
  });
  window.__journey = res;
  if (!res.ok) {
    canvas.remove();
    document.body.classList.add('fallback');
    for (const s of document.querySelectorAll('[data-stage]')) {
      const img = new Image(1280, 800);
      img.alt = '';
      img.loading = 'lazy';
      img.src = `/fallback/${s.dataset.stage}.webp`;
      s.append(img);
    }
    hud.textContent = `fallback: ${res.reason}`;
  } else {
    let frames = 0, t0 = performance.now(), stage = '';
    addEventListener('journey:stage', (e) => (stage = e.detail.id));
    const loop = () => {
      frames++;
      const now = performance.now();
      if (now - t0 > 500) {
        hud.textContent = `${stage} · ${Math.round((frames * 1000) / (now - t0))} fps (rAF)`;
        frames = 0;
        t0 = now;
      }
      requestAnimationFrame(loop);
    };
    loop();
  }
}
