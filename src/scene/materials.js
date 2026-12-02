// Materiały z „wstrzykniętym” GLSL:
//  • ściana remontowana: maska postępu (ubytki → gips → gładź → farba) mieszająca prawdziwe tekstury CC0
//    (zniszczony tynk, gładź, faktura wałka) – albedo, normal i chropowatość; rzut z pozycji w świecie;
//  • deski (stare i nowe): przesunięcie UV per instancja, V-fuga i faza krawędzi w shaderze, AO podłogi;
//  • płytki: faza krawędzi, mikrofalowanie szkliwa, połysk.
import * as THREE from 'three';
import { H } from './layout.js';

const NOISE = /* glsl */ `
float jHash(vec3 p){ p = fract(p*0.3183099+0.1); p *= 17.0; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
float jNoise(vec3 x){
  vec3 i = floor(x); vec3 f = fract(x); f = f*f*(3.0-2.0*f);
  return mix(mix(mix(jHash(i),jHash(i+vec3(1,0,0)),f.x), mix(jHash(i+vec3(0,1,0)),jHash(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(jHash(i+vec3(0,0,1)),jHash(i+vec3(1,0,1)),f.x), mix(jHash(i+vec3(0,1,1)),jHash(i+vec3(1,1,1)),f.x),f.y), f.z);
}
float jFbm(vec3 p){ float a=0.5, s=0.0; for(int i=0;i<4;i++){ s+=a*jNoise(p); p*=2.03; a*=0.5; } return s; }
float jFbm3(vec3 p){ return 0.5*jNoise(p) + 0.25*jNoise(p*2.03) + 0.125*jNoise(p*4.12) + 0.03125; }
vec3 jUnpackN(vec4 t, float s){ vec3 n = t.xyz*2.0-1.0; n.xy *= s; return normalize(n); }
// mieszanie normalnych (whiteout)
vec3 jBlendN(vec3 a, vec3 b){ return normalize(vec3(a.xy + b.xy, a.z*b.z)); }
`;

const WORLD_VARYINGS = 'varying vec3 vWPos;\nvarying vec3 vWNrm;\n';
const WORLD_POS_VERTEX = /* glsl */ `
#include <project_vertex>
vec4 jWp = vec4(transformed, 1.0);
vec3 jWn = objectNormal;
#ifdef USE_INSTANCING
  jWp = instanceMatrix * jWp;
  jWn = mat3(instanceMatrix) * jWn;
#endif
vWPos = (modelMatrix * jWp).xyz;
vWNrm = normalize(mat3(modelMatrix) * jWn);
`;

function addWorldPos(shader) {
  shader.vertexShader = WORLD_VARYINGS + shader.vertexShader.replace('#include <project_vertex>', WORLD_POS_VERTEX);
  shader.fragmentShader = WORLD_VARYINGS + shader.fragmentShader;
}

/** Wspólne uniformy postępu dla wszystkich ścian jednego pomieszczenia. */
export function makeWallUniforms(origin, reach) {
  return {
    uFill: { value: 0 },
    uSmooth: { value: 0 },
    uPaint: { value: 0 },
    uDirt: { value: 1 },
    uOrigin: { value: origin.clone() },
    uReach: { value: reach },
  };
}

/** Tekstury ścian (wspólne): { oldD, oldN, skimN, rollerN } */
export function wallTextures(A) {
  return {
    uOldD: { value: A.tex.oldwall_d },
    uOldN: { value: A.tex.oldwall_n },
    uSkimN: { value: A.tex.skim_n },
    uRollN: { value: A.tex.roller_n },
  };
}

/**
 * Ściana remontowana. `u` – uniformy postępu pomieszczenia, `T` – tekstury, `paintColor` – kolor farby,
 * `sheen` – 0 mat (sufit), 1 satyna (ściany).
 */
export function makeWallMaterial(u, T, paintColor, { side = THREE.FrontSide, sheen = 1, oldTint = 0xe6d2a2 } = {}) {
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.9, metalness: 0, side });
  const own = {
    uPaintColor: { value: new THREE.Color(paintColor) },
    uOldTint: { value: new THREE.Color(oldTint) },
    uCeil: { value: H },
    uSheen: { value: sheen },
  };
  m.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, u, T, own);
    addWorldPos(shader);
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
${NOISE}
uniform float uFill, uSmooth, uPaint, uReach, uCeil, uDirt, uSheen;
uniform vec3 uOrigin, uPaintColor, uOldTint;
uniform sampler2D uOldD, uOldN, uSkimN, uRollN;`,
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
// układ odniesienia ściany w świecie: T poziomo, B w górę (dla sufitów/podłóg: T = x)
vec3 jN = normalize(vWNrm);
vec3 jT = abs(jN.y) > 0.5 ? vec3(1.0, 0.0, 0.0) : normalize(cross(vec3(0.0, 1.0, 0.0), jN));
vec3 jB = cross(jN, jT);
vec2 jUv = vec2(dot(vWPos, jT), dot(vWPos, jB));
vec3 jNt = vec3(0.0, 0.0, 1.0);
float jRough = 0.92;
{
  vec3 wp = vWPos;
  // kolejność od wierzchu: farba → gładź → stara ściana; zakryte warstwy nie są liczone
  float pm = 0.0, wet = 0.0;
  if (uPaint > 0.0) {
    float d = distance(wp, uOrigin)/uReach + (jFbm3(wp*2.4)-0.5)*0.12;
    float front = uPaint*1.18;
    pm = 1.0 - smoothstep(front-0.025, front, d);
    wet = smoothstep(front-0.09, front-0.01, d) * pm;
  }
  vec3 col = vec3(0.0);
  vec3 nUnder = vec3(0.0, 0.0, 1.0);
  float rUnder = 0.92;
  if (pm < 0.999) {
    float sm = 0.0;
    if (uSmooth > 0.0) {
      float sn = jFbm3(wp*1.4+1.7);
      sm = smoothstep(sn-0.06, sn, uSmooth*1.25-0.05);
    }
    vec3 old = vec3(0.0);
    vec3 nOld = vec3(0.0, 0.0, 1.0);
    if (sm < 0.999) {
      // stary tynk: prawdziwa tekstura (łuszcząca się farba), przebarwiona na pożółkłą biel
      vec2 ouv = jUv / 3.0;
      vec3 od = texture2D(uOldD, ouv).rgb;
      float ol = dot(od, vec3(0.299, 0.587, 0.114));
      old = uOldTint * (0.62 + 0.75*ol) * (0.94 + 0.1*jFbm3(wp*0.7));
      old = mix(old, od * vec3(1.25, 1.12, 0.9), 0.18);
      old = mix(vec3(ol*1.5) * uOldTint, old, uDirt);
      nOld = jUnpackN(texture2D(uOldN, ouv), 0.55 * uDirt + 0.2);
      // zacieki (woda z góry) i szarość w kątach
      float stain = smoothstep(0.56,0.70, jFbm3(wp*0.55+3.1)) * smoothstep(1.2, 2.5, wp.y) * uDirt;
      float drip = smoothstep(0.62, 0.8, jFbm3(vec3(jUv.x*7.0, wp.y*0.6, 0.0)+2.0)) * smoothstep(0.9, 2.5, wp.y);
      old = mix(old, old*vec3(0.78,0.68,0.52), clamp(stain*0.6 + drip*0.25*uDirt, 0.0, 1.0));
      // ubytki (dziury do żywego muru) i gips, który je zalewa
      float holeN = jFbm(wp*3.2+11.0);
      float hole = smoothstep(0.665,0.69, holeN) * uDirt;
      float fillAmt = clamp(uFill*1.4 - jNoise(wp*2.0)*0.4, 0.0, 1.0);
      float rim = (smoothstep(0.62,0.665,holeN)*uDirt - hole)*(1.0-fillAmt);
      old = mix(old, old*0.8, rim);
      old = mix(old, vec3(0.46,0.40,0.34)*(0.8+0.4*jNoise(wp*40.0)), hole*(1.0-fillAmt));
      nOld = normalize(mix(nOld, vec3(jNoise(wp*60.0)-0.5, jNoise(wp*60.0+3.0)-0.5, 0.6), hole*(1.0-fillAmt)*0.8));
      float patchM = clamp(smoothstep(0.6,0.645,holeN)*uDirt * fillAmt, 0.0, 1.0);
      old = mix(old, vec3(0.95,0.94,0.91), patchM);
      nOld = normalize(mix(nOld, jUnpackN(texture2D(uSkimN, jUv/0.9), 1.2), patchM));
    }
    // gładź: jasna, prawie płaska, matowa
    vec3 skim = vec3(0.925,0.918,0.895)*(0.975+0.05*jNoise(wp*24.0));
    vec3 nSkim = jUnpackN(texture2D(uSkimN, jUv/1.6), 0.55);
    col = mix(old, skim, sm);
    nUnder = normalize(mix(nOld, nSkim, sm));
    rUnder = mix(0.95, 0.9, sm);
  }
  // farba: kolor + faktura wałka (normal), satyna; mokra krawędź ciemniejsza i błyszcząca
  vec3 nRoll = jUnpackN(texture2D(uRollN, jUv/0.75), 0.42);
  vec3 nPaint = jBlendN(nRoll, jUnpackN(texture2D(uSkimN, jUv/1.6), 0.3));
  float tone = 0.97 + 0.04*jFbm3(vec3(jUv*3.0, 0.0));
  col = mix(col, uPaintColor*tone*(1.0-0.18*wet), pm);
  jNt = normalize(mix(nUnder, nPaint, pm));
  jRough = mix(rUnder, mix(0.92, 0.72, uSheen) - 0.28*wet, pm);
  // delikatne przyciemnienie przy podłodze i suficie (AO dalekiego planu, którego SSAO nie łapie)
  float ao = mix(0.82, 1.0, smoothstep(0.0, 0.35, wp.y)) * mix(0.88, 1.0, smoothstep(0.0, 0.25, uCeil - wp.y));
  diffuseColor.rgb = col * ao;
}`,
      )
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = jRough;')
      .replace(
        '#include <normal_fragment_maps>',
        `#include <normal_fragment_maps>
{
  vec3 nw = normalize(jT * jNt.x + jB * jNt.y + jN * jNt.z);
  normal = normalize((viewMatrix * vec4(nw, 0.0)).xyz);
}`,
      );
  };
  m.customProgramCacheKey = () => 'jwall2';
  m.userData.own = own;
  return m;
}

/** AO podłogi z tekstury w płaszczyźnie xz. `u` – wspólne uniformy (uAO, uAO2, uAOMix, uAOBounds). */
export function makeFloorAOUniforms(aoTex, aoTex2) {
  const b = aoTex.userData.bounds;
  return {
    uAO: { value: aoTex },
    uAO2: { value: aoTex2 },
    uAOMix: { value: 0 },
    uAOBounds: { value: new THREE.Vector4(b.x0, b.z0, b.x1 - b.x0, b.z1 - b.z0) },
  };
}

const FLOOR_AO_PARS = `
uniform sampler2D uAO, uAO2; uniform float uAOMix; uniform vec4 uAOBounds;`;
const FLOOR_AO = `
{ vec2 auv = (vWPos.xz - uAOBounds.xy) / uAOBounds.zw; auv.y = 1.0 - auv.y;
  float a = mix(texture2D(uAO, auv).r, texture2D(uAO2, auv).r, uAOMix);
  diffuseColor.rgb *= mix(1.0, a, 0.7); }`;

export function patchFloorAO(material, u, key) {
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, u);
    addWorldPos(shader);
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>${FLOOR_AO_PARS}`)
      .replace('#include <color_fragment>', `#include <color_fragment>${FLOOR_AO}`);
  };
  material.customProgramCacheKey = () => 'jfloor-' + key;
  return material;
}

/**
 * Deski (InstancedMesh z BoxGeometry 1×h×1): atrybut instancji aBoard = (offU, offV, długość, szerokość).
 * Tekstura dębu ma słoje wzdłuż V, więc V biegnie wzdłuż deski. `texMeters` – ile metrów pokrywa tekstura.
 * `wear` > 0: przetarcia i rysy starych paneli.
 */
export function makeBoardMaterial(A, u, key, { tint = 0xffffff, wear = 0, texMeters = 1.1, roughness = 1, bevel = 0.0022 } = {}) {
  const m = new THREE.MeshStandardMaterial({
    color: tint,
    map: A.tex.oak_d,
    normalMap: A.tex.oak_n,
    roughnessMap: A.tex.oak_r,
    roughness,
    normalScale: new THREE.Vector2(0.6, 0.6),
  });
  m.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, u, { uWear: { value: wear }, uBevel: { value: bevel } });
    addWorldPos(shader);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nattribute vec4 aBoard;\nvarying vec2 vBUv;\nvarying vec2 vBSize;')
      .replace(
        '#include <uv_vertex>',
        `#include <uv_vertex>
vBUv = uv; vBSize = aBoard.zw;
{ vec2 b = vec2(uv.y * aBoard.w, uv.x * aBoard.z) / ${texMeters.toFixed(3)} + aBoard.xy;
  vMapUv = b; vNormalMapUv = b; vRoughnessMapUv = b; }`,
      );
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\n${NOISE}${FLOOR_AO_PARS}\nuniform float uWear, uBevel;\nvarying vec2 vBUv;\nvarying vec2 vBSize;`)
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
// odległość do krawędzi deski w metrach → V-fuga i faza
vec2 jE = min(vBUv, 1.0 - vBUv) * vBSize;
float jEdge = min(jE.x, jE.y);
float jBev = 1.0 - smoothstep(0.0, uBevel, jEdge);
vec2 jDir = vec2(vBUv.x < 0.5 ? -1.0 : 1.0, vBUv.y < 0.5 ? 1.0 : -1.0) * step(jE.xy, jE.yx);
diffuseColor.rgb *= mix(1.0, 0.42, pow(jBev, 2.0));
${FLOOR_AO}
float jWearM = 0.0;
if (uWear > 0.0) {
  // przetarcia w ciągach komunikacyjnych + rysy
  float path = smoothstep(0.35, 0.75, jFbm3(vWPos*vec3(0.9, 0.0, 0.9)+2.0));
  float scr = smoothstep(0.82, 0.9, jNoise(vec3(vWPos.x*90.0, 0.0, vWPos.z*6.0))) * jNoise(vWPos*3.0);
  jWearM = clamp(path*0.8 + scr, 0.0, 1.0) * uWear;
  diffuseColor.rgb = mix(diffuseColor.rgb, diffuseColor.rgb*vec3(1.35,1.25,1.1)+0.05, jWearM*0.55);
}`,
      )
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = clamp(roughnessFactor + jWearM*0.25 + jBev*0.2, 0.05, 1.0);')
      .replace(
        '#include <normal_fragment_maps>',
        `#include <normal_fragment_maps>
{ // faza: pochyl normalną w stronę krawędzi (w przestrzeni widoku przez dFdx pozycji – płaskie deski)
  vec3 tb = vec3(jDir.x, 0.0, jDir.y);
  vec3 bentW = normalize(vec3(0.0, 1.0, 0.0) + tb * jBev * 0.9);
  vec3 bentV = normalize((viewMatrix * vec4(bentW, 0.0)).xyz);
  normal = normalize(mix(normal, bentV, jBev * 0.85));
}`,
      );
  };
  m.customProgramCacheKey = () => 'jboard-' + key;
  return m;
}

/** Płytki (InstancedMesh, BoxGeometry 1×1×grub.): faza na krawędzi lica, falowanie szkliwa, połysk. */
export function makeTileMaterial({ roughness = 0.14, bevel = 0.004, size = new THREE.Vector2(0.6, 0.3), wave = 1, faceAxis = 'z' } = {}) {
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness, metalness: 0 });
  m.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, { uBevel: { value: bevel }, uWave: { value: wave }, uTSize: { value: size } });
    addWorldPos(shader);
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vTUv;\nvarying vec3 vTLocalN;')
      .replace('#include <uv_vertex>', '#include <uv_vertex>\nvTUv = uv; vTLocalN = normal;');
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\n${NOISE}\nuniform float uBevel, uWave; uniform vec2 uTSize;\nvarying vec2 vTUv;\nvarying vec3 vTLocalN;`)
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
float jFace = step(0.5, abs(vTLocalN.${faceAxis}));
vec2 jE = min(vTUv, 1.0 - vTUv) * uTSize;
float jBev = (1.0 - smoothstep(0.0, uBevel, min(jE.x, jE.y))) * jFace;
diffuseColor.rgb *= mix(1.0, 0.86, jBev);`,
      )
      .replace('#include <roughnessmap_fragment>', '#include <roughnessmap_fragment>\nroughnessFactor = clamp(roughnessFactor + jBev*0.15 + (jNoise(vWPos*80.0)-0.5)*0.04, 0.04, 1.0);')
      .replace(
        '#include <normal_fragment_maps>',
        `#include <normal_fragment_maps>
{
  vec3 wn = normalize(vWNrm);
  vec3 t = abs(wn.y) > 0.5 ? vec3(1.0,0.0,0.0) : normalize(cross(vec3(0.0,1.0,0.0), wn));
  vec3 b = cross(wn, t);
  // falowanie szkliwa (odbicia „pływają” jak w prawdziwej ceramice)
  vec2 w = vec2(jNoise(vWPos*3.1) - 0.5, jNoise(vWPos*3.1 + 7.0) - 0.5) * 0.06 * uWave;
  vec2 dir = vec2(vTUv.x < 0.5 ? -1.0 : 1.0, vTUv.y < 0.5 ? -1.0 : 1.0) * step(jE.xy, jE.yx);
  vec2 nb = w + dir * jBev * 0.75;
  vec3 nw = normalize(wn + t * nb.x + b * nb.y);
  normal = normalize(mix(normal, (viewMatrix * vec4(nw, 0.0)).xyz, jFace));
}`,
      );
  };
  m.customProgramCacheKey = () => 'jtile-' + faceAxis;
  return m;
}
