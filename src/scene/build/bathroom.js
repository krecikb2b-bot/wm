// Etap „lazienka”: płytki podłogowe, rzędy płytek na ścianach (od dołu), na koniec armatura.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { BATH, BATH_DOOR, COLORS } from '../layout.js';
import { win, stagger, easeOut, backOut, smooth, hash } from '../anim.js';
import { makeTileMaterial } from '../materials.js';

const _m = new THREE.Matrix4();
const _p = new THREE.Vector3();
const _s = new THREE.Vector3();
const _q = new THREE.Quaternion();
const _c = new THREE.Color();
const UP = new THREE.Vector3(0, 1, 0);

const TW = 0.6, TH = 0.3, ROWS = 7, J = 0.003;
const SHOWER = { x0: 6.3, z1: 0.95 };

export function buildBathroom(A) {
  const group = new THREE.Group();

  // --- Płytki ścienne
  const walls = [
    { o: new THREE.Vector3(BATH.x0, 0, BATH.z0), A: new THREE.Vector3(1, 0, 0), N: new THREE.Vector3(0, 0, 1), L: BATH.x1 - BATH.x0 },
    { o: new THREE.Vector3(BATH.x1, 0, BATH.z0), A: new THREE.Vector3(0, 0, 1), N: new THREE.Vector3(-1, 0, 0), L: BATH.z1 - BATH.z0 },
    { o: new THREE.Vector3(BATH.x1, 0, BATH.z1), A: new THREE.Vector3(-1, 0, 0), N: new THREE.Vector3(0, 0, -1), L: BATH.x1 - BATH.x0, hole: [BATH.x1 - BATH_DOOR.x1, BATH.x1 - BATH_DOOR.x0, BATH_DOOR.y1] },
    { o: new THREE.Vector3(BATH.x0, 0, BATH.z1), A: new THREE.Vector3(0, 0, -1), N: new THREE.Vector3(1, 0, 0), L: BATH.z1 - BATH.z0 },
  ];
  const tiles = [];
  for (let r = 0; r < ROWS; r++) {
    let walk = 0;
    for (const w of walls) {
      const q = new THREE.Quaternion().setFromRotationMatrix(new THREE.Matrix4().makeBasis(w.A, UP, w.N));
      for (let s = 0; s < w.L - 0.01; s += TW) {
        let a = s, b = Math.min(s + TW, w.L);
        const segs = [];
        if (w.hole && r * TH < w.hole[2]) {
          if (a < w.hole[0]) segs.push([a, Math.min(b, w.hole[0])]);
          if (b > w.hole[1]) segs.push([Math.max(a, w.hole[1]), b]);
        } else segs.push([a, b]);
        for (const [sa, sb] of segs) {
          if (sb - sa < 0.03) continue;
          const mid = (sa + sb) / 2;
          const pos = w.o.clone().addScaledVector(w.A, mid).addScaledVector(UP, r * TH + TH / 2).addScaledVector(w.N, 0.005);
          const green = (w.N.z === 1 && pos.x > SHOWER.x0) || (w.N.x === -1 && pos.z < SHOWER.z1);
          tiles.push({ pos, q, w: sb - sa - J, h: TH - J, N: w.N, green, order: r * 100 + walk + mid });
        }
      }
      walk += w.L;
    }
  }
  tiles.sort((a, b) => a.order - b.order);
  // płytki 60×30 z fazą, połyskiem i falowaniem szkliwa (materials.js); zielone przy prysznicu jak zellige
  const tileMat = makeTileMaterial({ roughness: 0.12, bevel: 0.004, size: new THREE.Vector2(TW, TH) });
  const tileMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 1, 0.009), tileMat, tiles.length);
  tileMesh.frustumCulled = false;
  const white = new THREE.Color(0xf4f1eb);
  const green = new THREE.Color(COLORS.accent);
  tiles.forEach((t, i) => {
    const v = hash(i * 1.3);
    _c.copy(t.green ? green : white).multiplyScalar(t.green ? 0.9 + v * 0.25 : 0.97 + v * 0.05);
    tileMesh.setColorAt(i, _c);
  });
  group.add(tileMesh);

  // --- Płytki podłogowe
  const ftiles = [];
  for (let x = BATH.x0; x < BATH.x1 - 0.01; x += TW)
    for (let z = BATH.z0; z < BATH.z1 - 0.01; z += TW) {
      const w = Math.min(TW, BATH.x1 - x), d = Math.min(TW, BATH.z1 - z);
      ftiles.push({ cx: x + w / 2, cz: z + d / 2, w: w - J, d: d - J, order: Math.hypot(x - 6.3, z - 2.5) });
    }
  ftiles.sort((a, b) => b.order - a.order);
  const fMat = makeTileMaterial({ roughness: 0.34, bevel: 0.003, size: new THREE.Vector2(TW, TW), wave: 0.4, faceAxis: 'y' });
  const fMesh = new THREE.InstancedMesh(new THREE.BoxGeometry(1, 0.01, 1), fMat, ftiles.length);
  fMesh.frustumCulled = false;
  ftiles.forEach((t, i) => fMesh.setColorAt(i, _c.set(0xc9c1b4).multiplyScalar(0.95 + hash(i * 4.1) * 0.08)));
  // fuga pod płytkami podłogi (jasnoszara), pojawia się z pierwszą płytką
  const grout = new THREE.Mesh(new THREE.PlaneGeometry(BATH.x1 - BATH.x0, BATH.z1 - BATH.z0).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0xa9a49b, roughness: 0.95 }));
  grout.position.set((BATH.x0 + BATH.x1) / 2, 0.0035, (BATH.z0 + BATH.z1) / 2);
  grout.receiveShadow = true;
  group.add(grout);
  group.add(fMesh);

  // --- Armatura
  const fixtures = [];
  const add = (obj, x, y, z) => {
    obj.position.set(x, y, z);
    const holder = new THREE.Group();
    holder.position.copy(obj.position);
    obj.position.set(0, 0, 0);
    holder.add(obj);
    group.add(holder);
    fixtures.push(holder);
    return holder;
  };
  const porcelain = new THREE.MeshStandardMaterial({ color: 0xfbfaf7, roughness: 0.18 });
  const oak = new THREE.MeshStandardMaterial({ color: COLORS.oak, roughness: 0.6 });
  const chrome = new THREE.MeshStandardMaterial({ color: 0xd8d8d8, metalness: 1, roughness: 0.18 });
  const black = new THREE.MeshStandardMaterial({ color: 0x222222, metalness: 0.5, roughness: 0.4 });

  // brodzik + szyba + deszczownica
  const shower = new THREE.Group();
  const tray = new THREE.Mesh(new RoundedBoxGeometry(0.9, 0.04, 0.95, 2, 0.015), porcelain);
  tray.position.set(0.45, 0.02, 0.475);
  const glassM = new THREE.MeshStandardMaterial({ color: 0xdfeceb, transparent: true, opacity: 0.22, roughness: 0.05, depthWrite: false });
  const glass = new THREE.Mesh(new THREE.BoxGeometry(0.008, 2.0, 0.85), glassM);
  glass.position.set(0, 1.04, 0.425);
  const bar = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.02, 0.85), black);
  bar.position.set(0, 2.04, 0.425);
  const head = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.012, 24), chrome);
  head.position.set(0.5, 2.15, 0.3);
  const arm = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.3, 8), chrome);
  arm.rotation.x = Math.PI / 2;
  arm.position.set(0.5, 2.17, 0.15);
  shower.add(tray, glass, bar, head, arm);
  add(shower, SHOWER.x0, 0, 0);

  // szafka z umywalką + lustro
  const vanity = new THREE.Group();
  const cab = new THREE.Mesh(new RoundedBoxGeometry(0.8, 0.42, 0.44, 2, 0.01), oak);
  cab.position.set(0, 0.6, 0.23);
  const top = new THREE.Mesh(new RoundedBoxGeometry(0.82, 0.08, 0.47, 2, 0.02), porcelain);
  top.position.set(0, 0.85, 0.24);
  const tap = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.18, 8), chrome);
  tap.position.set(0, 0.96, 0.07);
  const spout = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.1, 8).rotateX(Math.PI / 2), chrome);
  spout.position.set(0, 1.04, 0.11);
  const mirror = new THREE.Mesh(new RoundedBoxGeometry(0.7, 0.8, 0.02, 2, 0.008), new THREE.MeshStandardMaterial({ color: 0xe4ebea, metalness: 0.35, roughness: 0.12, emissive: 0x9aa6a4, emissiveIntensity: 0.35 }));
  mirror.position.set(0, 1.62, 0.02);
  const mLight = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.02, 0.04), new THREE.MeshBasicMaterial({ color: new THREE.Color(0xfff1dc).multiplyScalar(1.5), toneMapped: false }));
  mLight.position.set(0, 2.06, 0.03);
  vanity.add(cab, top, tap, spout, mirror, mLight);
  add(vanity, 5.25, 0, 0.012);

  // WC podwieszane
  const wc = new THREE.Group();
  const bowl = new THREE.Mesh(new RoundedBoxGeometry(0.52, 0.3, 0.36, 4, 0.07), porcelain);
  bowl.position.set(0.28, 0.36, 0);
  const lid = new THREE.Mesh(new RoundedBoxGeometry(0.5, 0.03, 0.35, 3, 0.012), new THREE.MeshStandardMaterial({ color: 0xf1efe9, roughness: 0.3 }));
  lid.position.set(0.29, 0.525, 0);
  wc.add(lid);
  const plate = new THREE.Mesh(new RoundedBoxGeometry(0.02, 0.15, 0.24, 2, 0.006), porcelain);
  plate.position.set(0.012, 1.05, 0);
  wc.add(bowl, plate);
  add(wc, BATH.x0, 0, 1.75);

  // ręcznik na wieszaku
  const towel = new THREE.Group();
  const rail = new THREE.Mesh(new THREE.CylinderGeometry(0.01, 0.01, 0.5, 8).rotateZ(Math.PI / 2), chrome);
  rail.position.set(0, 1.25, 0.06);
  const cloth = new THREE.Mesh(new RoundedBoxGeometry(0.42, 0.55, 0.04, 2, 0.015), new THREE.MeshStandardMaterial({ color: 0xe9dfcf, roughness: 1 }));
  cloth.position.set(0, 1.0, 0.07);
  towel.add(rail, cloth);
  add(towel, 5.25, 0, 2.48).rotation.y = Math.PI;

  function update(S) {
    const t = S.t.lazienka;

    const tf = win(t, 0.05, 0.3);
    fMesh.visible = tf > 0;
    grout.visible = tf > 0.02;
    ftiles.forEach((ft, i) => {
      const k = easeOut(stagger(tf, 0, 1, i, ftiles.length, 0.3));
      if (k <= 0) return fMesh.setMatrixAt(i, _m.makeScale(0, 0, 0));
      _p.set(ft.cx, 0.006 + (1 - k) * 0.4, ft.cz);
      _q.identity();
      const sc = 0.6 + 0.4 * k;
      _s.set(ft.w * sc, 1, ft.d * sc);
      fMesh.setMatrixAt(i, _m.compose(_p, _q, _s));
    });
    fMesh.instanceMatrix.needsUpdate = true;

    const tw = win(t, 0.22, 0.76);
    tileMesh.visible = tw > 0;
    tiles.forEach((tl, i) => {
      const k = easeOut(stagger(tw, 0, 1, i, tiles.length, 0.05));
      if (k <= 0) return tileMesh.setMatrixAt(i, _m.makeScale(0, 0, 0));
      _p.copy(tl.pos).addScaledVector(tl.N, (1 - k) * 0.35);
      const sc = 0.5 + 0.5 * k;
      _s.set(tl.w * sc, tl.h * sc, 1);
      tileMesh.setMatrixAt(i, _m.compose(_p, tl.q, _s));
    });
    tileMesh.instanceMatrix.needsUpdate = true;

    const tx = win(t, 0.74, 1.0);
    fixtures.forEach((f, i) => {
      const k = backOut(stagger(tx, 0, 1, i, fixtures.length, 0.45));
      f.visible = k > 0.001;
      f.scale.setScalar(Math.max(0.001, k));
    });
  }

  return { group, update, paintLevel: (S) => smooth(win(S.t.lazienka, 0.5, 0.85)), mirrorLight: mLight };
}
