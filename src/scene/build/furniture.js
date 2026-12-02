// Etap „po”: kilka mebli (wskakują po kolei) + narzędzia remontowe z etapów wcześniejszych.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { ROOM, HALL, WINDOW, COLORS } from '../layout.js';
import { win, stagger, backOut, smooth, easeInOut, lerp } from '../anim.js';
import { rugTexture, dotTexture } from '../textures.js';

const rb = (w, h, d, r = 0.03, seg = 2) => new RoundedBoxGeometry(w, h, d, seg, Math.min(r, w / 2 - 0.001, h / 2 - 0.001, d / 2 - 0.001));

/** Cienie kontaktowe mebli – zapiekane w drugiej mapie AO podłogi. */
export const FURNITURE_BLOBS = [
  { x0: 0.95, x1: 3.05, z0: 0.08, z1: 0.98, a: 0.55 }, // sofa
  { x0: 1.6, x1: 2.4, z0: 1.55, z1: 2.35, a: 0.35, round: true }, // stolik
  { x0: 3.8, x1: 4.4, z0: 0.15, z1: 2.4, a: 0.5 }, // aneks
  { x0: 0.55, x1: 1.45, z0: 3.95, z1: 4.85, a: 0.35, round: true }, // stół
  { x0: 6.82, x1: 7.2, z0: 4.45, z1: 5.35, a: 0.45 }, // szafka na buty
  { x0: 3.15, x1: 3.55, z0: 0.15, z1: 0.55, a: 0.4, round: true }, // roślina
];

export function buildFurniture(A) {
  const group = new THREE.Group();
  const items = [];
  const put = (obj, x, y, z, ry = 0) => {
    const h = new THREE.Group();
    h.position.set(x, y, z);
    h.rotation.y = ry;
    h.add(obj);
    group.add(h);
    items.push(h);
    return h;
  };
  const linen = new THREE.MeshStandardMaterial({ color: 0xe2d7c5, roughness: 1 });
  const linenDark = new THREE.MeshStandardMaterial({ color: 0xd3c5ae, roughness: 1 });
  const oak = new THREE.MeshStandardMaterial({ color: COLORS.oak, roughness: 0.55 });
  const white = new THREE.MeshStandardMaterial({ color: 0xf6f3ed, roughness: 0.45 });
  const green = new THREE.MeshStandardMaterial({ color: COLORS.accent, roughness: 0.9 });
  const dark = new THREE.MeshStandardMaterial({ color: 0x2c2a27, roughness: 0.5 });
  const leaf = new THREE.MeshStandardMaterial({ color: 0x5d7f56, roughness: 0.8 });
  const terracotta = new THREE.MeshStandardMaterial({ color: 0xc98c66, roughness: 0.9 });

  // sofa (przy zielonej ścianie)
  {
    const g = new THREE.Group();
    const base = new THREE.Mesh(rb(2.05, 0.24, 0.88, 0.05), linenDark);
    base.position.set(0, 0.2, 0.44);
    const back = new THREE.Mesh(rb(2.05, 0.5, 0.2, 0.08, 3), linen);
    back.position.set(0, 0.5, 0.1);
    const armL = new THREE.Mesh(rb(0.18, 0.56, 0.88, 0.07, 3), linen);
    armL.position.set(-0.94, 0.33, 0.44);
    const armR = armL.clone();
    armR.position.x = 0.94;
    g.add(base, back, armL, armR);
    for (const x of [-0.56, 0, 0.56]) {
      const c = new THREE.Mesh(rb(0.56, 0.14, 0.62, 0.06, 3), linen);
      c.position.set(x, 0.38, 0.52);
      g.add(c);
    }
    const p1 = new THREE.Mesh(rb(0.42, 0.38, 0.12, 0.08, 3), green);
    p1.position.set(-0.6, 0.6, 0.27);
    p1.rotation.set(-0.2, 0.15, 0.05);
    const p2 = new THREE.Mesh(rb(0.4, 0.36, 0.12, 0.08, 3), new THREE.MeshStandardMaterial({ color: 0xead9bf, roughness: 1 }));
    p2.position.set(0.62, 0.6, 0.27);
    p2.rotation.set(-0.2, -0.1, -0.06);
    g.add(p1, p2);
    for (const [x, z] of [[-0.95, 0.06], [0.95, 0.06], [-0.95, 0.82], [0.95, 0.82]]) {
      const l = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.014, 0.08, 8), oak);
      l.position.set(x, 0.04, z);
      g.add(l);
    }
    put(g, 2.0, 0, 0.08);
  }
  // obraz nad sofą
  {
    const g = new THREE.Group();
    const frame = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.62, 0.025), oak);
    const art = new THREE.Mesh(new THREE.PlaneGeometry(0.78, 0.5), new THREE.MeshStandardMaterial({ color: 0xf1e8da, roughness: 1 }));
    art.position.z = 0.0135;
    const sun = new THREE.Mesh(new THREE.CircleGeometry(0.11, 24), terracotta);
    sun.position.set(0.12, 0.05, 0.014);
    const hill = new THREE.Mesh(new THREE.CircleGeometry(0.3, 32, 0, Math.PI), new THREE.MeshStandardMaterial({ color: 0xc9b38f, roughness: 1 }));
    hill.position.set(-0.12, -0.25, 0.015);
    g.add(frame, art, sun, hill);
    put(g, 2.0, 1.55, 0.02);
  }
  // dywan + stolik
  {
    const rug = new THREE.Mesh(new THREE.PlaneGeometry(2.3, 1.6).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ map: rugTexture(), roughness: 1 }));
    put(rug, 2.0, 0.016, 1.75);
    const g = new THREE.Group();
    const topM = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.035, 40), oak);
    topM.position.y = 0.4;
    g.add(topM);
    for (let i = 0; i < 3; i++) {
      const a = (i / 3) * Math.PI * 2;
      const l = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.014, 0.39, 8), oak);
      l.position.set(Math.cos(a) * 0.26, 0.195, Math.sin(a) * 0.26);
      g.add(l);
    }
    const book = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.035, 0.17), green);
    book.position.set(-0.08, 0.435, 0.05);
    book.rotation.y = 0.3;
    const mug = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.035, 0.09, 16), white);
    mug.position.set(0.14, 0.46, -0.08);
    g.add(book, mug);
    put(g, 2.0, 0.016, 1.95);
  }
  // aneks kuchenny przy ściance działowej
  {
    const g = new THREE.Group();
    const L = 2.2;
    const base = new THREE.Mesh(rb(0.6, 0.82, L, 0.01), white);
    base.position.set(0, 0.45, 0);
    const plinth = new THREE.Mesh(new THREE.BoxGeometry(0.56, 0.1, L - 0.02), new THREE.MeshStandardMaterial({ color: 0xd8d2c8 }));
    plinth.position.set(0.01, 0.05, 0);
    const top = new THREE.Mesh(new THREE.BoxGeometry(0.63, 0.04, L + 0.02), oak);
    top.position.set(-0.015, 0.88, 0);
    const hob = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.006, 0.55), dark);
    hob.position.set(-0.02, 0.903, -0.5);
    const sink = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.006, 0.4), new THREE.MeshStandardMaterial({ color: 0xbfbfbf, metalness: 0.8, roughness: 0.3 }));
    sink.position.set(-0.02, 0.903, 0.45);
    const upper = new THREE.Mesh(rb(0.34, 0.7, L, 0.01), white);
    upper.position.set(0.13, 1.85, 0);
    const shelf = new THREE.Mesh(new THREE.BoxGeometry(0.25, 0.03, 0.9), oak);
    shelf.position.set(0.17, 1.38, 0.5);
    g.add(base, plinth, top, hob, sink, upper, shelf);
    // fronty (szczeliny)
    for (let i = 1; i < 4; i++) {
      const s = new THREE.Mesh(new THREE.BoxGeometry(0.004, 0.72, 0.004), dark);
      s.position.set(-0.301, 0.48, -L / 2 + (i * L) / 4);
      g.add(s);
    }
    put(g, ROOM.x1 - 0.3, 0, 1.27);
  }
  // stół + 2 krzesła przy oknie
  {
    const g = new THREE.Group();
    const topM = new THREE.Mesh(new THREE.CylinderGeometry(0.45, 0.45, 0.035, 40), oak);
    topM.position.y = 0.74;
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.05, 0.72, 12), oak);
    leg.position.y = 0.37;
    const foot = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.26, 0.025, 24), oak);
    foot.position.y = 0.013;
    const vase = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.04, 0.18, 16), green);
    vase.position.set(0.1, 0.85, 0);
    g.add(topM, leg, foot, vase);
    put(g, 1.0, 0, 4.4);
    for (const [x, z, ry] of [[1.0, 3.75, 0], [1.0, 5.05, Math.PI]]) {
      const c = new THREE.Group();
      const seat = new THREE.Mesh(rb(0.42, 0.05, 0.42, 0.015), linen);
      seat.position.y = 0.45;
      const back = new THREE.Mesh(rb(0.42, 0.32, 0.04, 0.015), oak);
      back.position.set(0, 0.72, -0.2);
      c.add(seat, back);
      for (const [lx, lz] of [[-0.18, -0.18], [0.18, -0.18], [-0.18, 0.18], [0.18, 0.18]]) {
        const l = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.013, 0.44, 6), oak);
        l.position.set(lx, 0.22, lz);
        c.add(l);
      }
      put(c, x, 0, z, ry);
    }
  }
  // lampa podłogowa
  {
    const g = new THREE.Group();
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 1.45, 8), dark);
    pole.position.y = 0.73;
    const base = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.15, 0.02, 20), dark);
    base.position.y = 0.01;
    const shade = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.2, 0.26, 24, 1, true), new THREE.MeshStandardMaterial({ color: 0xf3e6cf, roughness: 1, side: THREE.DoubleSide, emissive: 0xffd9a0, emissiveIntensity: 0.35 }));
    shade.position.y = 1.5;
    g.add(pole, base, shade);
    put(g, 0.55, 0, 0.45);
  }
  // roślina
  {
    const g = new THREE.Group();
    const pot = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.13, 0.34, 20), terracotta);
    pot.position.y = 0.17;
    g.add(pot);
    for (let i = 0; i < 9; i++) {
      const a = i * 2.4;
      const l = new THREE.Mesh(new THREE.SphereGeometry(0.16, 10, 8), leaf);
      l.scale.set(0.55, 1.2, 0.25);
      l.position.set(Math.cos(a) * 0.12, 0.55 + (i % 3) * 0.17, Math.sin(a) * 0.12);
      l.rotation.set(Math.sin(a) * 0.5, a, Math.cos(a) * 0.5);
      g.add(l);
    }
    put(g, 3.35, 0, 0.35);
  }
  // przedpokój: szafka na buty + lustro + wieszak
  {
    const g = new THREE.Group();
    const cab = new THREE.Mesh(rb(0.36, 0.5, 0.88, 0.01), oak);
    cab.position.set(0, 0.29, 0);
    const legs = new THREE.Mesh(new THREE.BoxGeometry(0.3, 0.04, 0.8), dark);
    legs.position.y = 0.02;
    const mirror = new THREE.Mesh(rb(0.02, 1.0, 0.55, 0.008), new THREE.MeshStandardMaterial({ color: 0xe4ebea, metalness: 0.35, roughness: 0.12, emissive: 0x9aa6a4, emissiveIntensity: 0.35 }));
    mirror.position.set(0.17, 1.45, 0);
    g.add(cab, legs, mirror);
    put(g, HALL.x1 - 0.19, 0, 4.9);
    const hooks = new THREE.Group();
    const railM = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.06, 0.9), oak);
    railM.position.y = 1.75;
    const coat = new THREE.Mesh(rb(0.16, 0.85, 0.42, 0.07, 3), green);
    coat.position.set(0.1, 1.3, -0.15);
    hooks.add(railM, coat);
    put(hooks, HALL.x0 + 0.02, 0, 5.0);
  }
  // zasłony (należą do okna; chowane razem z nim)
  const curtains = new THREE.Group();
  for (const z of [WINDOW.z0 - 0.25, WINDOW.z1 + 0.25]) {
    const c = new THREE.Mesh(rb(0.06, 2.45, 0.42, 0.025), new THREE.MeshStandardMaterial({ color: 0xf0e7d8, roughness: 1 }));
    c.position.set(0.09, 1.25, z);
    curtains.add(c);
  }
  items.push(curtains);
  group.add(curtains);

  // ---------- Narzędzia (przed → podloga)
  const tools = new THREE.Group();
  // drabina
  const ladder = new THREE.Group();
  const alu = new THREE.MeshStandardMaterial({ color: 0xc4c7c9, metalness: 0.6, roughness: 0.35 });
  for (const s of [-1, 1]) {
    for (const side of [-0.22, 0.22]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.035, 1.75, 0.06), alu);
      rail.position.set(side, 0.86, s * 0.3);
      rail.rotation.x = s * -0.17;
      ladder.add(rail);
    }
    for (let i = 0; i < 4; i++) {
      const y = 0.35 + i * 0.4;
      const step = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.025, 0.08), alu);
      step.position.set(0, y, s * (0.3 - y * 0.17));
      ladder.add(step);
    }
  }
  ladder.position.set(0.85, 0, 4.55);
  ladder.rotation.y = 0.9;
  tools.add(ladder);
  // wiadro z gładzią
  const bucket = new THREE.Group();
  const b1 = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.14, 0.34, 20), new THREE.MeshStandardMaterial({ color: 0xf2f2ee, roughness: 0.6 }));
  b1.position.y = 0.17;
  const lid = new THREE.Mesh(new THREE.CylinderGeometry(0.165, 0.165, 0.01, 20), new THREE.MeshStandardMaterial({ color: 0xe9e4d8, roughness: 1 }));
  lid.position.y = 0.335;
  const label = new THREE.Mesh(new THREE.CylinderGeometry(0.162, 0.152, 0.12, 20, 1, true), green);
  label.position.y = 0.19;
  bucket.add(b1, lid, label);
  bucket.position.set(3.6, 0, 0.6);
  tools.add(bucket);
  // folia ochronna (płachta na podłodze)
  const sheet = new THREE.Mesh(new THREE.PlaneGeometry(2.6, 1.1).rotateX(-Math.PI / 2), new THREE.MeshStandardMaterial({ color: 0xe7ecee, roughness: 0.3, transparent: true, opacity: 0.75, depthWrite: false }));
  sheet.position.set(2.1, 0.02, 0.6);
  tools.add(sheet);
  group.add(tools);

  // szlifierka do gładzi (żyrafa) + pył
  const sander = new THREE.Group();
  const disc = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.05, 24).rotateX(Math.PI / 2), new THREE.MeshStandardMaterial({ color: COLORS.accent, roughness: 0.5 }));
  disc.position.z = 0.03;
  const motor = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 0.12, 12).rotateX(Math.PI / 2), dark);
  motor.position.z = 0.1;
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 1.4, 8), alu);
  pole.position.set(0, -0.65, 0.18);
  pole.rotation.x = -0.25;
  sander.add(disc, motor, pole);
  group.add(sander);

  const DUST = 140;
  const dustGeo = new THREE.BufferGeometry();
  const seeds = new Float32Array(DUST * 3);
  for (let i = 0; i < DUST; i++) {
    seeds[i * 3] = Math.random();
    seeds[i * 3 + 1] = Math.random();
    seeds[i * 3 + 2] = Math.random();
  }
  const dustPos = new Float32Array(DUST * 3);
  dustGeo.setAttribute('position', new THREE.BufferAttribute(dustPos, 3));
  const dust = new THREE.Points(
    dustGeo,
    new THREE.PointsMaterial({ map: dotTexture(), color: 0xf3efe6, size: 0.06, transparent: true, opacity: 0.0, depthWrite: false, sizeAttenuation: true }),
  );
  dust.frustumCulled = false;
  group.add(dust);

  function sanderAt(k) {
    // zygzak po zielonej ścianie (z=0), od lewej do prawej
    const passes = 4;
    const x = lerp(0.5, 3.9, k);
    const ph = (k * passes) % 1;
    const y = 0.5 + 1.8 * (Math.floor(k * passes) % 2 ? 1 - ph : ph);
    return new THREE.Vector3(x, y, 0.0);
  }

  function update(S, time) {
    const tPo = S.t.po;
    // meble
    const tf = win(tPo, 0.2, 0.85);
    items.forEach((it, i) => {
      const k = backOut(stagger(tf, 0, 1, i, items.length, 0.3));
      it.visible = k > 0.001;
      it.scale.setScalar(Math.max(0.001, k));
    });

    // narzędzia: znikają, gdy podłoga zaczyna się zmieniać
    const tk = 1 - smooth(win(S.t.podloga, 0.0, 0.12));
    tools.visible = tk > 0.001;
    ladder.scale.setScalar(Math.max(0.001, tk));
    bucket.scale.setScalar(Math.max(0.001, tk));
    sheet.scale.setScalar(Math.max(0.001, tk));

    // szlifierka w etapie „sciany”
    const ts = S.t.sciany;
    const sk = win(ts, 0.22, 0.6);
    const present = smooth(win(ts, 0.15, 0.24)) * (1 - smooth(win(ts, 0.58, 0.66)));
    sander.visible = present > 0.01;
    if (sander.visible) {
      const p = sanderAt(easeInOut(sk));
      sander.position.copy(p);
      sander.position.z = 0.02 + (1 - present) * 0.6;
      sander.scale.setScalar(present);
    }
    const dk = present * (sk > 0 && sk < 1 ? 1 : 0);
    dust.visible = dk > 0.01;
    dust.material.opacity = 0.75 * dk;
    if (dust.visible) {
      const p = sander.position;
      for (let i = 0; i < DUST; i++) {
        const a = seeds[i * 3], b = seeds[i * 3 + 1], c = seeds[i * 3 + 2];
        const life = (time * (0.35 + a * 0.4) + c) % 1;
        dustPos[i * 3] = p.x + (a - 0.5) * 0.25 + Math.sin(c * 20 + time) * 0.25 * life;
        dustPos[i * 3 + 1] = p.y + (b - 0.5) * 0.2 - 0.6 * life * life + 0.15 * life;
        dustPos[i * 3 + 2] = 0.06 + life * (0.25 + b * 0.6);
      }
      dustGeo.attributes.position.needsUpdate = true;
    }
  }

  return { group, update, needsTime: (S) => S.t.sciany > 0.2 && S.t.sciany < 0.62, curtains };
}
