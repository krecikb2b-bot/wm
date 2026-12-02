// Detale, które dają skalę i wiarygodność: opaski drzwiowe, klamki, gniazdka i włączniki (stare → nowe),
// listwy sufitowe (po etapie „sufit”), kratka wentylacyjna w łazience.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { ROOM, HALL, BATH, PASSAGE, BATH_DOOR, ENTRY, NEW_CEIL, EXT } from '../layout.js';
import { win, smooth, stagger, backOut, easeOut } from '../anim.js';

const rb = (w, h, d, r = 0.004, seg = 2) => new RoundedBoxGeometry(w, h, d, seg, Math.min(r, w / 2 - 1e-4, h / 2 - 1e-4, d / 2 - 1e-4));
const UP = new THREE.Vector3(0, 1, 0);

/** Obiekt przyklejony do ściany: o – punkt na licu, n – normalna lica (w stronę pokoju). */
function onWall(obj, o, n) {
  const z = n.clone().normalize();
  const x = new THREE.Vector3().crossVectors(UP, z).normalize();
  obj.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(x, UP, z));
  obj.position.copy(o);
  return obj;
}

export function buildDetails() {
  const group = new THREE.Group();
  const casingMat = new THREE.MeshStandardMaterial({ color: 0xf5f3ee, roughness: 0.42 });
  const chrome = new THREE.MeshStandardMaterial({ color: 0xdedcd8, metalness: 1, roughness: 0.22 });
  const brushed = new THREE.MeshStandardMaterial({ color: 0xb9b6b0, metalness: 1, roughness: 0.38 });

  // --- Opaski: dwie nogi i nadproże, 7 cm × 1,6 cm, zaokrąglone
  const W = 0.07, D = 0.016;
  function casing(o, n, width, height) {
    const g = new THREE.Group();
    const leg = rb(W, height + W, D, 0.005, 2);
    const l = new THREE.Mesh(leg, casingMat);
    l.position.set(-width / 2 - W / 2, (height + W) / 2, D / 2);
    const r = l.clone();
    r.position.x = width / 2 + W / 2;
    const head = new THREE.Mesh(rb(width + 2 * W, W, D, 0.005, 2), casingMat);
    head.position.set(0, height + W / 2, D / 2);
    g.add(l, r, head);
    group.add(onWall(g, o, n));
    return g;
  }
  const pz = (PASSAGE.z0 + PASSAGE.z1) / 2, pw = PASSAGE.z1 - PASSAGE.z0;
  casing(new THREE.Vector3(ROOM.x1, 0, pz), new THREE.Vector3(-1, 0, 0), pw, PASSAGE.y1);
  casing(new THREE.Vector3(HALL.x0, 0, pz), new THREE.Vector3(1, 0, 0), pw, PASSAGE.y1);
  const bx = (BATH_DOOR.x0 + BATH_DOOR.x1) / 2, bw = BATH_DOOR.x1 - BATH_DOOR.x0;
  casing(new THREE.Vector3(bx, 0, HALL.z0), new THREE.Vector3(0, 0, 1), bw, BATH_DOOR.y1);
  casing(new THREE.Vector3(bx, 0, BATH.z1), new THREE.Vector3(0, 0, -1), bw, BATH_DOOR.y1);
  const ez = (ENTRY.z0 + ENTRY.z1) / 2, ew = ENTRY.z1 - ENTRY.z0;
  casing(new THREE.Vector3(HALL.x1, 0, ez), new THREE.Vector3(-1, 0, 0), ew, ENTRY.y1);
  casing(new THREE.Vector3(HALL.x1 + EXT, 0, ez), new THREE.Vector3(1, 0, 0), ew, ENTRY.y1);

  // --- Gniazdka i włączniki: stare (pożółkłe, krzywe) znikają przy malowaniu, nowe wskakują
  const oldMat = new THREE.MeshStandardMaterial({ color: 0xd9cdb0, roughness: 0.55 });
  const newMat = new THREE.MeshStandardMaterial({ color: 0xfbfaf8, roughness: 0.3 });
  const holeMat = new THREE.MeshStandardMaterial({ color: 0x2a2826, roughness: 0.8 });
  function socket(mat, kind) {
    const g = new THREE.Group();
    const plate = new THREE.Mesh(rb(0.082, 0.082, 0.011, 0.008, 3), mat);
    plate.position.z = 0.0055;
    g.add(plate);
    if (kind === 's') {
      const cup = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.004, 24).rotateX(Math.PI / 2), holeMat);
      cup.position.z = 0.0105;
      g.add(cup);
      for (const x of [-0.0095, 0.0095]) {
        const pin = new THREE.Mesh(new THREE.CylinderGeometry(0.0025, 0.0025, 0.004, 8).rotateX(Math.PI / 2), holeMat);
        pin.position.set(x, 0, 0.0125);
        g.add(pin);
      }
    } else {
      const key = new THREE.Mesh(rb(0.056, 0.056, 0.006, 0.004, 2), mat);
      key.position.z = 0.013;
      key.rotation.x = 0.03;
      g.add(key);
    }
    return g;
  }
  const spots = [
    // [x, y, z, nx, nz, rodzaj, pomieszczenie]
    [0.75, 0.3, ROOM.z0, 0, 1, 's', 'main'],
    [3.25, 0.3, ROOM.z0, 0, 1, 's', 'main'],
    [2.2, 0.3, ROOM.z1, 0, -1, 's', 'main'],
    [ROOM.x1, 1.05, 0.65, -1, 0, 's', 'main'],
    [ROOM.x1, 1.05, 1.85, -1, 0, 's', 'main'],
    [ROOM.x1, 1.1, PASSAGE.z1 + 0.2, -1, 0, 'k', 'main'],
    [HALL.x1, 1.1, ENTRY.z0 - 0.2, -1, 0, 'k', 'main'],
    [BATH_DOOR.x0 - 0.2, 1.1, HALL.z0, 0, 1, 'k', 'main'],
    [HALL.x0, 0.3, 5.0, 1, 0, 's', 'main'],
  ];
  const sockets = [];
  for (const [x, y, z, nx, nz, kind] of spots) {
    const o = new THREE.Vector3(x, y, z), n = new THREE.Vector3(nx, 0, nz);
    const old = onWall(socket(oldMat, kind), o, n);
    old.rotateZ((Math.random() - 0.5) * 0.08);
    const fresh = onWall(socket(newMat, kind), o, n);
    group.add(old, fresh);
    sockets.push({ old, fresh });
  }

  // --- Listwa sufitowa (wklęsły profil 6 cm), dookoła pokoju i przedpokoju, po etapie „sufit”
  const C = 0.06;
  // ćwierćwałek wklęsły: u = od ściany do środka, v = w dół
  const prof = new THREE.Shape();
  prof.moveTo(0, 0);
  prof.lineTo(C, 0);
  prof.lineTo(C, -0.008);
  for (let i = 0; i <= 10; i++) {
    const a = (i / 10) * (Math.PI / 2);
    prof.lineTo(C - 0.008 - Math.sin(a) * (C - 0.016), -0.008 - (1 - Math.cos(a)) * (C - 0.016));
  }
  prof.lineTo(0.008, -C);
  prof.lineTo(0, -C);
  prof.lineTo(0, 0);
  const coveMat = new THREE.MeshStandardMaterial({ color: 0xf8f6f1, roughness: 0.75 });
  const coves = [];
  function coveRun(x0, z0, x1, z1, inward) {
    const len = Math.hypot(x1 - x0, z1 - z0);
    const geo = new THREE.ExtrudeGeometry(prof, { depth: len, bevelEnabled: false, curveSegments: 1 });
    // profil w płaszczyźnie (u = od ściany do środka, v = w dół), wyciągnięty wzdłuż Z
    const m = new THREE.Mesh(geo, coveMat);
    const dir = new THREE.Vector3(x1 - x0, 0, z1 - z0).normalize();
    const n = inward.clone().normalize();
    const basis = new THREE.Matrix4().makeBasis(n, UP, dir);
    m.quaternion.setFromRotationMatrix(basis);
    m.position.set(x0, NEW_CEIL, z0);
    m.castShadow = true;
    group.add(m);
    coves.push(m);
  }
  coveRun(ROOM.x0, ROOM.z0, ROOM.x1, ROOM.z0, new THREE.Vector3(0, 0, 1));
  coveRun(ROOM.x1, ROOM.z0, ROOM.x1, ROOM.z1, new THREE.Vector3(-1, 0, 0));
  coveRun(ROOM.x1, ROOM.z1, ROOM.x0, ROOM.z1, new THREE.Vector3(0, 0, -1));
  coveRun(ROOM.x0, ROOM.z1, ROOM.x0, ROOM.z0, new THREE.Vector3(1, 0, 0));
  coveRun(HALL.x0, HALL.z1, HALL.x1, HALL.z1, new THREE.Vector3(0, 0, -1));
  coveRun(HALL.x1, HALL.z0, HALL.x0, HALL.z0, new THREE.Vector3(0, 0, 1));

  // --- Kratka wentylacyjna w łazience (pod sufitem, ściana wschodnia)
  const vent = new THREE.Group();
  const frame = new THREE.Mesh(rb(0.17, 0.17, 0.012, 0.01, 3), newMat);
  frame.position.z = 0.006;
  vent.add(frame);
  const back = new THREE.Mesh(new THREE.PlaneGeometry(0.13, 0.13), holeMat);
  back.position.z = 0.004;
  vent.add(back);
  for (let i = 0; i < 7; i++) {
    const slat = new THREE.Mesh(rb(0.13, 0.008, 0.012, 0.003), newMat);
    slat.position.set(0, -0.06 + i * 0.02, 0.008);
    slat.rotation.x = -0.6;
    vent.add(slat);
  }
  onWall(vent, new THREE.Vector3(BATH.x1, 2.32, 1.85), new THREE.Vector3(-1, 0, 0));
  group.add(vent);

  group.traverse((o) => {
    if (o.isMesh) {
      o.castShadow = true;
      o.receiveShadow = true;
    }
  });

  // klamka (dźwignia + szyld) – do drzwi z shell.js
  function handle(mat = brushed) {
    const g = new THREE.Group();
    const rose = new THREE.Mesh(rb(0.045, 0.16, 0.01, 0.006, 3), mat);
    const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.05, 12).rotateX(Math.PI / 2), mat);
    neck.position.set(0, 0.035, 0.03);
    const lever = new THREE.Mesh(rb(0.13, 0.018, 0.02, 0.008, 3), mat);
    lever.position.set(-0.055, 0.035, 0.055);
    const key = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.012, 10).rotateX(Math.PI / 2), holeMat);
    key.position.set(0, -0.045, 0.006);
    g.add(rose, neck, lever, key);
    g.traverse((o) => o.isMesh && (o.castShadow = true));
    return g;
  }

  function update(S, uMain, uBath) {
    // gniazdka: wymiana w chwili, gdy farba dochodzi (uPaint pokoju)
    const pk = uMain.uPaint.value;
    sockets.forEach((s, i) => {
      const k = smooth(win(pk, 0.35 + i * 0.03, 0.5 + i * 0.03));
      s.old.visible = k < 0.5;
      s.fresh.visible = k >= 0.5;
      const pop = backOut(win(k, 0.5, 1));
      s.fresh.scale.setScalar(Math.max(0.001, k >= 0.5 ? pop : 0.001));
    });
    // listwy sufitowe po wykończeniu płyt
    const tc = win(S.t.sufit, 0.72, 0.84);
    coves.forEach((m, i) => {
      const k = easeOut(stagger(tc, 0, 1, i, coves.length, 0.5));
      m.visible = k > 0.001;
      m.scale.set(1, 1, Math.max(0.001, k));
    });
    // kratka pojawia się z malowaniem łazienki
    const kv = smooth(win(uBath.uPaint.value, 0.6, 1));
    vent.visible = kv > 0.01;
    vent.scale.setScalar(Math.max(0.001, kv));
  }

  return { group, update, handle };
}
