// Interfejs nad sceną 3D: oś podróży, arkusze etapów na telefonie, pasek kontaktu, ładowanie i liczniki cen.
// Działa też bez sceny (tryb fallback ze statycznymi obrazami): postęp liczy sam z pozycji sekcji,
// tym samym wzorem co scena (src/scene/README.md: etap biegnie od „góra sekcji na środku ekranu”
// do „dół sekcji na środku ekranu”, pierwsza sekcja od samej góry strony).

const clamp01 = (v) => (v < 0 ? 0 : v > 1 ? 1 : v);
const reduced = () => matchMedia('(prefers-reduced-motion: reduce)').matches;
const phone = matchMedia('(max-width: 639px)');

let lenis = null;
let sections = [];
let geo = []; // { top, start, end } dla każdej sekcji
let journeyEnd = 0;
let raf = 0;

function measure() {
  const ih = innerHeight;
  geo = sections.map((s, i) => {
    const top = s.getBoundingClientRect().top + scrollY;
    const start = Math.max(0, i === 0 ? top : top - ih / 2);
    const end = Math.max(start + 1, top + s.offsetHeight - ih / 2);
    return { top, start, end };
  });
  const last = sections[sections.length - 1];
  journeyEnd = last ? last.getBoundingClientRect().bottom + scrollY : 0;
}

function progress(y) {
  return geo.reduce((sum, g) => sum + clamp01((y - g.start) / (g.end - g.start)), 0);
}

// ---------- oś podróży ----------
function initRail() {
  const rail = document.querySelector('[data-rail]');
  if (!rail) return () => {};
  const items = [...rail.querySelectorAll('[data-rail-item]')];
  let last = -1;

  items.forEach((a, i) =>
    a.addEventListener('click', (e) => {
      const g = geo[i];
      if (!g) return;
      e.preventDefault();
      const y = i === 0 ? 0 : g.top;
      if (lenis) lenis.scrollTo(y, { duration: Math.min(2.4, 0.9 + Math.abs(y - scrollY) / 4000) });
      else scrollTo({ top: y, behavior: reduced() ? 'auto' : 'smooth' });
      // fokus na nagłówek etapu, żeby czytnik ekranu i klawiatura były tam, gdzie wzrok
      const h = sections[i]?.querySelector('h1, h2');
      if (h) {
        h.setAttribute('tabindex', '-1');
        h.focus({ preventScroll: true });
      }
    }),
  );

  return (P, y) => {
    const active = Math.min(items.length - 1, Math.floor(P));
    items.forEach((a, i) => a.style.setProperty('--p', clamp01(P - i).toFixed(3)));
    if (active !== last) {
      last = active;
      items.forEach((a, i) => {
        if (i === active) a.setAttribute('aria-current', 'step');
        else a.removeAttribute('aria-current');
        a.classList.toggle('is-done', i < active);
      });
    }
    // oś widać w czasie podróży; chowa się, gdy zaczynają się zwykłe sekcje
    const on = document.documentElement.matches('.has-3d, .no-3d') && y < journeyEnd - innerHeight * 0.6;
    rail.classList.toggle('is-on', on);
  };
}

// ---------- arkusze etapów (telefon) ----------
function initSheets() {
  const cards = [...document.querySelectorAll('[data-sheet]')];
  const close = (card) => {
    const b = card.querySelector('.stage__more');
    if (!b || !card.classList.contains('is-open')) return;
    card.classList.remove('is-open');
    b.setAttribute('aria-expanded', 'false');
    b.querySelector('span').textContent = 'Szczegóły';
  };
  cards.forEach((card) => {
    const b = card.querySelector('.stage__more');
    if (!b) return;
    b.hidden = false;
    b.addEventListener('click', () => {
      const open = !card.classList.contains('is-open');
      cards.forEach((c) => c !== card && close(c));
      card.classList.toggle('is-open', open);
      b.setAttribute('aria-expanded', String(open));
      b.querySelector('span').textContent = open ? 'Zwiń' : 'Szczegóły';
    });
    card.addEventListener('keydown', (e) => {
      if (e.key === 'Escape' && card.classList.contains('is-open')) {
        close(card);
        b.focus();
      }
    });
  });
  // arkusz zwija się sam, gdy jego etap schodzi z ekranu
  const io = new IntersectionObserver(
    (entries) => entries.forEach((en) => !en.isIntersecting && close(en.target.querySelector('[data-sheet]'))),
    { threshold: 0 },
  );
  cards.forEach((c) => io.observe(c.closest('section')));
}

// ---------- pasek Zadzwoń/WhatsApp (telefon): chowa się przy przewijaniu w dół ----------
function initBar() {
  const html = document.documentElement;
  let lastY = scrollY;
  let acc = 0;
  return (y) => {
    const dy = y - lastY;
    lastY = y;
    if (!phone.matches) return html.classList.remove('bar-off');
    // blisko góry i na końcu strony pasek jest zawsze
    const nearEnd = y + innerHeight > document.documentElement.scrollHeight - innerHeight * 0.5;
    if (y < 80 || nearEnd) {
      acc = 0;
      return html.classList.remove('bar-off');
    }
    acc = Math.sign(dy) === Math.sign(acc) ? acc + dy : dy;
    if (acc > 24) html.classList.add('bar-off');
    else if (acc < -24) html.classList.remove('bar-off');
  };
}

// ---------- liczniki cen ----------
const fmt = (n) => String(Math.round(n)).replace(/\B(?=(\d{3})+(?!\d))/g, ' ');
function initCounters() {
  const els = [...document.querySelectorAll('[data-count]')];
  if (!els.length || reduced() || !('IntersectionObserver' in window)) return;
  const io = new IntersectionObserver(
    (entries) =>
      entries.forEach((en) => {
        if (!en.isIntersecting) return;
        io.unobserve(en.target);
        const el = en.target;
        const to = Number(el.dataset.count);
        const final = el.textContent;
        // stała szerokość na czas liczenia, żeby tekst obok nie skakał
        el.style.minWidth = el.getBoundingClientRect().width + 'px';
        el.style.display = 'inline-block';
        el.style.textAlign = 'right';
        const t0 = performance.now();
        const dur = 900;
        const step = (now) => {
          const t = Math.min(1, (now - t0) / dur);
          const e = 1 - Math.pow(1 - t, 4);
          el.textContent = t < 1 ? fmt(to * e) : final;
          if (t < 1) requestAnimationFrame(step);
          else el.removeAttribute('style');
        };
        el.textContent = fmt(0);
        requestAnimationFrame(step);
      }),
    { threshold: 0.6, rootMargin: '0px 0px -10% 0px' },
  );
  els.forEach((el) => io.observe(el));
}

// ---------- ładowanie sceny ----------
function initLoader() {
  const el = document.querySelector('[data-loader]');
  const bar = el?.querySelector('[data-loader-bar]');
  const pct = el?.querySelector('[data-loader-pct]');
  if (!el) return { done() {} };
  el.classList.add('is-indeterminate');
  let shown = 0;
  addEventListener('journey:progress', (e) => {
    // kształt od sesji 1: { loaded, total, ratio }; akceptujemy też { progress }
    const d = e.detail || {};
    const p = clamp01(Number(d.ratio ?? d.progress ?? (d.total ? d.loaded / d.total : 0)) || 0);
    if (p < shown) return;
    shown = p;
    el.classList.remove('is-indeterminate');
    bar.parentElement.style.setProperty('--p', p.toFixed(3));
    bar.style.setProperty('--p', p.toFixed(3));
    pct.textContent = Math.round(p * 100) + '%';
  });
  return {
    done() {
      if (shown) {
        bar.style.setProperty('--p', '1');
        pct.textContent = '100%';
      }
      el.classList.add('is-done');
    },
  };
}

// ---------- start ----------
export function initJourneyUI() {
  sections = [...document.querySelectorAll('[data-stage]')];
  if (!sections.length) return { setLenis() {}, ready() {} };

  const updRail = initRail();
  const updBar = initBar();
  const hint = document.querySelector('.scroll-hint');
  initSheets();
  initCounters();
  const loader = initLoader();

  const update = () => {
    raf = 0;
    const y = scrollY;
    updRail(progress(y), y);
    updBar(y);
    hint?.classList.toggle('is-on', document.documentElement.classList.contains('has-3d') && y < 40);
  };
  const schedule = () => raf || (raf = requestAnimationFrame(update));

  // pierwszy pomiar po pierwszej klatce, żeby nie wymuszać układu strony w trakcie ładowania
  requestAnimationFrame(() => {
    measure();
    update();
  });
  addEventListener('scroll', schedule, { passive: true });
  addEventListener('resize', () => {
    measure();
    schedule();
  });
  new ResizeObserver(() => {
    measure();
    schedule();
  }).observe(document.body);
  document.fonts?.ready.then(() => {
    measure();
    schedule();
  });

  return {
    setLenis(l) {
      lenis = l || null;
      measure();
      schedule();
    },
    // scena gotowa albo wiadomo, że jej nie będzie
    ready() {
      loader.done();
      measure();
      schedule();
    },
  };
}
