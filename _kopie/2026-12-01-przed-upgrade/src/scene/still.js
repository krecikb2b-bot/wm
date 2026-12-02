// Statyczne kadry etapów – źródło zrzutów public/fallback/<id>.webp (zob. tools/render-fallback.mjs).
import * as THREE from 'three';
import { createWorld, ALL_STAGES } from './world.js';
import { STAGES } from './stages.js';

/**
 * Renderuje kadr każdego etapu do webp. Zwraca { id: dataURL }.
 * maxBytes – górna granica rozmiaru pliku; jakość jest obniżana, aż się zmieści.
 */
export async function renderStills({ width = 1280, height = 800, maxBytes = 150 * 1024, order = ALL_STAGES } = {}) {
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, preserveDrawingBuffer: true });
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.NeutralToneMapping;
  renderer.setPixelRatio(1);
  renderer.setSize(width, height, false);
  const world = createWorld(renderer, { order });
  world.setAspect(width / height);
  const out = {};
  for (const [i, id] of order.entries()) {
    const p = i + (STAGES[id]?.still ?? 1);
    world.update(p, 1.3);
    renderer.render(world.scene, world.camera);
    let q = 0.92, url;
    do {
      url = canvas.toDataURL('image/webp', q);
      q -= 0.06;
    } while (url.length * 0.75 > maxBytes && q > 0.3);
    out[id] = url;
  }
  world.dispose();
  renderer.dispose();
  return out;
}
