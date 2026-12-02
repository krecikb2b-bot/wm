// Mapa obszaru: najechanie lub fokus na miejscowość z listy podświetla jej punkt na mapie i odwrotnie.
export function initMap() {
  const map = document.querySelector('[data-map]');
  if (!map) return;
  const list = document.querySelectorAll('.places [data-place]');
  const set = (i, on) =>
    document.querySelectorAll(`[data-place="${i}"]`).forEach((el) => el.classList.toggle('is-hot', on));
  [...list, ...map.querySelectorAll('[data-place]')].forEach((el) => {
    el.addEventListener('pointerenter', () => set(el.dataset.place, true));
    el.addEventListener('pointerleave', () => set(el.dataset.place, false));
  });
}
