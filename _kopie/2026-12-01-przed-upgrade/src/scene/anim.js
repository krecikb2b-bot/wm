// Drobne funkcje do animacji sterowanej postępem (wszystko deterministyczne: ten sam postęp = ten sam obraz).
export const clamp01 = (x) => (x < 0 ? 0 : x > 1 ? 1 : x);
/** Postęp lokalny w oknie [a, b]. */
export const win = (t, a, b) => clamp01((t - a) / (b - a));
export const smooth = (x) => x * x * (3 - 2 * x);
export const easeOut = (x) => 1 - Math.pow(1 - x, 3);
export const easeInOut = (x) => (x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2);
export const backOut = (x) => {
  const c1 = 1.5, c3 = c1 + 1;
  return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
};
export const lerp = (a, b, t) => a + (b - a) * t;
export function hash(n) {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
}
/** Okno i-tego z N elementów rozłożonych kaskadowo w [a, b], każdy trwa `dur` (ułamek całości). */
export function stagger(t, a, b, i, N, dur = 0.15) {
  const span = b - a;
  const start = a + (N <= 1 ? 0 : (i / (N - 1)) * span * (1 - dur));
  return clamp01((t - start) / (span * dur));
}
