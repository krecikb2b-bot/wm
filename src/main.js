// Strona główna: nawigacja, godziny, formularz, interfejs podróży i podłączenie sceny 3D (src/scene/index.js).
import { firma } from './config.js';
import { initNav } from './ui/nav.js';
import { initHours } from './ui/hours.js';
import { initForm } from './ui/form.js';
import { initJourneyUI } from './ui/journey-ui.js';
import { initMap } from './ui/map.js';

initNav();
initHours();
initForm(firma.telefon);
initMap();
const ui = initJourneyUI();

// Scena 3D. import.meta.glob nie wywraca builda, gdy pliku jeszcze nie ma:
// wtedy zwraca pusty obiekt i od razu pokazujemy statyczne tło.
const sceny = import.meta.glob('./scene/index.js');
const canvas = document.getElementById('scene');
const sections = document.querySelectorAll('[data-stage]');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;
const html = document.documentElement;

function pokazFallback() {
  html.classList.remove('has-3d');
  html.classList.add('no-3d');
  ui.ready();
  // public/fallback/<id>.webp renderuje sesja 1 ze swojej sceny; jeśli obrazu nie ma, zostaje jasne tło
  sections.forEach((s) => {
    const url = `${import.meta.env.BASE_URL}fallback/${s.dataset.stage}.webp`;
    const img = new Image();
    img.onload = () => {
      s.style.setProperty('--fallback', `url("${url}")`);
      s.dataset.fallback = '';
    };
    img.src = url;
  });
}

// GPU zgubił kontekst w trakcie: przechodzimy na obrazy
addEventListener('journey:fallback', pokazFallback);

async function startScene() {
  const load = sceny['./scene/index.js'];
  if (!load || !canvas) return pokazFallback();
  try {
    const { mountJourney } = await load();
    const res = await mountJourney(canvas, { sections, reducedMotion });
    if (!res || !res.ok) return pokazFallback();
    ui.setLenis(res.lenis);
    // jedna klatka na ułożenie pierwszego kadru, potem płynne odsłonięcie (CSS, ok. 0,9 s)
    requestAnimationFrame(() => {
      html.classList.add('has-3d');
      ui.ready();
    });
  } catch (err) {
    console.warn('Scena 3D nie wystartowała, pokazuję statyczne tło.', err);
    pokazFallback();
  }
}

// Najpierw tekst (pierwszy ekran czytelny bez 3D), scena po załadowaniu strony, gdy przeglądarka ma wolną chwilę.
// Dzięki temu przyciski „Zadzwoń” odpowiadają od razu, zanim ruszy ciężki start 3D.
const poLoad = () =>
  'requestIdleCallback' in window ? requestIdleCallback(startScene, { timeout: 1200 }) : setTimeout(startScene, 200);
if (document.readyState === 'complete') poLoad();
else addEventListener('load', poLoad, { once: true });
