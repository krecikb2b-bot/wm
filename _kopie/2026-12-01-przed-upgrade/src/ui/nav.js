// Menu na telefonie i tablecie: pełnoekranowy arkusz, zamyka się po każdym dotknięciu linku.
export function initNav() {
  const btn = document.querySelector('.nav__menu');
  const sheet = document.getElementById('menu');
  if (!btn || !sheet) return;

  const set = (open) => {
    sheet.hidden = !open;
    btn.setAttribute('aria-expanded', String(open));
    btn.textContent = open ? 'Zamknij' : 'Menu';
    document.documentElement.style.overflow = open ? 'hidden' : '';
  };

  btn.addEventListener('click', () => set(sheet.hidden));
  sheet.addEventListener('click', (e) => {
    if (e.target.closest('a') || e.target === sheet) set(false);
  });
  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && !sheet.hidden) {
      set(false);
      btn.focus();
    }
  });
  matchMedia('(min-width: 1024px)').addEventListener('change', (e) => e.matches && set(false));
}
