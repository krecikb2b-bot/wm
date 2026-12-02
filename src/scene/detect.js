// Czy to urządzenie udźwignie scenę? Bez importu three – plik jest lekki i ładuje się od razu.

export function prefersReducedMotion() {
  return typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;
}

/** @returns {{ ok: boolean, reason?: string, mobile: boolean, webgl2: boolean }} */
export function detectCapability() {
  const mobile = typeof matchMedia === 'function' && (matchMedia('(pointer: coarse)').matches || innerWidth < 768);
  const nav = typeof navigator !== 'undefined' ? navigator : {};
  if (nav.connection && nav.connection.saveData) return { ok: false, reason: 'save-data', mobile };
  if (nav.deviceMemory && nav.deviceMemory < 2) return { ok: false, reason: 'low-memory', mobile };
  if (nav.hardwareConcurrency && nav.hardwareConcurrency <= 2) return { ok: false, reason: 'low-cpu', mobile };

  let gl = null;
  const c = document.createElement('canvas');
  try {
    gl = c.getContext('webgl2', { failIfMajorPerformanceCaveat: true }) || c.getContext('webgl', { failIfMajorPerformanceCaveat: true });
  } catch {
    gl = null;
  }
  if (!gl) return { ok: false, reason: 'no-webgl', mobile };
  const webgl2 = typeof WebGL2RenderingContext !== 'undefined' && gl instanceof WebGL2RenderingContext;
  let renderer = '';
  const dbg = gl.getExtension('WEBGL_debug_renderer_info');
  if (dbg) renderer = String(gl.getParameter(dbg.UNMASKED_RENDERER_WEBGL) || '');
  const maxTex = gl.getParameter(gl.MAX_TEXTURE_SIZE);
  gl.getExtension('WEBGL_lose_context')?.loseContext();
  if (/swiftshader|llvmpipe|software|basic render/i.test(renderer)) return { ok: false, reason: 'software-gl', mobile, webgl2 };
  if (maxTex < 4096) return { ok: false, reason: 'weak-gpu', mobile, webgl2 };
  // stare, słabe GPU mobilne
  if (/Mali-4|Mali-T[67]|Adreno \(TM\) [345]\d\d|PowerVR SGX/i.test(renderer)) return { ok: false, reason: 'weak-gpu', mobile, webgl2 };
  return { ok: true, mobile, webgl2, renderer };
}
