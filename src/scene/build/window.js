// Okno w ścianie zachodniej (x = 0): rama PCV z uszczelką i klamkami, szyba z brudem (myje się w finale),
// widok za oknem (fotografia z Poly Haven), parapet z grubością, kaloryfer z zaworem, fałszywe promienie słońca.
import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { EXT, WINDOW } from '../layout.js';
import { smooth, win } from '../anim.js';

const rb = (w, h, d, r = 0.004, seg = 2) => new RoundedBoxGeometry(w, h, d, seg, Math.min(r, w / 2 - 1e-4, h / 2 - 1e-4, d / 2 - 1e-4));

export function buildWindow(A) {
  const group = new THREE.Group(); // rama, szyba, widok, promienie – widoczne tylko od środka
  const interior = new THREE.Group(); // parapet i kaloryfer – zawsze
  const wz = (WINDOW.z0 + WINDOW.z1) / 2;
  const wy = (WINDOW.y0 + WINDOW.y1) / 2;
  const ww = WINDOW.z1 - WINDOW.z0;
  const wh = WINDOW.y1 - WINDOW.y0;
  const fx = -0.13; // płaszczyzna ramy w grubości muru

  const pvc = new THREE.MeshStandardMaterial({ color: 0xf4f2ed, roughness: 0.32 });
  const gasket = new THREE.MeshStandardMaterial({ color: 0x1e1e1e, roughness: 0.7 });
  const metal = new THREE.MeshStandardMaterial({ color: 0xe8e6e1, metalness: 0.7, roughness: 0.28 });

  // ościeżnica (rama stała) 7 cm
  const F = 0.07;
  const add = (geo, mat, x, y, z) => {
    const m = new THREE.Mesh(geo, mat);
    m.position.set(x, y, z);
    m.castShadow = true;
    m.receiveShadow = true;
    group.add(m);
    return m;
  };
  add(rb(0.08, F, ww), pvc, fx, WINDOW.y1 - F / 2, wz);
  add(rb(0.08, F, ww), pvc, fx, WINDOW.y0 + F / 2, wz);
  add(rb(0.08, wh, F), pvc, fx, wy, WINDOW.z0 + F / 2);
  add(rb(0.08, wh, F), pvc, fx, wy, WINDOW.z1 - F / 2);
  // dwa skrzydła z ruchomym słupkiem
  const S = 0.065; // profil skrzydła
  const innerH = wh - 2 * F, innerW = ww - 2 * F;
  const sashW = innerW / 2;
  const glassPanes = [];
  for (const side of [-1, 1]) {
    const cz = wz + side * sashW / 2;
    const sx = fx + 0.035;
    add(rb(0.07, S, sashW), pvc, sx, WINDOW.y1 - F - S / 2, cz);
    add(rb(0.07, S, sashW), pvc, sx, WINDOW.y0 + F + S / 2, cz);
    add(rb(0.07, innerH, S), pvc, sx, wy, cz - sashW / 2 + S / 2);
    add(rb(0.07, innerH, S), pvc, sx, wy, cz + sashW / 2 - S / 2);
    // uszczelka (czarny pasek wokół szyby)
    const gw = sashW - 2 * S, gh = innerH - 2 * S;
    add(new THREE.BoxGeometry(0.012, 0.006, gw), gasket, sx + 0.03, WINDOW.y1 - F - S - 0.003, cz);
    add(new THREE.BoxGeometry(0.012, 0.006, gw), gasket, sx + 0.03, WINDOW.y0 + F + S + 0.003, cz);
    add(new THREE.BoxGeometry(0.012, gh, 0.006), gasket, sx + 0.03, wy, cz - gw / 2 - 0.003);
    add(new THREE.BoxGeometry(0.012, gh, 0.006), gasket, sx + 0.03, wy, cz + gw / 2 + 0.003);
    glassPanes.push({ cz, gw, gh, x: sx + 0.01 });
  }
  // klamka na prawym skrzydle (od środka)
  {
    const h = new THREE.Group();
    const rose = new THREE.Mesh(rb(0.012, 0.07, 0.028, 0.006), pvc);
    const lever = new THREE.Mesh(rb(0.016, 0.13, 0.016, 0.007), pvc);
    lever.position.set(0.02, -0.055, 0);
    h.add(rose, lever);
    h.position.set(fx + 0.075, wy + 0.02, wz + 0.05);
    group.add(h);
  }

  // szyba: lekko odbijająca, z brudem (zacieki, kurz w rogach) – brud znika w finale
  const glassMat = new THREE.MeshPhysicalMaterial({ color: 0xffffff, metalness: 0, roughness: 0.05, transparent: true, opacity: 0.1, depthWrite: false, envMapIntensity: 0.6 });
  const grimeU = { uGrime: { value: 1 } };
  glassMat.onBeforeCompile = (sh) => {
    Object.assign(sh.uniforms, grimeU);
    sh.vertexShader = sh.vertexShader.replace('#include <common>', '#include <common>\nvarying vec2 vGUv;').replace('#include <uv_vertex>', '#include <uv_vertex>\nvGUv = uv;');
    sh.fragmentShader = sh.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
uniform float uGrime; varying vec2 vGUv;
float gH(vec2 p){ return fract(sin(dot(p, vec2(127.1, 311.7))) * 43758.5453); }
float gN(vec2 p){ vec2 i=floor(p), f=fract(p); f=f*f*(3.0-2.0*f); return mix(mix(gH(i),gH(i+vec2(1,0)),f.x), mix(gH(i+vec2(0,1)),gH(i+vec2(1,1)),f.x), f.y); }`,
      )
      .replace(
        '#include <opaque_fragment>',
        `{
  vec2 q = vGUv;
  float corner = smoothstep(0.32, 0.0, min(min(q.x, 1.0-q.x), min(q.y, 1.0-q.y)));
  float streak = smoothstep(0.55, 0.9, gN(vec2(q.x*28.0, q.y*2.2))) * smoothstep(0.75, 0.1, q.y);
  float film = 0.35 + 0.65*gN(q*7.0);
  float g = clamp(corner*0.6 + streak*0.4 + film*0.15, 0.0, 1.0) * uGrime;
  outgoingLight = mix(outgoingLight, vec3(0.7, 0.68, 0.63), g*0.6);
  diffuseColor.a = mix(diffuseColor.a, 0.3, g);
}
#include <opaque_fragment>`,
      );
  };
  glassMat.customProgramCacheKey = () => 'jglass';
  for (const p of glassPanes) {
    const g = new THREE.Mesh(new THREE.PlaneGeometry(p.gw, p.gh), glassMat);
    g.position.set(p.x, wy, p.cz);
    g.rotation.y = Math.PI / 2;
    g.renderOrder = 2;
    group.add(g);
  }

  // widok za oknem: zdjęcie bloków i drzew, jasne (bloom), zimne „przed”, słoneczne „po”
  const viewMat = new THREE.MeshBasicMaterial({ map: A.view, color: 0xffffff, toneMapped: true, fog: false });
  const view = new THREE.Mesh(new THREE.PlaneGeometry(14, 8.75), viewMat);
  view.position.set(-5.2, 1.0, wz - 0.3);
  view.rotation.y = Math.PI / 2;
  group.add(view);

  // parapet: konglomerat z grubością 3 cm i lekko zaokrągloną krawędzią, wystaje 4 cm z lica ściany
  const sillMat = new THREE.MeshStandardMaterial({ color: 0xf1ede6, roughness: 0.28 });
  const sill = new THREE.Mesh(rb(EXT - 0.04 + 0.06, 0.03, ww + 0.14, 0.008, 3), sillMat);
  sill.position.set(-((EXT - 0.04) / 2) + 0.05, WINDOW.y0 - 0.015, wz);
  sill.castShadow = sill.receiveShadow = true;
  interior.add(sill);

  // kaloryfer płytowy pod oknem (żeberka z geometrii), zawór termostatyczny
  const rad = new THREE.Group();
  const radMat = new THREE.MeshStandardMaterial({ color: 0xf6f5f1, roughness: 0.38 });
  const RW = 1.4, RH = 0.5;
  const panel = new THREE.Mesh(rb(0.06, RH, RW, 0.012, 3), radMat);
  rad.add(panel);
  const ribs = new THREE.InstancedMesh(rb(0.012, RH - 0.03, 0.022, 0.005), radMat, 30);
  for (let i = 0; i < 30; i++) ribs.setMatrixAt(i, new THREE.Matrix4().makeTranslation(0.034, 0, -RW / 2 + 0.03 + (i * (RW - 0.06)) / 29));
  rad.add(ribs);
  const capTop = new THREE.Mesh(rb(0.075, 0.012, RW, 0.004), radMat);
  capTop.position.y = RH / 2;
  rad.add(capTop);
  const valve = new THREE.Group();
  const vBody = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.06, 16), metal);
  const vHead = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 0.065, 24), new THREE.MeshStandardMaterial({ color: 0xf9f8f6, roughness: 0.4 }));
  vHead.position.y = 0.06;
  valve.add(vBody, vHead);
  valve.position.set(0.03, RH / 2 - 0.02, RW / 2 + 0.05);
  rad.add(valve);
  const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.009, 0.009, 0.16, 10), metal);
  pipe.position.set(0.03, -RH / 2 - 0.08, RW / 2 + 0.05);
  rad.add(pipe);
  rad.position.set(0.07, 0.42, wz);
  rad.traverse((o) => {
    if (o.isMesh) {
      o.castShadow = true;
      o.receiveShadow = true;
    }
  });
  interior.add(rad);

  // fałszywe promienie: kilka pionowych „płacht” wzdłuż kierunku słońca, gradient + pył (shader addytywny)
  const raysU = { uRay: { value: 0 }, uRayCol: { value: new THREE.Color(0xfff0d6) }, uTime: { value: 0 } };
  const raysMat = new THREE.ShaderMaterial({
    uniforms: raysU,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    side: THREE.DoubleSide,
    vertexShader: /* glsl */ `varying vec2 vUv; varying vec3 vW; void main(){ vUv = uv; vec4 w = modelMatrix*vec4(position,1.0); vW = w.xyz; gl_Position = projectionMatrix*viewMatrix*w; }`,
    fragmentShader: /* glsl */ `
      uniform float uRay, uTime; uniform vec3 uRayCol; varying vec2 vUv; varying vec3 vW;
      float h(vec3 p){ p = fract(p*0.3183099+0.1); p *= 17.0; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
      float n(vec3 x){ vec3 i=floor(x), f=fract(x); f=f*f*(3.0-2.0*f);
        return mix(mix(mix(h(i),h(i+vec3(1,0,0)),f.x), mix(h(i+vec3(0,1,0)),h(i+vec3(1,1,0)),f.x),f.y),
                   mix(mix(h(i+vec3(0,0,1)),h(i+vec3(1,0,1)),f.x), mix(h(i+vec3(0,1,1)),h(i+vec3(1,1,1)),f.x),f.y), f.z); }
      void main(){
        float along = vUv.y;                       // 0 przy oknie → 1 przy podłodze
        float across = abs(vUv.x - 0.5) * 2.0;
        float a = smoothstep(1.0, 0.55, across) * smoothstep(0.0, 0.12, along) * smoothstep(1.0, 0.45, along);
        float dust = 0.65 + 0.35 * n(vW * 2.2 + vec3(0.0, -uTime * 0.05, uTime * 0.03));
        float bands = 0.75 + 0.25 * n(vec3(vUv.x * 9.0, 0.0, 1.0));
        gl_FragColor = vec4(uRayCol * a * dust * bands * uRay, 1.0);
      }`,
  });
  const rays = new THREE.Group();
  const sunDir = new THREE.Vector3();
  const rayPlanes = [];
  const NR = 4;
  for (let i = 0; i < NR; i++) {
    const g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.BufferAttribute(new Float32Array(12), 3));
    // uv.x: w poprzek wiązki (dół → góra okna), uv.y: wzdłuż (0 okno → 1 podłoga)
    g.setAttribute('uv', new THREE.BufferAttribute(new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), 2));
    g.setIndex([0, 2, 1, 1, 2, 3]);
    const p = new THREE.Mesh(g, raysMat);
    p.renderOrder = 3;
    p.frustumCulled = false;
    rays.add(p);
    rayPlanes.push(p);
  }
  group.add(rays);

  /** dir – kierunek padania słońca (od słońca do pokoju). Każda płachta to pionowy przekrój wiązki przez okno. */
  function setSun(dir) {
    sunDir.copy(dir).normalize();
    const y0 = WINDOW.y0 + 0.12, y1 = WINDOW.y1 - 0.12;
    for (let i = 0; i < NR; i++) {
      const z = wz + ((i + 0.5) / NR - 0.5) * ww * 0.8;
      const a0 = new THREE.Vector3(0.0, y0, z), a1 = new THREE.Vector3(0.0, y1, z);
      const b0 = a0.clone().addScaledVector(sunDir, y0 / -sunDir.y);
      const b1 = a1.clone().addScaledVector(sunDir, y1 / -sunDir.y);
      const pos = rayPlanes[i].geometry.attributes.position;
      [a0, a1, b0, b1].forEach((v, k) => pos.setXYZ(k, v.x, v.y, v.z));
      pos.needsUpdate = true;
    }
  }

  return {
    group,
    interior,
    view,
    viewMat,
    glassMat,
    grimeU,
    raysU,
    rays,
    radiator: rad,
    setSun,
    /** k: 0 przed → 1 po */
    update(S, { day, reno, time, rayAmount }) {
      grimeU.uGrime.value = 1 - smooth(win(S.t.po, 0.05, 0.45));
      // widok: zimny i przygaszony „przed”, jasny (HDR → bloom) „po”
      const v = 0.75 + 0.55 * reno + 0.75 * day;
      viewMat.color.setRGB(v * (0.92 + 0.1 * day), v * (0.95 + 0.05 * day), v * (1.02 - 0.12 * day));
      raysU.uRay.value = rayAmount;
      raysU.uTime.value = time;
    },
  };
}
