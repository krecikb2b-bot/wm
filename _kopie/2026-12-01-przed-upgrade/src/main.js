// Strona główna: nawigacja, godziny, formularz i podłączenie sceny 3D (sesja A, src/scene/index.js).
import { firma } from './config.js';
import { initNav } from './ui/nav.js';
import { initHours } from './ui/hours.js';
import { initForm } from './ui/form.js';

initNav();
initHours();
initForm(firma.telefon);

// Scena 3D. import.meta.glob nie wywraca builda, gdy pliku jeszcze nie ma:
// wtedy zwraca pusty obiekt i od razu pokazujemy statyczne tło.
const sceny = import.meta.glob('./scene/index.js');
const canvas = document.getElementById('scene');
const sections = document.querySelectorAll('[data-stage]');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)').matches;

function pokazFallback() {
  document.documentElement.classList.add('no-3d');
  // public/fallback/<id>.webp renderuje sesja A ze swojej sceny; jeśli obrazu nie ma, zostaje jasne tło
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

async function startScene() {
  const load = sceny['./scene/index.js'];
  if (!load || !canvas) return pokazFallback();
  try {
    const { mountJourney } = await load();
    const res = await mountJourney(canvas, { sections, reducedMotion });
    if (!res || !res.ok) pokazFallback();
    else document.documentElement.classList.add('has-3d');
  } catch (err) {
    console.warn('Scena 3D nie wystartowała, pokazuję statyczne tło.', err);
    pokazFallback();
  }
}

// Najpierw tekst (pierwszy ekran czytelny bez 3D), scena po załadowaniu strony.
if (document.readyState === 'complete') startScene();
else addEventListener('load', startScene, { once: true });
