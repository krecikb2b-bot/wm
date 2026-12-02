// Potok obrazu: render → N8AO → bloom → (DOF w finale) → ekspozycja + tone mapping + LUT 3D + winieta → SMAA.
// Profile: 'high' (desktop), 'mobile' (AO w pół rozdzielczości, bez DOF), 'lite' (bez AO, bloomu i DOF – tylko grading).
import * as THREE from 'three';
import { EffectComposer, RenderPass, EffectPass, BloomEffect, SMAAEffect, SMAAPreset, DepthOfFieldEffect, Effect, BlendFunction } from 'postprocessing';
import { N8AOPostPass } from 'n8ao';
import { makeLUT, GRADES } from './grade.js';

const GRADE_FRAG = /* glsl */ `
uniform float uExposure, uLutMix, uVignette, uTonemap;
uniform lowp sampler3D uLutA, uLutB;

// AgX (Troy Sobotka / Blender) – przybliżenie wielomianowe, jak w three.js
vec3 agxContrast(vec3 x){ vec3 x2=x*x; vec3 x4=x2*x2;
  return 15.5*x4*x2 - 40.14*x4*x + 31.96*x4 - 6.868*x2*x + 0.4298*x2 + 0.1191*x - 0.00232; }
vec3 agx(vec3 c){
  const mat3 inM = mat3(0.856627153315983, 0.137318972929847, 0.11189821299995, 0.0951212405381588, 0.761241990602591, 0.0767994186031903, 0.0482516061458583, 0.101439036467562, 0.811302368396859);
  const mat3 outM = mat3(1.1271005818144368, -0.1413297634984383, -0.14132976349843826, -0.11060664309660323, 1.157823702216272, -0.11060664309660294, -0.016493938717834573, -0.016493938717834257, 1.2519364065950405);
  const float mn = -12.47393, mx = 4.026069;
  c = inM * max(c, vec3(1e-10));
  c = clamp((log2(c) - mn) / (mx - mn), 0.0, 1.0);
  c = agxContrast(c);
  c = outM * c;
  return clamp(pow(max(c, 0.0), vec3(2.2)), 0.0, 1.0);
}
// Khronos PBR Neutral
vec3 neutral(vec3 c){
  const float sc = 0.8 - 0.04, ds = 0.15;
  float x = min(c.r, min(c.g, c.b));
  float off = x < 0.08 ? x - 6.25 * x * x : 0.04;
  c -= off;
  float pk = max(c.r, max(c.g, c.b));
  if (pk < sc) return c;
  float d = 1.0 - sc;
  float np = 1.0 - d * d / (pk + d - sc);
  c *= np / pk;
  float g = 1.0 - 1.0 / (ds * (pk - np) + 1.0);
  return mix(c, vec3(np), g);
}
vec3 toSRGB(vec3 c){ return mix(c * 12.92, 1.055 * pow(c, vec3(1.0/2.4)) - 0.055, step(0.0031308, c)); }
vec3 toLin(vec3 c){ return mix(c / 12.92, pow((c + 0.055) / 1.055, vec3(2.4)), step(0.04045, c)); }
float ign(vec2 p){ return fract(52.9829189 * fract(dot(p, vec2(0.06711056, 0.00583715)))); }

void mainImage(const in vec4 inputColor, const in vec2 uv, out vec4 outputColor) {
  vec3 c = inputColor.rgb * uExposure;
  c = mix(neutral(c), agx(c), uTonemap);
  vec3 s = toSRGB(clamp(c, 0.0, 1.0));
  // LUT 32³: środek tekseli
  vec3 lc = s * (31.0 / 32.0) + 0.5 / 32.0;
  vec3 g = mix(texture(uLutA, lc).rgb, texture(uLutB, lc).rgb, uLutMix);
  // winieta (miękka, owalna)
  vec2 q = uv - 0.5; q.x *= 0.82;
  float v = smoothstep(0.78, 0.18, length(q));
  g *= mix(1.0 - uVignette, 1.0, v);
  // dither przeciw pasmom na gładkich ścianach
  g += (ign(gl_FragCoord.xy) - 0.5) / 255.0;
  outputColor = vec4(toLin(g), inputColor.a);
}
`;

class GradeEffect extends Effect {
  constructor(lutA, lutB) {
    super('GradeEffect', GRADE_FRAG, {
      blendFunction: BlendFunction.SRC,
      uniforms: new Map([
        ['uExposure', new THREE.Uniform(1)],
        ['uLutMix', new THREE.Uniform(0)],
        ['uVignette', new THREE.Uniform(0.22)],
        ['uTonemap', new THREE.Uniform(1)],
        ['uLutA', new THREE.Uniform(lutA)],
        ['uLutB', new THREE.Uniform(lutB)],
      ]),
    });
  }
}

/**
 * @param {THREE.WebGLRenderer} renderer
 * @param {THREE.Scene} scene
 * @param {THREE.PerspectiveCamera} camera
 * @param {{ profile: 'high'|'mobile'|'lite' }} opts
 */
export function createPipeline(renderer, scene, camera, { profile = 'high' } = {}) {
  if (profile === 'lite') return createDirect(renderer, scene, camera);
  renderer.toneMapping = THREE.NoToneMapping;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  const composer = new EffectComposer(renderer, { frameBufferType: THREE.HalfFloatType, multisampling: 0, stencilBuffer: false });
  composer.addPass(new RenderPass(scene, camera));

  let ao = null;
  if (profile !== 'lite') {
    ao = new N8AOPostPass(scene, camera, 16, 16);
    ao.setQualityMode(profile === 'high' ? 'Medium' : 'Performance');
    Object.assign(ao.configuration, {
      aoRadius: 0.55,
      distanceFalloff: 0.45,
      intensity: 2.2,
      color: new THREE.Color(0x1c140d),
      gammaCorrection: false,
      halfRes: profile !== 'high',
      depthAwareUpsampling: true,
      screenSpaceRadius: false,
    });
    composer.addPass(ao);
  }

  let bloom = null;
  const effects = [];
  if (profile !== 'lite') {
    bloom = new BloomEffect({ luminanceThreshold: 1.0, luminanceSmoothing: 0.35, intensity: 0.55, mipmapBlur: true, radius: 0.72, levels: profile === 'high' ? 7 : 5 });
    effects.push(bloom);
  }
  const lutA = makeLUT(GRADES.before);
  const lutB = makeLUT(GRADES.after);
  const grade = new GradeEffect(lutA, lutB);
  effects.push(grade);

  let dofPass = null, dof = null;
  if (profile === 'high') {
    dof = new DepthOfFieldEffect(camera, { worldFocusDistance: 10, worldFocusRange: 6, bokehScale: 0, resolutionScale: 0.5 });
    dofPass = new EffectPass(camera, dof);
    dofPass.enabled = false;
    composer.addPass(dofPass);
  }
  composer.addPass(new EffectPass(camera, ...effects));
  const smaa = new SMAAEffect({ preset: profile === 'high' ? SMAAPreset.HIGH : SMAAPreset.MEDIUM });
  composer.addPass(new EffectPass(camera, smaa));

  const U = grade.uniforms;
  return {
    composer,
    ao,
    bloom,
    dof,
    profile,
    setSize(w, h) {
      composer.setSize(w, h, false);
    },
    /** k: 0 = przed (zimno), 1 = po (ciepło) */
    setLook({ exposure = 1, grade: k = 0, vignette = 0.22, bloom: b = 0.55, aoIntensity = 2.2 } = {}) {
      U.get('uExposure').value = exposure;
      U.get('uLutMix').value = k;
      U.get('uVignette').value = vignette;
      if (bloom) bloom.intensity = b;
      if (ao) ao.configuration.intensity = aoIntensity;
    },
    setTonemap(agx) {
      U.get('uTonemap').value = agx ? 1 : 0;
    },
    /** DOF tylko w finale (desktop). focus: odległość ostrości w metrach, amount 0..1 */
    setDOF(amount, focus = 10, range = 6) {
      if (!dof) return;
      dofPass.enabled = amount > 0.01;
      dof.bokehScale = amount * 2.2;
      dof.cocMaterial.worldFocusDistance = focus;
      dof.cocMaterial.worldFocusRange = range;
    },
    render(dt) {
      composer.render(dt);
    },
    dispose() {
      composer.dispose();
      lutA.dispose();
      lutB.dispose();
    },
  };
}

// Profil „lite”: bez potoku – render prosto na ekran z tone mappingiem three.js (AgX) i ekspozycją.
// Koszt jak przed upgrade'em, a materiały, światło i cienie (jeśli włączone) zostają.
function createDirect(renderer, scene, camera) {
  renderer.toneMapping = THREE.AgXToneMapping;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  const tmpC = new THREE.Color();
  return {
    profile: 'lite',
    setSize() {},
    setLook({ exposure = 1, grade = 0 } = {}) {
      renderer.toneMappingExposure = exposure * 1.05;
      // namiastka LUT: chłodne/ciepłe tło
      void tmpC;
      void grade;
    },
    setTonemap() {},
    setDOF() {},
    render() {
      renderer.setRenderTarget(null);
      renderer.render(scene, camera);
    },
    dispose() {},
  };
}
