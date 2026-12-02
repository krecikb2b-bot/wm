// Materiały z „wstrzykniętym” GLSL: ściana z maską postępu (ubytki → gładź → farba)
// oraz AO podłogi liczone we współrzędnych świata (bez cieni w czasie rzeczywistym).
import * as THREE from 'three';
import { H } from './layout.js';

const NOISE = /* glsl */ `
varying vec3 vWPos;
float jHash(vec3 p){ p = fract(p*0.3183099+0.1); p *= 17.0; return fract(p.x*p.y*p.z*(p.x+p.y+p.z)); }
float jNoise(vec3 x){
  vec3 i = floor(x); vec3 f = fract(x); f = f*f*(3.0-2.0*f);
  return mix(mix(mix(jHash(i),jHash(i+vec3(1,0,0)),f.x), mix(jHash(i+vec3(0,1,0)),jHash(i+vec3(1,1,0)),f.x),f.y),
             mix(mix(jHash(i+vec3(0,0,1)),jHash(i+vec3(1,0,1)),f.x), mix(jHash(i+vec3(0,1,1)),jHash(i+vec3(1,1,1)),f.x),f.y), f.z);
}
float jFbm(vec3 p){ float a=0.5, s=0.0; for(int i=0;i<4;i++){ s+=a*jNoise(p); p*=2.03; a*=0.5; } return s; }
float jFbm3(vec3 p){ return 0.5*jNoise(p) + 0.25*jNoise(p*2.03) + 0.125*jNoise(p*4.12) + 0.03125; }
`;

const WORLD_POS_VERTEX = /* glsl */ `
#include <project_vertex>
vec4 jWp = vec4(transformed, 1.0);
#ifdef USE_INSTANCING
  jWp = instanceMatrix * jWp;
#endif
vWPos = (modelMatrix * jWp).xyz;
`;

function addWorldPos(shader) {
  shader.vertexShader = 'varying vec3 vWPos;\n' + shader.vertexShader.replace('#include <project_vertex>', WORLD_POS_VERTEX);
}

/**
 * Ściana remontowana. `u` to wspólny obiekt uniformów (współdzielony przez wszystkie ściany pomieszczenia),
 * `paintColor` – kolor farby tej ściany.
 */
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

export function makeWallMaterial(u, paintColor, { side = THREE.FrontSide } = {}) {
  const m = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.92, metalness: 0, side });
  const own = { uPaintColor: { value: new THREE.Color(paintColor) }, uCeil: { value: H } };
  m.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, u, own);
    addWorldPos(shader);
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
${NOISE}
uniform float uFill, uSmooth, uPaint, uReach, uCeil, uDirt;
uniform vec3 uOrigin, uPaintColor;`,
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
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
  if (pm < 0.999) {
    float sm = 0.0;
    if (uSmooth > 0.0) {
      float sn = jFbm3(wp*1.4+1.7);
      sm = smoothstep(sn-0.06, sn, uSmooth*1.25-0.05);
    }
    vec3 old = vec3(0.0);
    if (sm < 0.999) {
      old = vec3(0.80,0.77,0.70) * (0.9 + 0.14*jFbm3(wp*0.9));
      float stain = smoothstep(0.56,0.70, jFbm3(wp*0.55+3.1)) * smoothstep(1.2, 2.5, wp.y) * uDirt;
      old = mix(old, vec3(0.64,0.55,0.40), stain*0.55);
      float peel = smoothstep(0.655,0.67, jFbm3(wp*1.7+7.0));
      old = mix(old, vec3(0.88,0.87,0.83), peel*0.55*uDirt);
      float holeN = jFbm(wp*3.2+11.0);
      float hole = smoothstep(0.665,0.69, holeN) * uDirt;
      float fillAmt = clamp(uFill*1.4 - jNoise(wp*2.0)*0.4, 0.0, 1.0);
      old = mix(old, old*0.86, (smoothstep(0.62,0.665,holeN)*uDirt - hole)*(1.0-fillAmt));
      old = mix(old, vec3(0.47,0.44,0.40), hole*(1.0-fillAmt));
      float patchM = smoothstep(0.6,0.645,holeN)*uDirt * fillAmt;
      old = mix(old, vec3(0.95,0.94,0.92), clamp(patchM,0.0,1.0));
    }
    col = mix(old, vec3(0.93,0.925,0.905)*(0.98+0.04*jNoise(wp*30.0)), sm);
    col = pow(col, vec3(2.2));
  }
  col = mix(col, uPaintColor*(1.0-0.16*wet), pm);
  float ao = mix(0.74, 1.0, smoothstep(0.0, 0.4, wp.y)) * mix(0.84, 1.0, smoothstep(0.0, 0.3, uCeil - wp.y));
  diffuseColor.rgb = col * ao;
}`,
      );
  };
  m.customProgramCacheKey = () => 'jwall';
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

export function patchFloorAO(material, u, key) {
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, u);
    addWorldPos(shader);
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
varying vec3 vWPos;
uniform sampler2D uAO, uAO2; uniform float uAOMix; uniform vec4 uAOBounds;`,
      )
      .replace(
        '#include <color_fragment>',
        `#include <color_fragment>
{ vec2 auv = (vWPos.xz - uAOBounds.xy) / uAOBounds.zw; auv.y = 1.0 - auv.y;
  float a = mix(texture2D(uAO, auv).r, texture2D(uAO2, auv).r, uAOMix);
  diffuseColor.rgb *= a; }`,
      );
  };
  material.customProgramCacheKey = () => 'jfloor-' + key;
  return material;
}
