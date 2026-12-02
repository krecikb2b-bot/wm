// Tekstury generowane w canvasie (zero plików do pobrania).
import * as THREE from 'three';
import { OUTER, ROOM, BATH, HALL } from './layout.js';

function canvas(w, h) {
  const c = document.createElement('canvas');
  c.width = w;
  c.height = h;
  return [c, c.getContext('2d')];
}

function rng(seed) {
  let s = seed >>> 0;
  return () => {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

function tex(c, { srgb = true, repeat = false } = {}) {
  const t = new THREE.CanvasTexture(c);
  if (srgb) t.colorSpace = THREE.SRGBColorSpace;
  if (repeat) t.wrapS = t.wrapT = THREE.RepeatWrapping;
  t.anisotropy = 4;
  return t;
}

// Słoje drewna wzdłuż osi U (długość deski).
export function woodTexture({ base, dark, light, seed = 1, wear = 0 }) {
  const [c, g] = canvas(1024, 128);
  const r = rng(seed);
  g.fillStyle = base;
  g.fillRect(0, 0, 1024, 128);
  for (let i = 0; i < 70; i++) {
    const y0 = r() * 128;
    const amp = 2 + r() * 6;
    const freq = 0.002 + r() * 0.006;
    const ph = r() * 10;
    g.strokeStyle = r() > 0.5 ? dark : light;
    g.globalAlpha = 0.08 + r() * 0.18;
    g.lineWidth = 0.6 + r() * 2.2;
    g.beginPath();
    for (let x = 0; x <= 1024; x += 16) {
      const y = y0 + Math.sin(x * freq + ph) * amp + Math.sin(x * freq * 3.1 + ph) * amp * 0.3;
      x === 0 ? g.moveTo(x, y) : g.lineTo(x, y);
    }
    g.stroke();
  }
  // sęki
  for (let i = 0; i < 3; i++) {
    const x = r() * 1024, y = 20 + r() * 88;
    g.globalAlpha = 0.25;
    g.fillStyle = dark;
    g.beginPath();
    g.ellipse(x, y, 10 + r() * 10, 3 + r() * 3, 0, 0, Math.PI * 2);
    g.fill();
  }
  // przetarcia i rysy (stare panele)
  if (wear > 0) {
    for (let i = 0; i < 40 * wear; i++) {
      g.globalAlpha = 0.15 + r() * 0.25;
      g.strokeStyle = r() > 0.6 ? '#2a1a10' : '#e9d9c0';
      g.lineWidth = 0.5 + r();
      const x = r() * 1024, y = r() * 128;
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x + (r() - 0.5) * 120, y + (r() - 0.5) * 30);
      g.stroke();
    }
    const grd = g.createRadialGradient(512, 64, 10, 512, 64, 420);
    grd.addColorStop(0, 'rgba(230,210,180,0.35)');
    grd.addColorStop(1, 'rgba(230,210,180,0)');
    g.globalAlpha = 1;
    g.fillStyle = grd;
    g.fillRect(0, 0, 1024, 128);
  }
  // fuga na końcach
  g.globalAlpha = 0.5;
  g.fillStyle = dark;
  g.fillRect(0, 0, 3, 128);
  g.fillRect(1021, 0, 3, 128);
  g.globalAlpha = 0.25;
  g.fillRect(0, 0, 1024, 2);
  g.fillRect(0, 126, 1024, 2);
  return tex(c);
}

// Miękka kropka (pył, poświata).
export function dotTexture() {
  const [c, g] = canvas(64, 64);
  const grd = g.createRadialGradient(32, 32, 0, 32, 32, 32);
  grd.addColorStop(0, 'rgba(255,255,255,1)');
  grd.addColorStop(0.4, 'rgba(255,255,255,0.5)');
  grd.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grd;
  g.fillRect(0, 0, 64, 64);
  return tex(c, { srgb: false });
}

// Wydłużona poświata pod linią LED (gradient w V, twardszy w osi U).
export function glowTexture() {
  const [c, g] = canvas(16, 128);
  const grd = g.createLinearGradient(0, 0, 0, 128);
  grd.addColorStop(0, 'rgba(255,255,255,0)');
  grd.addColorStop(0.5, 'rgba(255,255,255,1)');
  grd.addColorStop(1, 'rgba(255,255,255,0)');
  g.fillStyle = grd;
  g.fillRect(0, 0, 16, 128);
  return tex(c, { srgb: false });
}

// Mapa AO podłogi we współrzędnych świata (x,z) – ciemniej przy ścianach.
export function floorAOTexture(blobs = []) {
  const S = 80; // px na metr
  const w = Math.round((OUTER.x1 - OUTER.x0) * S);
  const h = Math.round((OUTER.z1 - OUTER.z0) * S);
  const [c, g] = canvas(w, h);
  g.fillStyle = '#fff';
  g.fillRect(0, 0, w, h);
  g.globalCompositeOperation = 'multiply';
  const d = 0.45 * S;
  for (const R of [ROOM, BATH, HALL]) {
    const x0 = (R.x0 - OUTER.x0) * S, x1 = (R.x1 - OUTER.x0) * S;
    const z0 = (R.z0 - OUTER.z0) * S, z1 = (R.z1 - OUTER.z0) * S;
    const edge = (gx0, gy0, gx1, gy1, rx, ry, rw, rh) => {
      const grd = g.createLinearGradient(gx0, gy0, gx1, gy1);
      grd.addColorStop(0, 'rgb(150,150,150)');
      grd.addColorStop(0.35, 'rgb(215,215,215)');
      grd.addColorStop(1, 'rgb(255,255,255)');
      g.fillStyle = grd;
      g.fillRect(rx, ry, rw, rh);
    };
    edge(x0, 0, x0 + d, 0, x0, z0, d, z1 - z0);
    edge(x1, 0, x1 - d, 0, x1 - d, z0, d, z1 - z0);
    edge(0, z0, 0, z0 + d, x0, z0, x1 - x0, d);
    edge(0, z1, 0, z1 - d, x0, z1 - d, x1 - x0, d);
  }
  // kontaktowe cienie mebli: rozmyte prostokąty (sam cień, kształt poza kadrem)
  g.globalCompositeOperation = 'source-over';
  for (const b of blobs) {
    g.save();
    g.shadowColor = `rgba(40,30,20,${b.a ?? 0.45})`;
    g.shadowBlur = (b.blur ?? 0.12) * S;
    g.shadowOffsetX = 10000;
    g.fillStyle = '#000';
    const x = (b.x0 - OUTER.x0) * S - 10000, y = (b.z0 - OUTER.z0) * S;
    if (b.round) {
      g.beginPath();
      g.ellipse(x + ((b.x1 - b.x0) * S) / 2, y + ((b.z1 - b.z0) * S) / 2, ((b.x1 - b.x0) * S) / 2, ((b.z1 - b.z0) * S) / 2, 0, 0, Math.PI * 2);
      g.fill();
    } else g.fillRect(x, y, (b.x1 - b.x0) * S, (b.z1 - b.z0) * S);
    g.restore();
  }
  const t = tex(c, { srgb: false });
  t.userData.bounds = OUTER;
  return t;
}

// Miękki „cień” pod makietą mieszkania (widok końcowy).
export function groundShadowTexture() {
  const [c, g] = canvas(256, 256);
  const grd = g.createRadialGradient(128, 128, 30, 128, 128, 128);
  grd.addColorStop(0, 'rgba(60,45,30,0.55)');
  grd.addColorStop(0.6, 'rgba(60,45,30,0.2)');
  grd.addColorStop(1, 'rgba(60,45,30,0)');
  g.fillStyle = grd;
  g.fillRect(0, 0, 256, 256);
  return tex(c);
}

// Klatka schodowa: dół olejna lamperia, góra bielona.
export function stairwellTexture() {
  const [c, g] = canvas(256, 256);
  g.fillStyle = '#e4e0d4';
  g.fillRect(0, 0, 256, 256);
  g.fillStyle = '#8b9a86';
  g.fillRect(0, 256 - 0.58 * 256, 256, 0.58 * 256);
  g.fillStyle = '#5f6d5c';
  g.fillRect(0, 256 - 0.58 * 256 - 3, 256, 3);
  const r = rng(7);
  for (let i = 0; i < 260; i++) {
    g.globalAlpha = 0.02 + r() * 0.04;
    g.fillStyle = r() > 0.5 ? '#3d3a30' : '#ffffff';
    g.beginPath();
    g.arc(r() * 256, r() * 256, 1 + r() * 6, 0, Math.PI * 2);
    g.fill();
  }
  return tex(c);
}

// Niebo za oknem (pionowy gradient, kolor mnożony w materiale).
export function skyTexture() {
  const [c, g] = canvas(8, 256);
  const grd = g.createLinearGradient(0, 0, 0, 256);
  grd.addColorStop(0, '#cfe0ea');
  grd.addColorStop(0.55, '#f2efe6');
  grd.addColorStop(0.62, '#b9c4a8');
  grd.addColorStop(1, '#8f9c7e');
  g.fillStyle = grd;
  g.fillRect(0, 0, 8, 256);
  return tex(c);
}

// Dywan: delikatna krata w beżu.
export function rugTexture() {
  const [c, g] = canvas(256, 256);
  g.fillStyle = '#e9dfcf';
  g.fillRect(0, 0, 256, 256);
  g.strokeStyle = '#d6c7b0';
  g.lineWidth = 3;
  for (let i = 16; i < 256; i += 32) {
    g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 256); g.stroke();
    g.beginPath(); g.moveTo(0, i); g.lineTo(256, i); g.stroke();
  }
  g.strokeStyle = '#2f5d4a';
  g.lineWidth = 6;
  g.strokeRect(10, 10, 236, 236);
  return tex(c);
}

// Stare kafle podłogowe w łazience.
export function oldTileTexture() {
  const [c, g] = canvas(256, 256);
  const r = rng(3);
  g.fillStyle = '#8f8576';
  g.fillRect(0, 0, 256, 256);
  for (let y = 0; y < 4; y++)
    for (let x = 0; x < 4; x++) {
      const v = 150 + Math.floor(r() * 25);
      g.fillStyle = `rgb(${v + 20},${v + 8},${v - 12})`;
      g.fillRect(x * 64 + 2, y * 64 + 2, 60, 60);
      g.globalAlpha = 0.3;
      g.fillStyle = '#6b5f4f';
      g.fillRect(x * 64 + 2 + r() * 40, y * 64 + 2 + r() * 40, 10 + r() * 20, 6 + r() * 12);
      g.globalAlpha = 1;
    }
  const t = tex(c, { repeat: true });
  return t;
}
