// Ścieżka kamery: CatmullRom (centripetal) przez ujęcia etapów, parametryzowana postępem p ∈ [0, liczba etapów].
import * as THREE from 'three';
import { START, STAGES } from './stages.js';

export function buildCameraPath(order) {
  const keys = [{ u: 0, ...START }];
  order.forEach((id, i) => {
    const st = STAGES[id];
    if (!st) return;
    for (const k of st.keys) keys.push({ u: i + k.t, ...k });
  });
  const v = (a) => new THREE.Vector3(...a);
  const posCurve = new THREE.CatmullRomCurve3(keys.map((k) => v(k.pos)), false, 'centripetal');
  const lookCurve = new THREE.CatmullRomCurve3(keys.map((k) => v(k.look)), false, 'centripetal');
  const n = keys.length;

  /** Zwraca indeks ułamkowy (0..n-1) dla postępu p. */
  function param(p) {
    if (p <= keys[0].u) return 0;
    for (let i = 0; i < n - 1; i++) {
      const a = keys[i].u, b = keys[i + 1].u;
      if (p <= b) {
        const f = (p - a) / (b - a);
        // łagodny start/stop na każdym ujęciu – kamera „zatrzymuje się” przy kluczach
        const e = f * f * (3 - 2 * f);
        return i + (f * 0.45 + e * 0.55);
      }
    }
    return n - 1;
  }

  const outPos = new THREE.Vector3();
  const outLook = new THREE.Vector3();
  function at(p) {
    const k = param(p);
    const u = k / (n - 1);
    posCurve.getPoint(u, outPos);
    lookCurve.getPoint(u, outLook);
    const i = Math.min(n - 2, Math.floor(k));
    const f = k - i;
    const fov = keys[i].fov + (keys[i + 1].fov - keys[i].fov) * f;
    const da = keys[i].outside ? 1 : 0, db = keys[i + 1].outside ? 1 : 0;
    return { pos: outPos, look: outLook, fov, outside: da + (db - da) * f };
  }

  return { at };
}
