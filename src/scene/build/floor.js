// Etap „podloga”: stare panele odlatują, rozwija się podkład, nowe deski układają się jedna po drugiej, dochodzą listwy.
import * as THREE from 'three';
import { ROOM, HALL, PASSAGE, BATH_DOOR, ENTRY } from '../layout.js';
import { win, stagger, easeOut, easeInOut, smooth, hash } from '../anim.js';
import { patchFloorAO, makeBoardMaterial } from '../materials.js';

const _m = new THREE.Matrix4();
const _q = new THREE.Quaternion();
const _p = new THREE.Vector3();
const _s = new THREE.Vector3();
const _e = new THREE.Euler();
const _c = new THREE.Color();

function layBoards(R, len, width, shift, x0Extra = 0) {
  const out = [];
  let row = 0;
  for (let z = R.z0; z < R.z1 - 0.005; z += width, row++) {
    const w = Math.min(width, R.z1 - z);
    const off = ((row * shift) % len) - len;
    const xs = R.x0 - x0Extra;
    for (let x = xs + off; x < R.x1; x += len) {
      const a = Math.max(x, xs), b = Math.min(x + len, R.x1);
      if (b - a < 0.04) continue;
      out.push({ cx: (a + b) / 2, cz: z + w / 2, l: b - a, w, row });
    }
  }
  return out;
}

export function buildFloor(aoU, A) {
  const group = new THREE.Group();

  // --- Stare panele (ciemny „calvados”, przetarte)
  const oldBoards = [...layBoards(ROOM, 1.29, 0.193, 0.43), ...layBoards(HALL, 1.29, 0.193, 0.43)];
  // stary laminat „calvados”: ta sama tekstura dębu, przyciemniona na czerwono, z przetarciami i rysami
  const oldMat = makeBoardMaterial(A, aoU, 'old', { tint: new THREE.Color().setRGB(0.62, 0.36, 0.24), wear: 1, roughness: 0.85, bevel: 0.0015 });
  const oldGeo = new THREE.BoxGeometry(1, 0.008, 1);
  const oldMesh = new THREE.InstancedMesh(oldGeo, oldMat, oldBoards.length);
  oldMesh.frustumCulled = false;
  const oldAttr = new Float32Array(oldBoards.length * 4);
  oldBoards.forEach((b, i) => {
    b.seed = hash(i * 3.7);
    _c.setRGB(1, 1, 1).multiplyScalar(0.84 + b.seed * 0.22);
    oldMesh.setColorAt(i, _c);
    b.flip = 0;
    oldAttr.set([hash(i * 1.7), hash(i * 2.3), b.l, b.w], i * 4);
  });
  oldGeo.setAttribute('aBoard', new THREE.InstancedBufferAttribute(oldAttr, 4));
  group.add(oldMesh);

  // --- Podkład (pasy rozwijane wzdłuż x)
  const underMat = patchFloorAO(new THREE.MeshStandardMaterial({ color: 0xb4b8ae, roughness: 1 }), aoU, 'under');
  const underlay = [];
  const addUnder = (R) => {
    for (let z = R.z0; z < R.z1 - 0.01; z += 1.0) {
      const d = Math.min(1.0, R.z1 - z);
      const m = new THREE.Mesh(new THREE.PlaneGeometry(1, d).rotateX(-Math.PI / 2).translate(0.5, 0, 0), underMat);
      m.position.set(R.x0, 0.002, z + d / 2);
      m.userData.len = R.x1 - R.x0;
      group.add(m);
      underlay.push(m);
    }
  };
  addUnder({ ...ROOM, x1: ROOM.x1 + 0.12 });
  addUnder(HALL);
  // rolka na końcu pasa
  const roll = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 1, 14).rotateX(Math.PI / 2), underMat);
  group.add(roll);

  // --- Nowe deski (jasny dąb), kolejno rząd po rzędzie
  const newBoards = [...layBoards({ ...ROOM, x1: ROOM.x1 }, 1.2, 0.2, 0.4), ...layBoards(HALL, 1.2, 0.2, 0.4)];
  // próg w przejściu
  newBoards.push({ cx: (ROOM.x1 + HALL.x0) / 2, cz: (PASSAGE.z0 + PASSAGE.z1) / 2, l: HALL.x0 - ROOM.x1, w: PASSAGE.z1 - PASSAGE.z0, row: 99 });
  // nowe deski: jasny dąb (tekstura CC0), V-fuga, każda deska z innego fragmentu tekstury i z lekko innym tonem
  const newMat = makeBoardMaterial(A, aoU, 'new', { tint: new THREE.Color().setRGB(1.12, 1.04, 0.92), roughness: 0.9, bevel: 0.0025 });
  const newGeo = new THREE.BoxGeometry(1, 0.012, 1);
  const newMesh = new THREE.InstancedMesh(newGeo, newMat, newBoards.length);
  newMesh.frustumCulled = false;
  const newAttr = new Float32Array(newBoards.length * 4);
  newBoards.forEach((b, i) => {
    b.seed = hash(i * 5.3 + 1);
    _c.setRGB(1, 0.985, 0.96).multiplyScalar(0.9 + b.seed * 0.18);
    newMesh.setColorAt(i, _c);
    b.flip = 0;
    newAttr.set([hash(i * 4.1 + 2), hash(i * 6.7 + 3), b.l, b.w], i * 4);
  });
  newGeo.setAttribute('aBoard', new THREE.InstancedBufferAttribute(newAttr, 4));
  group.add(newMesh);

  // --- Listwy przypodłogowe
  const skirtMat = new THREE.MeshStandardMaterial({ color: 0xf6f3ec, roughness: 0.4 });
  const skirts = [];
  // profil MDF 8 cm × 1,6 cm z zaokrągloną górą (wyciągnięty wzdłuż deski, długość 0..1 w lokalnym x)
  const prof = new THREE.Shape();
  const ST = 0.016, SH = 0.08, R = 0.012;
  prof.moveTo(0, 0);
  prof.lineTo(ST, 0);
  prof.lineTo(ST, SH - R);
  prof.quadraticCurveTo(ST, SH, ST - R, SH);
  prof.lineTo(0, SH);
  prof.lineTo(0, 0);
  const skirtGeo = new THREE.ExtrudeGeometry(prof, { depth: 1, bevelEnabled: false, curveSegments: 4 }).rotateY(-Math.PI / 2).translate(1, 0, 0);
  const UPV = new THREE.Vector3(0, 1, 0);
  const sk = (axis, c, s0, s1, n) => {
    const len = s1 - s0;
    const m = new THREE.Mesh(skirtGeo, skirtMat);
    const N = axis === 'x' ? new THREE.Vector3(0, 0, n) : new THREE.Vector3(n, 0, 0);
    const X = new THREE.Vector3().crossVectors(UPV, N); // lokalne x w świecie
    m.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(X, UPV, N));
    const along = axis === 'x' ? X.x : X.z; // +1: start w s0, −1: start w s1
    const start = along > 0 ? s0 : s1;
    if (axis === 'x') m.position.set(start, 0.012, c);
    else m.position.set(c, 0.012, start);
    m.castShadow = true;
    m.userData.len = len;
    group.add(m);
    skirts.push(m);
  };
  sk('x', ROOM.z0, ROOM.x0, ROOM.x1, 1);
  sk('z', ROOM.x0, ROOM.z0, ROOM.z1, 1);
  sk('x', ROOM.z1, ROOM.x0, ROOM.x1, -1);
  sk('z', ROOM.x1, ROOM.z0, PASSAGE.z0, -1);
  sk('z', ROOM.x1, PASSAGE.z1, ROOM.z1, -1);
  sk('z', HALL.x0, HALL.z0, PASSAGE.z0, 1);
  sk('z', HALL.x0, PASSAGE.z1, HALL.z1, 1);
  sk('x', HALL.z1, HALL.x0, HALL.x1, -1);
  sk('z', HALL.x1, ENTRY.z1, HALL.z1, -1);
  sk('z', HALL.x1, HALL.z0, ENTRY.z0, -1);
  sk('x', HALL.z0, HALL.x0, BATH_DOOR.x0, 1);
  sk('x', HALL.z0, BATH_DOOR.x1, HALL.x1, 1);

  function update(S) {
    const t = S.t.podloga;

    // stare panele odlatują
    const to = win(t, 0.02, 0.36);
    oldMesh.visible = to < 1;
    oldBoards.forEach((b, i) => {
      const k = smooth(win(to, b.seed * 0.6, b.seed * 0.6 + 0.4));
      if (k >= 1) {
        oldMesh.setMatrixAt(i, _m.makeScale(0, 0, 0));
        return;
      }
      const lift = easeInOut(k);
      _p.set(b.cx + (b.seed - 0.5) * 1.2 * lift, 0.004 + lift * (1.6 + b.seed * 0.8), b.cz + (hash(i + 7) - 0.5) * 1.5 * lift);
      _q.setFromEuler(_e.set(lift * (b.seed - 0.5) * 3, b.flip + lift * (hash(i) - 0.5) * 2, lift * (hash(i + 3) - 0.5) * 2.5));
      const sc = 1 - smooth(win(k, 0.55, 1));
      _s.set(b.l * sc, 1, b.w * 0.985 * sc);
      oldMesh.setMatrixAt(i, _m.compose(_p, _q, _s));
    });
    oldMesh.instanceMatrix.needsUpdate = true;

    // podkład
    const tu = win(t, 0.3, 0.52);
    let rollAt = null;
    underlay.forEach((m, i) => {
      const k = easeInOut(stagger(tu, 0, 1, i, underlay.length, 0.3));
      m.visible = k > 0 && t < 1.01;
      m.scale.x = Math.max(0.0001, m.userData.len * k);
      if (k > 0 && k < 1) rollAt = { x: m.position.x + m.userData.len * k, z: m.position.z, d: m.geometry.parameters?.height ?? 1, k };
    });
    roll.visible = !!rollAt;
    if (rollAt) {
      roll.position.set(rollAt.x, 0.07 * (1 - rollAt.k * 0.6), rollAt.z);
      roll.scale.set(1 - rollAt.k * 0.6, 1 - rollAt.k * 0.6, 0.98);
    }

    // nowe deski
    const tn = win(t, 0.48, 0.9);
    newMesh.visible = tn > 0;
    newBoards.forEach((b, i) => {
      const k = easeOut(stagger(tn, 0, 1, i, newBoards.length, 0.06));
      if (k <= 0) {
        newMesh.setMatrixAt(i, _m.makeScale(0, 0, 0));
        return;
      }
      const up = 1 - k;
      _p.set(b.cx - up * 0.35, 0.0095 + up * 0.35, b.cz + up * 0.12);
      _q.setFromEuler(_e.set(up * 0.5, b.flip, up * -0.25));
      _s.set(b.l * 0.996, 1, b.w * 0.992);
      newMesh.setMatrixAt(i, _m.compose(_p, _q, _s));
    });
    newMesh.instanceMatrix.needsUpdate = true;

    // listwy
    const ts = win(t, 0.86, 1.0);
    skirts.forEach((m, i) => {
      const k = easeOut(stagger(ts, 0, 1, i, skirts.length, 0.35));
      m.visible = k > 0;
      m.scale.x = Math.max(0.0001, m.userData.len * k);
    });
  }

  return { group, update };
}
