// LUT 3D (32³) liczone w kodzie z parametrów gradingu. Wejście i wyjście w sRGB (po tone mappingu).
// Dwa nastroje: „przed” (chłodny, wyprany, podniesione czernie) i „po” (ciepłe światła, czyste biele, lekko soczyście).
// Etapy mieszają oba LUT-y w shaderze (pipeline.js), więc światło przesuwa się razem z postępem remontu.
import * as THREE from 'three';

export const GRADES = {
  before: { temp: -0.07, tint: 0.025, sat: 0.72, contrast: 0.92, lift: 0.035, gamma: 1.04, gain: 0.97, shadowTint: [0.0, 0.012, 0.018], highTint: [-0.01, 0.0, 0.012] },
  after: { temp: 0.045, tint: -0.005, sat: 1.06, contrast: 1.06, lift: 0.012, gamma: 0.97, gain: 1.0, shadowTint: [0.012, 0.004, -0.008], highTint: [0.018, 0.008, -0.012] },
};

const luma = (r, g, b) => 0.2126 * r + 0.7152 * g + 0.0722 * b;
const clamp = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);

export function gradeColor([r, g, b], p) {
  // temperatura / odcień (prosto: przesunięcie R-B i G)
  r *= 1 + p.temp;
  b *= 1 - p.temp;
  g *= 1 + p.tint;
  // lift / gamma / gain
  const lg = (x) => clamp(Math.pow(clamp(p.lift + x * (p.gain - p.lift)), p.gamma));
  r = lg(r);
  g = lg(g);
  b = lg(b);
  // kontrast wokół szarości 0.45 (miękka krzywa S)
  const s = (x) => {
    const c = (x - 0.45) * p.contrast + 0.45;
    return clamp(c);
  };
  r = s(r);
  g = s(g);
  b = s(b);
  // split toning wg jasności
  const L = luma(r, g, b);
  const sh = (1 - L) * (1 - L), hi = L * L;
  r += p.shadowTint[0] * sh + p.highTint[0] * hi;
  g += p.shadowTint[1] * sh + p.highTint[1] * hi;
  b += p.shadowTint[2] * sh + p.highTint[2] * hi;
  // nasycenie
  const L2 = luma(r, g, b);
  r = L2 + (r - L2) * p.sat;
  g = L2 + (g - L2) * p.sat;
  b = L2 + (b - L2) * p.sat;
  return [clamp(r), clamp(g), clamp(b)];
}

export function makeLUT(params, N = 32) {
  const data = new Uint8Array(N * N * N * 4);
  let i = 0;
  for (let z = 0; z < N; z++)
    for (let y = 0; y < N; y++)
      for (let x = 0; x < N; x++) {
        const [r, g, b] = gradeColor([x / (N - 1), y / (N - 1), z / (N - 1)], params);
        data[i++] = Math.round(r * 255);
        data[i++] = Math.round(g * 255);
        data[i++] = Math.round(b * 255);
        data[i++] = 255;
      }
  const t = new THREE.Data3DTexture(data, N, N, N);
  t.format = THREE.RGBAFormat;
  t.type = THREE.UnsignedByteType;
  t.minFilter = t.magFilter = THREE.LinearFilter;
  t.wrapS = t.wrapT = t.wrapR = THREE.ClampToEdgeWrapping;
  t.unpackAlignment = 1;
  t.needsUpdate = true;
  return t;
}
