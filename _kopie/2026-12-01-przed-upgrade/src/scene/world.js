// Składa scenę i liczy jej stan jako czystą funkcję postępu p (0 … liczba etapów).
import * as THREE from 'three';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { COLORS } from './layout.js';
import { win, smooth, lerp, clamp01 } from './anim.js';
import { floorAOTexture } from './textures.js';
import { makeFloorAOUniforms, patchFloorAO } from './materials.js';
import { buildShell } from './build/shell.js';
import { buildCeiling } from './build/ceiling.js';
import { buildFloor } from './build/floor.js';
import { buildBathroom } from './build/bathroom.js';
import { buildFurniture, FURNITURE_BLOBS } from './build/furniture.js';
import { buildCameraPath } from './camera-path.js';

export const ALL_STAGES = ['przed', 'sciany', 'sufit', 'podloga', 'lazienka', 'po'];

export function createWorld(renderer, { order = ALL_STAGES, background = COLORS.page } = {}) {
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(background);
  const camera = new THREE.PerspectiveCamera(55, 16 / 10, 0.05, 60);

  const pmrem = new THREE.PMREMGenerator(renderer);
  const envRT = pmrem.fromScene(new RoomEnvironment(), 0.04);
  scene.environment = envRT.texture;
  pmrem.dispose();

  const aoU = makeFloorAOUniforms(floorAOTexture(), floorAOTexture(FURNITURE_BLOBS));
  const shell = buildShell();
  const ceiling = buildCeiling();
  const floor = buildFloor(aoU);
  const bath = buildBathroom();
  const furn = buildFurniture();
  scene.add(shell.group, ceiling.group, floor.group, bath.group, furn.group);

  // wylewka też dostaje AO podłogi
  for (const s of shell.screeds) s.material = patchFloorAO(s.material, aoU, 'screed');

  // --- Światła (stała liczba – zmieniamy tylko intensywność, bez przekompilowań shaderów)
  const hemi = new THREE.HemisphereLight(0xf2efe8, 0xb9a88f, 0.5);
  const sun = new THREE.DirectionalLight(0xc9d3dc, 0.4);
  sun.position.set(-6, 5.5, 3.2);
  sun.target.position.set(3, 0, 2.5);
  const roomL = new THREE.PointLight(0xffcf8a, 4, 0, 2);
  roomL.position.set(2.2, 2.05, 2.9);
  const hallL = new THREE.PointLight(0xffe2b8, 1, 0, 2);
  hallL.position.set(5.9, 2.2, 4.1);
  const bathL = new THREE.PointLight(0xfff0dc, 1, 0, 2);
  bathL.position.set(5.9, 2.2, 1.2);
  scene.add(hemi, sun, sun.target, roomL, hallL, bathL);

  const path = buildCameraPath(order);
  const S = { p: 0, t: {} };
  const known = new Set(order);
  let aspect = 16 / 10;

  const cBulb = new THREE.Color(0xffcf8a);
  const cLed = new THREE.Color(0xfff0de);
  const cSunCold = new THREE.Color(0xc9d3dc);
  const cSunWarm = new THREE.Color(0xffdfb3);
  const cSkyDull = new THREE.Color(0x8e9392);
  const cSkyBright = new THREE.Color(0xffffff);
  const tmp = new THREE.Vector3();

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
    aoU.uAOMix.value = smooth(win(t.po, 0.2, 0.8));

    // --- światło i nastrój
    const reno = (um.uPaint.value + ceiling.plateFinish(S) + win(t.podloga, 0.4, 1) + win(t.lazienka, 0, 1)) / 4;
    const led = ceiling.ledLevel(S);
    const day = smooth(win(t.po, 0.0, 0.7));
    hemi.intensity = lerp(0.35, 0.8, reno) + day * 0.15;
    hemi.color.setHex(0xf2efe8);
    sun.intensity = lerp(0.35, 1.0, reno) + day * 0.9;
    sun.color.copy(cSunCold).lerp(cSunWarm, Math.max(reno * 0.6, day));
    // żarówka → LED
    const bulbOn = 1 - smooth(win(t.sufit, 0.3, 0.4));
    const flicker = bulbOn > 0 && t.przed < 1 ? 0.92 + 0.08 * Math.sin(time * 23) * Math.sin(time * 7.1) : 1;
    roomL.color.copy(cBulb).lerp(cLed, 1 - bulbOn);
    roomL.intensity = (bulbOn * 3.2 * flicker + led * 7 + lerp(0.6, 1.2, reno) * (1 - bulbOn)) * (1 - day * 0.35);
    roomL.position.y = lerp(1.7, 2.05, bulbOn);
    hallL.intensity = lerp(0.8, 2.6, Math.max(led, reno)) * (1 - day * 0.3);
    bathL.intensity = lerp(0.9, 4.0, smooth(win(t.lazienka, 0.1, 0.9))) * (1 - day * 0.3);
    renderer.toneMappingExposure = lerp(0.82, 1.0, reno) - day * 0.06;
    scene.environmentIntensity = lerp(0.18, 0.4, reno);
    shell.sky.material.color.copy(cSkyDull).lerp(cSkyBright, Math.max(reno * 0.7, day));

    // --- kamera
    const c = path.at(p);
    camera.position.copy(c.pos);
    let fov = c.fov;
    // wąski ekran: zachowaj szerokość kadru – poszerz FOV (do 78°), resztę nadrób cofnięciem kamery
    const REF = 1.6;
    if (aspect < REF) {
      const half = THREE.MathUtils.degToRad(fov / 2);
      const hTan = Math.tan(half) * REF; // tan połowy poziomego kąta przy 16:10
      const need = Math.atan(hTan / aspect) * 2;
      // w środku mieszkania nie ma miejsca na cofanie: szerszy obiektyw; na zewnątrz – węższy i cofnięcie
      const maxV = THREE.MathUtils.degToRad(lerp(88, 62, c.outside));
      const v = Math.min(need, maxV);
      fov = THREE.MathUtils.radToDeg(v);
      const gotH = Math.tan(v / 2) * aspect;
      const back = hTan / gotH; // ≥ 1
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
        for (const k in m) if (m[k] && m[k].isTexture) m[k].dispose();
        m.dispose();
      }
    });
    aoU.uAO.value.dispose();
    aoU.uAO2.value.dispose();
    envRT.dispose();
  }

  return { scene, camera, update, setAspect, needsTime, dispose, state: S };
}
