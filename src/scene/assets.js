// Ładowanie tekstur CC0 (public/textures), HDRI (public/hdri) i modeli (public/models) z postępem.
// Postęp idzie zdarzeniem `journey:progress` na window: detail { loaded, total, ratio }.
import * as THREE from 'three';
import { HDRLoader } from 'three/addons/loaders/HDRLoader.js';

const BASE = (import.meta.env?.BASE_URL ?? '/').replace(/\/?$/, '/');

// nazwa → [mapy]. d = albedo (sRGB), n = normal, r = roughness.
const TEXTURES = {
  oak: ['d', 'n', 'r'],
  oldwall: ['d', 'n'],
  skim: ['n'],
  roller: ['n'],
  screed: ['d', 'n'],
};

/**
 * @param {THREE.WebGLRenderer} renderer
 * @param {{ small?: boolean, onProgress?: (r:number)=>void }} opts small → tekstury 512 (telefon, lite)
 * @returns {Promise<{ tex: Record<string, THREE.Texture>, env: THREE.Texture, view: THREE.Texture, dispose(): void }>}
 */
export async function loadAssets(renderer, { small = false, emit = true } = {}) {
  const jobs = [];
  for (const [name, maps] of Object.entries(TEXTURES)) for (const m of maps) jobs.push({ key: `${name}_${m}`, url: `textures/${name}_${m}${small ? '_s' : ''}.webp`, srgb: m === 'd' });
  jobs.push({ key: 'view', url: `textures/window_view${small ? '_s' : ''}.webp`, srgb: true });
  const total = jobs.length + 1;
  let loaded = 0;
  const tick = () => {
    loaded++;
    if (emit) window.dispatchEvent(new CustomEvent('journey:progress', { detail: { loaded, total, ratio: loaded / total } }));
  };
  if (emit) window.dispatchEvent(new CustomEvent('journey:progress', { detail: { loaded: 0, total, ratio: 0 } }));

  const loader = new THREE.TextureLoader();
  const maxAniso = Math.min(8, renderer.capabilities.getMaxAnisotropy());
  const tex = {};
  const texJobs = jobs.map(
    (j) =>
      new Promise((res, rej) =>
        loader.load(
          BASE + j.url,
          (t) => {
            t.colorSpace = j.srgb ? THREE.SRGBColorSpace : THREE.NoColorSpace;
            t.wrapS = t.wrapT = THREE.RepeatWrapping;
            t.anisotropy = maxAniso;
            tex[j.key] = t;
            tick();
            res();
          },
          undefined,
          rej,
        ),
      ),
  );
  const envJob = new HDRLoader().loadAsync(BASE + 'hdri/env.hdr').then((h) => {
    h.mapping = THREE.EquirectangularReflectionMapping;
    tick();
    return h;
  });
  const [hdr] = await Promise.all([envJob, ...texJobs]);

  const pmrem = new THREE.PMREMGenerator(renderer);
  const envRT = pmrem.fromEquirectangular(hdr);
  pmrem.dispose();
  hdr.dispose();
  const view = tex.view;
  view.wrapS = view.wrapT = THREE.ClampToEdgeWrapping;
  delete tex.view;

  return {
    tex,
    env: envRT.texture,
    view,
    dispose() {
      Object.values(tex).forEach((t) => t.dispose());
      view.dispose();
      envRT.dispose();
    },
  };
}
