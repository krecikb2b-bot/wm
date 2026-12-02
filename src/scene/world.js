// Składa scenę i liczy jej stan jako czystą funkcję postępu p (0 … liczba etapów).
// Światło: HDRI (Poly Haven) jako otoczenie, słońce z miękkimi cieniami wpadające oknem, wypełnienie od okna,
// żarówka 2700 K → LED 3000 K. Nastrój (ekspozycja, LUT, bloom, AO) przesuwa się etapami od „przed” do „po”.
import * as THREE from 'three';
import { COLORS, H } from './layout.js';
import { win, smooth, lerp, clamp01 } from './anim.js';
import { floorAOTexture } from './textures.js';
import { makeFloorAOUniforms, patchFloorAO } from './materials.js';
import { buildShell } from './build/shell.js';
import { buildCeiling } from './build/ceiling.js';
import { buildFloor } from './build/floor.js';
import { buildBathroom } from './build/bathroom.js';
import { buildFurniture, FURNITURE_BLOBS } from './build/furniture.js';
import { buildDetails } from './build/details.js';
import { buildCameraPath } from './camera-path.js';

export const ALL_STAGES = ['przed', 'sciany', 'sufit', 'podloga', 'lazienka', 'po'];

// temperatury barwowe (przybliżenie sRGB → liniowe przez THREE.Color)
const K = {
  overcast: 0xc3cfdb, // ~7500 K, pochmurno przez brudną szybę
  sun4500: 0xffe3c4, // ~4500 K
  bulb2700: 0xffc98f,
  led3000: 0xffdcb4,
  skyFill: 0xdbe6f0,
};

export function createWorld(renderer, { order = ALL_STAGES, background = COLORS.page, assets, profile = 'high' } = {}) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(background);
  const camera = new THREE.PerspectiveCamera(55, 16 / 10, 0.05, 80);
  scene.environment = assets.env;
  scene.environmentRotation.y = 1.2;

  const shadows = profile !== 'lite';
  renderer.shadowMap.enabled = shadows;
  renderer.shadowMap.type = THREE.PCFShadowMap;

  const aoU = makeFloorAOUniforms(floorAOTexture(), floorAOTexture(FURNITURE_BLOBS));
  const shell = buildShell(assets);
  const ceiling = buildCeiling();
  const floor = buildFloor(aoU, assets);
  const bath = buildBathroom(assets);
  const furn = buildFurniture(assets);
  const details = buildDetails();
  scene.add(shell.group, ceiling.group, floor.group, bath.group, furn.group, details.group);
  // klamki na drzwiach
  {
    const h1 = details.handle();
    h1.rotation.y = -Math.PI / 2;
    h1.position.set(-0.026, 1.0, -shell.leafW + 0.07);
    shell.entryPivot.add(h1);
    const h2 = details.handle();
    h2.position.set(0.68, 1.0, 0.022);
    shell.bathPivot.add(h2);
  }

  // wylewka też dostaje AO podłogi
  for (const s of shell.screeds) s.material = patchFloorAO(s.material, aoU, 'screed');

  // cienie: wszystko, co nieprzezroczyste, rzuca i przyjmuje (bez poświat, szkła, pyłu)
  scene.traverse((o) => {
    if (!o.isMesh || o.isPoints) return;
    const m = Array.isArray(o.material) ? o.material[0] : o.material;
    const solid = m && !m.transparent && m.blending === THREE.NormalBlending && !(m.isMeshBasicMaterial);
    o.receiveShadow = !!solid;
    if (solid && o.castShadow !== false) o.castShadow = true;
  });

  // ziemia pod makietą (finał): tylko cień słońca – cień kontaktowy domku na tle strony
  const ground = new THREE.Mesh(new THREE.PlaneGeometry(40, 40).rotateX(-Math.PI / 2), new THREE.ShadowMaterial({ color: 0x3a2c1e, opacity: 0.0 }));
  ground.position.set(3.6, -0.245, 2.7);
  ground.receiveShadow = true;
  scene.add(ground);

  // --- Światła (stała liczba – zmieniamy tylko intensywność i kolor, bez przekompilowań shaderów)
  const hemi = new THREE.HemisphereLight(0xf2efe8, 0xb9a88f, 0.4);
  const sun = new THREE.DirectionalLight(K.overcast, 1);
  sun.castShadow = shadows;
  if (shadows) {
    const s = sun.shadow;
    s.mapSize.set(profile === 'high' ? 2048 : 1024, profile === 'high' ? 2048 : 1024);
    s.camera.near = 1;
    s.camera.far = 40;
    s.camera.left = -7.5;
    s.camera.right = 7.5;
    s.camera.top = 7.5;
    s.camera.bottom = -7.5;
    s.bias = -0.0004;
    s.normalBias = 0.025;
    s.radius = 4;
    s.blurSamples = 12;
  }
  const sunTarget = new THREE.Object3D();
  sunTarget.position.set(3.6, 0, 2.7);
  sun.target = sunTarget;
  // wypełnienie od okna (miękkie światło nieba), bez cieni
  const winFill = new THREE.SpotLight(K.skyFill, 10, 9, 1.25, 1, 1.6);
  winFill.position.set(-0.35, 1.75, 2.7);
  winFill.target.position.set(3.5, 0.6, 2.7);
  const roomL = new THREE.PointLight(K.bulb2700, 4, 0, 2);
  roomL.position.set(2.2, 2.05, 2.9);
  const hallL = new THREE.PointLight(0xffe2b8, 1, 0, 2);
  hallL.position.set(5.9, 2.2, 4.1);
  const bathL = new THREE.PointLight(0xfff0dc, 1, 0, 2);
  bathL.position.set(5.9, 2.2, 1.2);
  scene.add(hemi, sun, sunTarget, winFill, winFill.target, roomL, hallL, bathL);

  const path = buildCameraPath(order);
  const S = { p: 0, t: {} };
  const known = new Set(order);
  let aspect = 16 / 10;
  let look = { exposure: 1, grade: 0, vignette: 0.22, bloom: 0.5, aoIntensity: 2.2, dof: 0, focus: 10 };

  const cBulb = new THREE.Color(K.bulb2700);
  const cLed = new THREE.Color(K.led3000);
  const cOver = new THREE.Color(K.overcast);
  const cSun = new THREE.Color(K.sun4500);
  const cHemiCold = new THREE.Color(0xdfe4e6);
  const cHemiWarm = new THREE.Color(0xfff3e2);
  const cGroundCold = new THREE.Color(0x9a9488);
  const cGroundWarm = new THREE.Color(0xc4a582);
  const tmp = new THREE.Vector3();
  const sunDir = new THREE.Vector3();
  const lastSun = new THREE.Vector3(9, 9, 9);
  const center = new THREE.Vector3(3.6, 0.4, 2.7);

  function stageT(p) {
    for (const id of ALL_STAGES) S.t[id] = known.has(id) ? clamp01(p - order.indexOf(id)) : 1;
  }

  function update(p, time = 0) {
    S.p = p;
    stageT(p);
    const t = S.t;

    // ściany pokoju i przedpokoju
    const um = shell.uniforms.main;
    um.uFill.value = win(t.sciany, 0.05, 0.3);
    um.uSmooth.value = win(t.sciany, 0.22, 0.6);
    um.uPaint.value = smooth(win(t.sciany, 0.58, 1.0));
    // łazienka: szybka naprawa i malowanie nad płytkami
    const ub = shell.uniforms.bath;
    ub.uFill.value = win(t.lazienka, 0.0, 0.12);
    ub.uSmooth.value = win(t.lazienka, 0.04, 0.22);
    ub.uPaint.value = bath.paintLevel(S);

    ceiling.update(S);
    floor.update(S);
    bath.update(S);
    furn.update(S, time);
    details.update(S, um, ub);
    aoU.uAOMix.value = smooth(win(t.po, 0.2, 0.8));

    // --- światło i nastrój
    const reno = (um.uPaint.value + ceiling.plateFinish(S) + win(t.podloga, 0.4, 1) + win(t.lazienka, 0, 1)) / 4;
    const led = ceiling.ledLevel(S);
    const day = smooth(win(t.po, 0.0, 0.7));
    const warm = Math.max(reno * 0.75, day); // 0 zimno → 1 ciepło
    const out = smooth(win(t.po, 0.2, 0.62)); // kamera wychodzi nad makietę

    // słońce: najpierw wysoko i rozproszone (pochmurno), z postępem niżej, cieplej i ostrzej
    const elev = THREE.MathUtils.degToRad(lerp(40, 31, warm));
    const az = THREE.MathUtils.degToRad(lerp(-4, 6, warm)); // względem osi +x (wschód), od strony okna
    sunDir.set(Math.cos(elev) * Math.cos(az), -Math.sin(elev), Math.cos(elev) * Math.sin(az));
    // w finale słońce ze wschodu-południa nad makietą (ładne cienie ścian na ziemi i w pokojach)
    tmp.set(0.55, -0.72, -0.42).normalize();
    sunDir.lerp(tmp, out).normalize();
    sun.position.copy(sunTarget.position).addScaledVector(sunDir, -18);
    if (sunDir.distanceToSquared(lastSun) > 1e-6) {
      shell.win.setSun(sunDir);
      lastSun.copy(sunDir);
    }
    sun.color.copy(cOver).lerp(cSun, warm);
    sun.intensity = lerp(0.9, 3.0, warm) + day * 0.5;
    if (shadows) sun.shadow.radius = lerp(9, 3, warm);
    hemi.color.copy(cHemiCold).lerp(cHemiWarm, warm);
    hemi.groundColor.copy(cGroundCold).lerp(cGroundWarm, warm);
    hemi.intensity = lerp(0.32, 0.5, reno) + out * 0.15;
    winFill.color.copy(cOver).lerp(cHemiWarm, warm);
    winFill.intensity = lerp(9, 16, reno) * (1 - out);

    // żarówka → LED
    const bulbOn = 1 - smooth(win(t.sufit, 0.3, 0.4));
    const flicker = bulbOn > 0 && t.przed < 1 ? 0.9 + 0.1 * Math.sin(time * 23) * Math.sin(time * 7.1) : 1;
    roomL.color.copy(cBulb).lerp(cLed, 1 - bulbOn);
    roomL.intensity = (bulbOn * 3.6 * flicker + led * 3.5 + lerp(0.5, 1.0, reno) * (1 - bulbOn)) * (1 - day * 0.45);
    roomL.position.y = lerp(1.7, 2.05, bulbOn);
    hallL.intensity = lerp(0.7, 2.4, Math.max(led, reno)) * (1 - day * 0.3);
    bathL.intensity = lerp(0.8, 3.6, smooth(win(t.lazienka, 0.1, 0.9))) * (1 - day * 0.3);
    scene.environmentIntensity = lerp(0.22, 0.45, reno) + out * 0.05;
    ground.material.opacity = 0.32 * out;
    shell.win.update(S, { day, reno, time, rayAmount: lerp(0.07, 0.16, warm) * (1 - out) + 0.06 * smooth(win(t.sciany, 0.2, 0.4)) * (1 - win(t.sciany, 0.6, 0.7)) });

    // dom dla lalek: stare sufity nie zasłaniają słońca, gdy kamera jest nad makietą
    const roofCast = out < 0.5;
    for (const c of shell.ceilings) c.castShadow = roofCast;
    ceiling.setCastShadow(roofCast);

    look = {
      exposure: lerp(0.9, 0.95, reno) - out * 0.12,
      grade: warm,
      vignette: lerp(0.3, 0.18, warm),
      bloom: lerp(0.35, 0.6, warm),
      aoIntensity: lerp(2.6, 2.0, out),
      dof: smooth(win(t.po, 0.55, 0.95)),
      focus: 10,
    };

    // --- kamera
    const c = path.at(p);
    camera.position.copy(c.pos);
    let fov = c.fov;
    // wąski ekran: zachowaj szerokość kadru – poszerz FOV (do 88°), resztę nadrób cofnięciem kamery
    const REF = 1.6;
    if (aspect < REF) {
      const half = THREE.MathUtils.degToRad(fov / 2);
      const hTan = Math.tan(half) * REF;
      const need = Math.atan(hTan / aspect) * 2;
      const maxV = THREE.MathUtils.degToRad(lerp(88, 62, c.outside));
      const v = Math.min(need, maxV);
      fov = THREE.MathUtils.radToDeg(v);
      const gotH = Math.tan(v / 2) * aspect;
      const back = hTan / gotH;
      if (back > 1.0001 && c.outside > 0) {
        tmp.copy(c.pos).sub(c.look);
        const d = tmp.length();
        tmp.normalize().multiplyScalar(d * (back - 1) * c.outside);
        camera.position.add(tmp);
      }
    }
    camera.fov = fov;
    camera.aspect = aspect;
    camera.updateProjectionMatrix();
    camera.lookAt(c.look);
    look.focus = camera.position.distanceTo(center);

    // obiekty widoczne tylko od środka
    const inside = camera.position.x > 0.02;
    shell.windowGroup.visible = inside;
    furn.curtains.visible = furn.curtains.visible && inside;
    shell.stair.visible = t.po < 0.2;
  }

  function setAspect(a) {
    aspect = a;
  }

  function needsTime() {
    return furn.needsTime(S) || S.t.przed < 1;
  }

  function dispose() {
    scene.traverse((o) => {
      if (o.geometry) o.geometry.dispose();
      const ms = Array.isArray(o.material) ? o.material : o.material ? [o.material] : [];
      for (const m of ms) {
        for (const k in m) if (m[k] && m[k].isTexture && !Object.values(assets.tex).includes(m[k]) && m[k] !== assets.view) m[k].dispose();
        m.dispose();
      }
    });
    aoU.uAO.value.dispose();
    aoU.uAO2.value.dispose();
  }

  return { scene, camera, update, setAspect, needsTime, dispose, state: S, get look() { return look; } };
}
