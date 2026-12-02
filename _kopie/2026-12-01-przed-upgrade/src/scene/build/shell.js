// Bryła mieszkania: ściany (jednostronne, od środka – dzięki temu widok „domku dla lalek” na końcu),
// otwory z ościeżami, nakrywy ścian, stare sufity, podłoże, klatka schodowa, okno i drzwi.
import * as THREE from 'three';
import { H, EXT, ROOM, BATH, HALL, WINDOW, PASSAGE, BATH_DOOR, ENTRY, OUTER, COLORS } from '../layout.js';
import { makeWallUniforms, makeWallMaterial } from '../materials.js';
import { stairwellTexture, skyTexture, oldTileTexture, groundShadowTexture } from '../textures.js';

const UP = new THREE.Vector3(0, 1, 0);

/** Płaska ściana z otworami. axis: 'x' (ściana wzdłuż x, stałe z=c) lub 'z' (stałe x=c). n: zwrot normalnej ±1. */
export function wallFace({ axis, c, s0, s1, n, holes = [], mat, y0 = 0, y1 = H }) {
  const X = axis === 'x' ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 0, 1);
  const want = axis === 'x' ? new THREE.Vector3(0, 0, n) : new THREE.Vector3(n, 0, 0);
  const Z = new THREE.Vector3().crossVectors(X, UP);
  const flip = Z.dot(want) < 0;
  const L = s1 - s0;
  const toU = (s) => (flip ? s1 - s : s - s0);
  const toAB = (h) => [Math.min(toU(h.s0), toU(h.s1)), Math.max(toU(h.s0), toU(h.s1))];
  // otwory od podłogi (drzwi) wchodzą w obrys, pozostałe (okna) są dziurami
  const doors = holes.filter((h) => h.y0 <= y0 + 1e-4).map((h) => [...toAB(h), h.y1]).sort((p, q) => p[0] - q[0]);
  const shape = new THREE.Shape();
  shape.moveTo(0, y0);
  for (const [a, b, top] of doors) {
    shape.lineTo(a, y0);
    shape.lineTo(a, top);
    shape.lineTo(b, top);
    shape.lineTo(b, y0);
  }
  shape.lineTo(L, y0);
  shape.lineTo(L, y1);
  shape.lineTo(0, y1);
  shape.closePath();
  for (const h of holes) {
    if (h.y0 <= y0 + 1e-4) continue;
    const [a, b] = toAB(h);
    const p = new THREE.Path();
    p.moveTo(a, h.y0);
    p.lineTo(a, h.y1);
    p.lineTo(b, h.y1);
    p.lineTo(b, h.y0);
    p.closePath();
    shape.holes.push(p);
  }
  const geo = new THREE.ShapeGeometry(shape);
  const Xd = flip ? X.clone().negate() : X;
  const Zd = new THREE.Vector3().crossVectors(Xd, UP);
  const origin = axis === 'x' ? new THREE.Vector3(flip ? s1 : s0, 0, c) : new THREE.Vector3(c, 0, flip ? s1 : s0);
  const m = new THREE.Matrix4().makeBasis(Xd, UP, Zd).setPosition(origin);
  geo.applyMatrix4(m);
  return new THREE.Mesh(geo, mat);
}

// Drzwi wejściowe w ścianie zewnętrznej: otwór bez dolnej krawędzi trzeba dociąć do samego dołu.
function holeToFloor(h) {
  return { s0: h.z0, s1: h.z1, y0: 0, y1: h.y1 };
}

/** Ościeża otworu: boki zwrócone do środka otworu, nadproże w dół, parapet w górę. */
function quad(group, mat, c, N, V, w, h) {
  const U = new THREE.Vector3().crossVectors(V, N);
  const g = new THREE.PlaneGeometry(w, h).applyMatrix4(new THREE.Matrix4().makeBasis(U, V, N).setPosition(c));
  const m = new THREE.Mesh(g, mat);
  group.add(m);
  return m;
}

function reveals(group, { axis, c0, c1, s0, s1, y0, y1, mat }) {
  const t = Math.abs(c1 - c0);
  const cm = (c0 + c1) / 2;
  const hgt = y1 - y0, ym = (y0 + y1) / 2, sm = (s0 + s1) / 2, len = s1 - s0;
  const A = axis === 'x' ? new THREE.Vector3(1, 0, 0) : new THREE.Vector3(0, 0, 1);
  const at = (s, y) => (axis === 'x' ? new THREE.Vector3(s, y, cm) : new THREE.Vector3(cm, y, s));
  quad(group, mat, at(s0, ym), A.clone(), UP, t, hgt);
  quad(group, mat, at(s1, ym), A.clone().negate(), UP, t, hgt);
  if (y1 < H) quad(group, mat, at(sm, y1), new THREE.Vector3(0, -1, 0), A, t, len);
  if (y0 > 0) quad(group, mat, at(sm, y0), new THREE.Vector3(0, 1, 0), A, t, len);
}

function box(w, h, d, mat, x, y, z) {
  const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat);
  m.position.set(x, y, z);
  return m;
}

export function buildShell() {
  const group = new THREE.Group();
  const uMain = makeWallUniforms(new THREE.Vector3(2.2, 1.3, 0), 7.6);
  const uBath = makeWallUniforms(new THREE.Vector3(5.9, 1.4, 1.2), 3.4);
  const uOldCeil = makeWallUniforms(new THREE.Vector3(0, 0, 0), 1);

  const mGreen = makeWallMaterial(uMain, 0x3b6a55); // akcent #2f5d4a, minimalnie rozjaśniony pod światło
  const mRoom = makeWallMaterial(uMain, 0xf3ede3);
  const mHall = makeWallMaterial(uMain, 0xece2d2);
  const mBath = makeWallMaterial(uBath, 0xf5f2ec);
  const mOldCeil = makeWallMaterial(uOldCeil, 0xffffff);
  const mBathCeil = makeWallMaterial(uBath, 0xfbfaf7);
  const mats = [mGreen, mRoom, mHall, mBath, mOldCeil, mBathCeil];

  // --- Pokój
  group.add(wallFace({ axis: 'x', c: ROOM.z0, s0: ROOM.x0, s1: ROOM.x1, n: 1, mat: mGreen }));
  group.add(wallFace({ axis: 'x', c: ROOM.z1, s0: ROOM.x0, s1: ROOM.x1, n: -1, mat: mRoom }));
  const windowGroup = new THREE.Group();
  group.add(wallFace({ axis: 'z', c: ROOM.x0, s0: ROOM.z0, s1: ROOM.z1, n: 1, mat: mRoom, holes: [{ s0: WINDOW.z0, s1: WINDOW.z1, y0: WINDOW.y0, y1: WINDOW.y1 }] }));
  group.add(wallFace({ axis: 'z', c: ROOM.x1, s0: ROOM.z0, s1: ROOM.z1, n: -1, mat: mRoom, holes: [holeToFloor(PASSAGE)] }));
  reveals(windowGroup, { axis: 'z', c0: ROOM.x0, c1: ROOM.x0 - EXT, s0: WINDOW.z0, s1: WINDOW.z1, y0: WINDOW.y0, y1: WINDOW.y1, mat: mRoom });
  reveals(group, { axis: 'z', c0: ROOM.x1, c1: HALL.x0, s0: PASSAGE.z0, s1: PASSAGE.z1, y0: 0, y1: PASSAGE.y1, mat: mHall });

  // --- Przedpokój
  group.add(wallFace({ axis: 'x', c: HALL.z1, s0: HALL.x0, s1: HALL.x1, n: -1, mat: mHall }));
  group.add(wallFace({ axis: 'x', c: HALL.z0, s0: HALL.x0, s1: HALL.x1, n: 1, mat: mHall, holes: [{ s0: BATH_DOOR.x0, s1: BATH_DOOR.x1, y0: 0, y1: BATH_DOOR.y1 }] }));
  group.add(wallFace({ axis: 'z', c: HALL.x0, s0: HALL.z0, s1: HALL.z1, n: 1, mat: mHall, holes: [holeToFloor(PASSAGE)] }));
  group.add(wallFace({ axis: 'z', c: HALL.x1, s0: HALL.z0, s1: HALL.z1, n: -1, mat: mHall, holes: [{ s0: ENTRY.z0, s1: ENTRY.z1, y0: 0, y1: ENTRY.y1 }] }));
  reveals(group, { axis: 'x', c0: BATH.z1, c1: HALL.z0, s0: BATH_DOOR.x0, s1: BATH_DOOR.x1, y0: 0, y1: BATH_DOOR.y1, mat: mHall });
  reveals(group, { axis: 'z', c0: HALL.x1, c1: HALL.x1 + EXT, s0: ENTRY.z0, s1: ENTRY.z1, y0: 0, y1: ENTRY.y1, mat: mHall });

  // --- Łazienka
  const bathWalls = [
    wallFace({ axis: 'x', c: BATH.z0, s0: BATH.x0, s1: BATH.x1, n: 1, mat: mBath }),
    wallFace({ axis: 'x', c: BATH.z1, s0: BATH.x0, s1: BATH.x1, n: -1, mat: mBath, holes: [{ s0: BATH_DOOR.x0, s1: BATH_DOOR.x1, y0: 0, y1: BATH_DOOR.y1 }] }),
    wallFace({ axis: 'z', c: BATH.x0, s0: BATH.z0, s1: BATH.z1, n: 1, mat: mBath }),
    wallFace({ axis: 'z', c: BATH.x1, s0: BATH.z0, s1: BATH.z1, n: -1, mat: mBath }),
  ];
  bathWalls.forEach((w) => group.add(w));

  // --- Stare sufity (zwrócone w dół, od góry niewidoczne)
  const ceil = (R, mat) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(R.x1 - R.x0, R.z1 - R.z0), mat);
    m.rotation.x = Math.PI / 2;
    m.position.set((R.x0 + R.x1) / 2, H, (R.z0 + R.z1) / 2);
    group.add(m);
    return m;
  };
  ceil(ROOM, mOldCeil);
  ceil(HALL, mOldCeil);
  ceil(BATH, mBathCeil);
  // pasek sufitu nad przejściem
  ceil({ x0: ROOM.x1, x1: HALL.x0, z0: PASSAGE.z0, z1: PASSAGE.z1 }, mOldCeil);

  // --- Nakrywy ścian (widoczne tylko z góry). Bez ścian zachodniej i południowej – to strona widza w finale.
  const capMat = new THREE.MeshStandardMaterial({ color: COLORS.cap, roughness: 1 });
  const caps = new THREE.Group();
  const cap = (x0, x1, z0, z1) => {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(x1 - x0, z1 - z0), capMat);
    m.rotation.x = -Math.PI / 2;
    m.position.set((x0 + x1) / 2, H + 0.002, (z0 + z1) / 2);
    caps.add(m);
  };
  cap(OUTER.x0, OUTER.x1, OUTER.z0, ROOM.z0); // północ
  cap(HALL.x1, OUTER.x1, ROOM.z0, ROOM.z1); // wschód
  cap(ROOM.x1, HALL.x0, ROOM.z0, ROOM.z1); // działowa N-S
  cap(BATH.x0, BATH.x1, BATH.z1, HALL.z0); // łazienka | przedpokój
  group.add(caps);

  // Lica przekroju ścian od strony widza w finale (pokazują grubość muru).
  const cuts = new THREE.Group();
  quad(cuts, capMat, new THREE.Vector3(OUTER.x0, H / 2, OUTER.z0 / 2), new THREE.Vector3(-1, 0, 0), UP, -OUTER.z0, H);
  quad(cuts, capMat, new THREE.Vector3((ROOM.x1 + HALL.x0) / 2, H / 2, ROOM.z1), new THREE.Vector3(0, 0, 1), UP, HALL.x0 - ROOM.x1, H);
  quad(cuts, capMat, new THREE.Vector3(HALL.x1 + EXT / 2, H / 2, ROOM.z1), new THREE.Vector3(0, 0, 1), UP, EXT, H);
  group.add(cuts);

  // --- Płyta stropu pod spodem (cokół makiety) i miękki cień
  const slab = box(OUTER.x1 - OUTER.x0, 0.24, OUTER.z1 - OUTER.z0, capMat, (OUTER.x0 + OUTER.x1) / 2, -0.122, (OUTER.z0 + OUTER.z1) / 2);
  group.add(slab);
  const shadow = new THREE.Mesh(
    new THREE.PlaneGeometry(14, 11),
    new THREE.MeshBasicMaterial({ map: groundShadowTexture(), transparent: true, depthWrite: false }),
  );
  shadow.rotation.x = -Math.PI / 2;
  shadow.position.set(3.6, -0.26, 2.9);
  group.add(shadow);

  // --- Wylewka (widać ją, gdy stare panele odlecą)
  const screed = new THREE.Mesh(new THREE.PlaneGeometry(ROOM.x1 - ROOM.x0 + 0.13, ROOM.z1 - ROOM.z0), new THREE.MeshStandardMaterial({ color: 0xaaa59b, roughness: 1 }));
  screed.rotation.x = -Math.PI / 2;
  screed.position.set((ROOM.x0 + ROOM.x1 + 0.13) / 2, 0, (ROOM.z0 + ROOM.z1) / 2);
  group.add(screed);
  const screedHall = screed.clone();
  screedHall.geometry = new THREE.PlaneGeometry(HALL.x1 - HALL.x0, HALL.z1 - HALL.z0);
  screedHall.position.set((HALL.x0 + HALL.x1) / 2, 0, (HALL.z0 + HALL.z1) / 2);
  group.add(screedHall);
  const oldBathFloor = new THREE.Mesh(new THREE.PlaneGeometry(BATH.x1 - BATH.x0, BATH.z1 - BATH.z0), new THREE.MeshStandardMaterial({ map: oldTileTexture(), roughness: 0.6 }));
  oldBathFloor.material.map.repeat.set((BATH.x1 - BATH.x0) / 1.2, (BATH.z1 - BATH.z0) / 1.2);
  oldBathFloor.rotation.x = -Math.PI / 2;
  oldBathFloor.position.set((BATH.x0 + BATH.x1) / 2, 0.001, (BATH.z0 + BATH.z1) / 2);
  group.add(oldBathFloor);
  // próg pod drzwiami łazienki
  group.add(box(BATH_DOOR.x1 - BATH_DOOR.x0, 0.012, 0.12, new THREE.MeshStandardMaterial({ color: 0xcfc6b6, roughness: 0.7 }), (BATH_DOOR.x0 + BATH_DOOR.x1) / 2, 0.006, 2.56));

  // --- Okno + niebo
  const white = new THREE.MeshStandardMaterial({ color: 0xf7f5f0, roughness: 0.5 });
  const wz = (WINDOW.z0 + WINDOW.z1) / 2;
  const wy = (WINDOW.y0 + WINDOW.y1) / 2;
  const ww = WINDOW.z1 - WINDOW.z0;
  const wh = WINDOW.y1 - WINDOW.y0;
  const fx = -0.12;
  windowGroup.add(box(0.07, 0.06, ww, white, fx, WINDOW.y1 - 0.03, wz));
  windowGroup.add(box(0.07, 0.06, ww, white, fx, WINDOW.y0 + 0.03, wz));
  windowGroup.add(box(0.07, wh, 0.06, white, fx, wy, WINDOW.z0 + 0.03));
  windowGroup.add(box(0.07, wh, 0.06, white, fx, wy, WINDOW.z1 - 0.03));
  windowGroup.add(box(0.07, wh, 0.08, white, fx, wy, wz));
  const glass = new THREE.Mesh(
    new THREE.PlaneGeometry(ww, wh),
    new THREE.MeshBasicMaterial({ color: 0xdfeef0, transparent: true, opacity: 0.12, depthWrite: false }),
  );
  glass.position.set(fx, wy, wz);
  glass.rotation.y = Math.PI / 2;
  windowGroup.add(glass);
  const sill = box(0.3, 0.03, ww + 0.16, new THREE.MeshStandardMaterial({ color: 0xf2eee7, roughness: 0.4 }), 0.0, WINDOW.y0 - 0.015, wz);
  windowGroup.add(sill);
  const skyMat = new THREE.MeshBasicMaterial({ map: skyTexture(), color: 0x9aa0a0 });
  const sky = new THREE.Mesh(new THREE.PlaneGeometry(9, 6), skyMat);
  sky.position.set(-2.5, 1.3, wz);
  sky.rotation.y = Math.PI / 2;
  windowGroup.add(sky);
  group.add(windowGroup);

  // --- Drzwi wejściowe, drzwi łazienki (otwarte), ościeżnice
  const frameMat = new THREE.MeshStandardMaterial({ color: 0xf3f0ea, roughness: 0.5 });
  const doorMat = new THREE.MeshStandardMaterial({ color: 0x6d5847, roughness: 0.55 });
  const ez = (ENTRY.z0 + ENTRY.z1) / 2;
  const ew = ENTRY.z1 - ENTRY.z0;
  for (const x of [HALL.x1 - 0.01, HALL.x1 + EXT + 0.01]) {
    group.add(box(0.02, ENTRY.y1 + 0.07, 0.07, frameMat, x, (ENTRY.y1 + 0.07) / 2, ENTRY.z0 - 0.035));
    group.add(box(0.02, ENTRY.y1 + 0.07, 0.07, frameMat, x, (ENTRY.y1 + 0.07) / 2, ENTRY.z1 + 0.035));
    group.add(box(0.02, 0.07, ew + 0.14, frameMat, x, ENTRY.y1 + 0.035, ez));
  }
  const entryLeaf = box(0.045, ENTRY.y1 - 0.02, ew - 0.04, doorMat, 0, (ENTRY.y1 - 0.02) / 2, (ew - 0.04) / 2);
  const entryPivot = new THREE.Group();
  entryPivot.position.set(HALL.x1 - 0.05, 0, ENTRY.z1 - 0.02);
  entryLeaf.position.z = -(ew - 0.04) / 2;
  entryPivot.add(entryLeaf);
  entryPivot.rotation.y = -1.45;
  // klamka
  const knob = box(0.02, 0.02, 0.12, new THREE.MeshStandardMaterial({ color: 0xb9b2a5, metalness: 0.6, roughness: 0.3 }), -0.04, 1.02, -(ew - 0.04) + 0.1);
  entryPivot.add(knob);
  group.add(entryPivot);

  const bw = BATH_DOOR.x1 - BATH_DOOR.x0;
  const bx = (BATH_DOOR.x0 + BATH_DOOR.x1) / 2;
  for (const z of [BATH.z1 - 0.01, HALL.z0 + 0.01]) {
    group.add(box(0.07, BATH_DOOR.y1 + 0.07, 0.02, frameMat, BATH_DOOR.x0 - 0.035, (BATH_DOOR.y1 + 0.07) / 2, z));
    group.add(box(0.07, BATH_DOOR.y1 + 0.07, 0.02, frameMat, BATH_DOOR.x1 + 0.035, (BATH_DOOR.y1 + 0.07) / 2, z));
    group.add(box(bw + 0.14, 0.07, 0.02, frameMat, bx, BATH_DOOR.y1 + 0.035, z));
  }
  const bathPivot = new THREE.Group();
  bathPivot.position.set(BATH_DOOR.x0 + 0.02, 0, HALL.z0 + 0.03);
  const bathLeaf = box(bw - 0.04, BATH_DOOR.y1 - 0.02, 0.04, new THREE.MeshStandardMaterial({ color: 0xf1ede6, roughness: 0.5 }), (bw - 0.04) / 2, (BATH_DOOR.y1 - 0.02) / 2, 0);
  bathPivot.add(bathLeaf);
  bathPivot.rotation.y = Math.PI - 0.25;
  group.add(bathPivot);

  // --- Klatka schodowa (tylko na otwarcie)
  const stair = new THREE.Group();
  const stairWall = new THREE.MeshStandardMaterial({ map: stairwellTexture(), roughness: 0.9 });
  stairWall.map.wrapS = THREE.RepeatWrapping;
  stairWall.map.repeat.set(2, 1);
  const outer = wallFace({ axis: 'z', c: OUTER.x1, s0: 1.6, s1: 6.2, n: 1, mat: stairWall, y1: H + 0.2, holes: [{ s0: ENTRY.z0, s1: ENTRY.z1, y0: 0, y1: ENTRY.y1 }] });
  // UV ze ShapeGeometry są w metrach – przeskaluj do 0..1 wysokości
  scaleUV(outer.geometry, 1 / 4.6, 1 / (H + 0.2));
  stair.add(outer);
  const sideA = wallFace({ axis: 'x', c: 1.6, s0: OUTER.x1, s1: 10.5, n: 1, mat: stairWall, y1: H + 0.2 });
  const sideB = wallFace({ axis: 'x', c: 6.2, s0: OUTER.x1, s1: 10.5, n: -1, mat: stairWall, y1: H + 0.2 });
  scaleUV(sideA.geometry, 1 / 3, 1 / (H + 0.2));
  scaleUV(sideB.geometry, 1 / 3, 1 / (H + 0.2));
  stair.add(sideA, sideB);
  const terr = new THREE.Mesh(new THREE.PlaneGeometry(10.5 - OUTER.x1, 4.6), new THREE.MeshStandardMaterial({ color: 0xa9a294, roughness: 0.7 }));
  terr.rotation.x = -Math.PI / 2;
  terr.position.set((OUTER.x1 + 10.5) / 2, 0, 3.9);
  stair.add(terr);
  const stairCeil = terr.clone();
  stairCeil.material = new THREE.MeshStandardMaterial({ color: 0xe4e0d4, roughness: 1 });
  stairCeil.rotation.x = Math.PI / 2;
  stairCeil.position.y = H + 0.2;
  stair.add(stairCeil);
  // wycieraczka
  stair.add(box(0.5, 0.012, 0.8, new THREE.MeshStandardMaterial({ color: 0x6b6257, roughness: 1 }), OUTER.x1 + 0.4, 0.006, ez));
  group.add(stair);

  return {
    group,
    uniforms: { main: uMain, bath: uBath },
    mats,
    windowGroup,
    sky,
    stair,
    caps,
    cuts,
    entryLeaf,
    doorMat,
    oldBathFloor,
    screeds: [screed, screedHall],
  };
}

function scaleUV(geo, su, sv) {
  const uv = geo.attributes.uv;
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * su, uv.getY(i) * sv);
  uv.needsUpdate = true;
}
