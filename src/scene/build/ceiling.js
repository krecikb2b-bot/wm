// Etap „sufit”: rosną profile, wskakują płyty g-k, zapalają się linie LED. Plus goła żarówka z etapu „przed”.
import * as THREE from 'three';
import { H, NEW_CEIL, ROOM, HALL, PASSAGE } from '../layout.js';
import { win, stagger, easeOut, smooth, lerp } from '../anim.js';
import { glowTexture } from '../textures.js';

const _m = new THREE.Matrix4();
const _q = new THREE.Quaternion();
const _p = new THREE.Vector3();
const _s = new THREE.Vector3();
const _e = new THREE.Euler();
const Y = new THREE.Vector3(0, 1, 0);

export function buildCeiling() {
  const group = new THREE.Group();

  // --- Profile CD/UD (InstancedMesh, jedna geometria 1 m wzdłuż x)
  const profs = [];
  const yP = NEW_CEIL + 0.03;
  for (let z = 0.3; z < ROOM.z1; z += 0.4) profs.push({ x: ROOM.x0, z, len: ROOM.x1 - ROOM.x0, dir: 'x' });
  for (let z = HALL.z0 + 0.2; z < HALL.z1; z += 0.4) profs.push({ x: HALL.x0, z, len: HALL.x1 - HALL.x0, dir: 'x' });
  for (const x of [0.6, 1.8, 3.0, 4.2]) profs.push({ x, z: ROOM.z0, len: ROOM.z1 - ROOM.z0, dir: 'z', lower: true });
  for (const x of [5.2, 6.4]) profs.push({ x, z: HALL.z0, len: HALL.z1 - HALL.z0, dir: 'z', lower: true });
  const profGeo = new THREE.BoxGeometry(1, 0.027, 0.06).translate(0.5, 0, 0);
  const profMat = new THREE.MeshStandardMaterial({ color: 0xb8bcbf, metalness: 0.55, roughness: 0.4 });
  const profiles = new THREE.InstancedMesh(profGeo, profMat, profs.length);
  profiles.frustumCulled = false;
  group.add(profiles);

  // --- Płyty g-k: płaszczyzny zwrócone w dół (od góry niewidoczne – widok końcowy)
  const plates = [];
  const tile = (R, w, d) => {
    for (let x = R.x0; x < R.x1 - 0.01; x += w)
      for (let z = R.z0; z < R.z1 - 0.01; z += d) {
        const pw = Math.min(w, R.x1 - x), pd = Math.min(d, R.z1 - z);
        plates.push({ cx: x + pw / 2, cz: z + pd / 2, w: pw, d: pd });
      }
  };
  tile(ROOM, 1.2, 2.0);
  tile(HALL, 1.2, 2.0);
  plates.push({ cx: (ROOM.x1 + HALL.x0) / 2, cz: (PASSAGE.z0 + PASSAGE.z1) / 2, w: HALL.x0 - ROOM.x1, d: PASSAGE.z1 - PASSAGE.z0, late: true });
  // kolejność: od okna do drzwi
  plates.sort((a, b) => a.cx + a.cz * 0.3 - (b.cx + b.cz * 0.3));
  const plateGeo = new THREE.PlaneGeometry(1, 1).rotateX(Math.PI / 2);
  const plateMat = new THREE.MeshStandardMaterial({ color: 0xd5d7d2, roughness: 0.95 });
  const plateMesh = new THREE.InstancedMesh(plateGeo, plateMat, plates.length);
  plateMesh.frustumCulled = false;
  group.add(plateMesh);
  const gkColor = new THREE.Color(0xd5d7d2);
  const finishColor = new THREE.Color(0xf8f5f0);

  // --- Linie LED + poświata
  const ledOff = new THREE.Color(0x9a9890);
  const ledOn = new THREE.Color(0xffe2bf).multiplyScalar(2.4);
  const strips = [];
  const glowTex = glowTexture();
  const addStrip = (x0, z0, x1, z1) => {
    const len = Math.hypot(x1 - x0, z1 - z0);
    const alongX = Math.abs(x1 - x0) > Math.abs(z1 - z0);
    const mat = new THREE.MeshBasicMaterial({ color: ledOff.clone(), toneMapped: false });
    const geo = new THREE.PlaneGeometry(alongX ? len : 0.035, alongX ? 0.035 : len).rotateX(Math.PI / 2);
    const m = new THREE.Mesh(geo, mat);
    m.position.set((x0 + x1) / 2, NEW_CEIL - 0.002, (z0 + z1) / 2);
    const gMat = new THREE.MeshBasicMaterial({ map: glowTex, color: 0xffe9c8, transparent: true, opacity: 0, blending: THREE.AdditiveBlending, depthWrite: false });
    if (!alongX) gMat.map = rotatedGlow(glowTex);
    const gGeo = new THREE.PlaneGeometry(alongX ? len + 0.2 : 0.45, alongX ? 0.45 : len + 0.2).rotateX(Math.PI / 2);
    const glow = new THREE.Mesh(gGeo, gMat);
    glow.position.set(m.position.x, NEW_CEIL - 0.004, m.position.z);
    group.add(m, glow);
    strips.push({ m, glow });
  };
  const inset = 0.75;
  addStrip(ROOM.x0 + inset, ROOM.z0 + inset, ROOM.x1 - inset, ROOM.z0 + inset);
  addStrip(ROOM.x1 - inset, ROOM.z0 + inset, ROOM.x1 - inset, ROOM.z1 - inset);
  addStrip(ROOM.x1 - inset, ROOM.z1 - inset, ROOM.x0 + inset, ROOM.z1 - inset);
  addStrip(ROOM.x0 + inset, ROOM.z1 - inset, ROOM.x0 + inset, ROOM.z0 + inset);
  addStrip(5.86, HALL.z0 + 0.35, 5.86, HALL.z1 - 0.35);

  // --- Goła żarówka (przed)
  const bulb = new THREE.Group();
  const cord = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.4, 6), new THREE.MeshStandardMaterial({ color: 0x2b2622 }));
  cord.position.y = H - 0.2;
  const socket = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.03, 0.07, 10), new THREE.MeshStandardMaterial({ color: 0x3a332c }));
  socket.position.y = H - 0.43;
  const glass = new THREE.Mesh(new THREE.SphereGeometry(0.055, 16, 12), new THREE.MeshBasicMaterial({ color: new THREE.Color(0xffd9a0).multiplyScalar(2), toneMapped: false }));
  glass.position.y = H - 0.51;
  bulb.add(cord, socket, glass);
  bulb.position.set(2.2, 0, 2.9);
  group.add(bulb);

  function update(S) {
    const t = S.t.sufit;
    // profile
    const tp = win(t, 0.04, 0.42);
    const hideProfiles = t > 0.74;
    profiles.visible = tp > 0 && !hideProfiles;
    profs.forEach((pr, i) => {
      const k = easeOut(stagger(tp, 0, 1, i, profs.length, 0.35));
      const len = Math.max(0.0001, pr.len * k);
      _s.set(len, k > 0 ? 1 : 0.0001, 1);
      const y = pr.lower ? yP + 0.03 : yP;
      if (pr.dir === 'x') {
        _p.set(pr.x, y, pr.z);
        _q.identity();
      } else {
        _p.set(pr.x, y, pr.z);
        _q.setFromAxisAngle(Y, -Math.PI / 2);
      }
      profiles.setMatrixAt(i, _m.compose(_p, _q, _s));
    });
    profiles.instanceMatrix.needsUpdate = true;

    // płyty
    const tpl = win(t, 0.36, 0.72);
    const fin = smooth(win(t, 0.7, 0.8));
    plateMesh.visible = tpl > 0;
    const gap = lerp(0.985, 1.0, fin);
    plates.forEach((pl, i) => {
      const k = easeOut(stagger(tpl, 0, 1, i, plates.length, 0.25));
      const drop = (1 - k) * 0.9;
      _p.set(pl.cx, NEW_CEIL - drop, pl.cz + (1 - k) * 0.25);
      _q.setFromEuler(_e.set((1 - k) * 0.55, 0, (1 - k) * 0.12 * (i % 2 ? 1 : -1)));
      const sc = k > 0 ? lerp(0.85, gap, k) : 0.0001;
      _s.set(pl.w * sc, 1, pl.d * sc);
      plateMesh.setMatrixAt(i, _m.compose(_p, _q, _s));
    });
    plateMesh.instanceMatrix.needsUpdate = true;
    plateMat.color.copy(gkColor).lerp(finishColor, fin);
    plateMat.emissive.copy(finishColor).multiplyScalar(0.12 * fin);

    // LED
    const tl = win(t, 0.78, 1.0);
    strips.forEach((s, i) => {
      s.m.visible = t > 0.7;
      const k = smooth(stagger(tl, 0, 1, i, strips.length, 0.4));
      // rozbłysk przy zapaleniu (krótki overshoot jasności → bloom), potem stałe 3000 K
      const flash = k > 0 && k < 1 ? Math.sin(k * Math.PI) * 1.6 : 0;
      s.m.material.color.copy(ledOff).lerp(ledOn, k).multiplyScalar(1 + flash);
      s.glow.visible = k > 0;
      s.glow.material.opacity = 0.32 * k * (1 + flash * 0.6);
    });

    // żarówka znika, zanim przyjdą płyty
    const bk = 1 - smooth(win(t, 0.3, 0.4));
    bulb.visible = bk > 0.001;
    bulb.scale.setScalar(Math.max(bk, 0.001));
  }

  function setCastShadow(v) {
    plateMesh.castShadow = v;
    profiles.castShadow = v;
  }

  return { group, update, setCastShadow, bulbGlass: glass, ledLevel: (S) => smooth(win(S.t.sufit, 0.78, 1.0)), plateFinish: (S) => smooth(win(S.t.sufit, 0.7, 0.8)) };
}

function rotatedGlow(tex) {
  const t = tex.clone();
  t.center.set(0.5, 0.5);
  t.rotation = Math.PI / 2;
  t.needsUpdate = true;
  return t;
}
