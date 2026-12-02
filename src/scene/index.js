// Publiczne API sceny (umowa A ↔ B w BRIEF.md).
// Ten plik jest lekki: three, GSAP i Lenis ładują się dopiero wtedy, gdy urządzenie udźwignie scenę.
import { detectCapability, prefersReducedMotion } from './detect.js';

const FAIL = Object.freeze({ ok: false, destroy() {} });
let active = null;

/**
 * Montuje podróż 3D na podanym canvasie i wiąże ją ze scrollem sekcji [data-stage].
 * @param {HTMLCanvasElement} canvas
 * @param {{ sections?: NodeListOf<Element>|Element[], reducedMotion?: boolean, quality?: 'auto'|'high'|'mobile'|'lite' }} [opts]
 *   quality – domyślnie 'auto' (kalibracja); do testów także parametr adresu ?quality=lite
 * @returns {Promise<{ ok: boolean, destroy(): void, lenis?: import('lenis').default, reason?: string }>}
 */
export async function mountJourney(canvas, { sections, reducedMotion, quality } = {}) {
  const secs = Array.from(sections || document.querySelectorAll('[data-stage]'));
  if (!canvas || !secs.length) return { ...FAIL, reason: 'no-sections' };
  if (reducedMotion ?? prefersReducedMotion()) return { ...FAIL, reason: 'reduced-motion' };
  const cap = detectCapability();
  if (!cap.ok) return { ...FAIL, reason: cap.reason };

  if (active) active.destroy(); // jedna instancja (i jeden Lenis) na stronę
  try {
    const { startJourney } = await import('./journey.js');
    const q = quality || new URLSearchParams(location.search).get('quality') || 'auto';
    const j = await startJourney(canvas, secs, { mobile: cap.mobile, quality: ['high', 'mobile', 'lite'].includes(q) ? q : 'auto' });
    if (!j.ok) return { ...FAIL, reason: j.reason };
    active = j;
    const destroy = () => {
      j.destroy();
      if (active === j) active = null;
    };
    return { ok: true, destroy, lenis: j.lenis };
  } catch (err) {
    console.warn('[scene] nie udało się uruchomić sceny 3D:', err);
    return { ...FAIL, reason: 'error' };
  }
}
