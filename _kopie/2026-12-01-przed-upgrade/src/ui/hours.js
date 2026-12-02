// Zaznacza dzisiejszy wiersz w godzinach pracy i pisze, czy teraz pracuję.
// Bez JS godziny czytają się normalnie jako zwykła lista.
const DNI = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];
const NAZWY = { mon: 'w poniedziałek', tue: 'we wtorek', wed: 'w środę', thu: 'w czwartek', fri: 'w piątek', sat: 'w sobotę', sun: 'w niedzielę' };

function dniZ(spec) {
  const out = new Set();
  for (const part of spec.split(',')) {
    const [a, b] = part.trim().split('-');
    if (!a) continue;
    let i = DNI.indexOf(a);
    const j = DNI.indexOf(b || a);
    if (i < 0 || j < 0) continue;
    for (;;) {
      out.add(DNI[i]);
      if (i === j) break;
      i = (i + 1) % 7;
    }
  }
  return out;
}

const min = (t) => {
  const [h, m] = t.split(':').map(Number);
  return h * 60 + (m || 0);
};

function teraz(tz) {
  const parts = new Intl.DateTimeFormat('en-GB', { timeZone: tz, weekday: 'short', hour: '2-digit', minute: '2-digit', hourCycle: 'h23' }).formatToParts(new Date());
  const get = (t) => parts.find((p) => p.type === t)?.value;
  return { day: get('weekday').toLowerCase().slice(0, 3), minutes: Number(get('hour')) * 60 + Number(get('minute')) };
}

export function initHours() {
  const lists = document.querySelectorAll('dl.hours[data-tz]');
  if (!lists.length) return;
  const tz = lists[0].dataset.tz;
  const now = teraz(tz);

  // tabela: dzień -> { od, do } albo null
  const plan = {};
  lists[0].querySelectorAll('dt[data-days]').forEach((dt) => {
    const txt = dt.nextElementSibling?.textContent || '';
    const m = /(\d{1,2}:\d{2})\s*[–-]\s*(\d{1,2}:\d{2})/.exec(txt);
    for (const d of dniZ(dt.dataset.days)) plan[d] = m ? { od: m[1], do: m[2] } : null;
  });

  lists.forEach((dl) =>
    dl.querySelectorAll('dt[data-days]').forEach((dt) => {
      if (dniZ(dt.dataset.days).has(now.day)) dt.parentElement.classList.add('is-today');
    })
  );

  const out = document.querySelector('[data-open-now]');
  if (!out) return;
  const dzis = plan[now.day];
  if (dzis && now.minutes >= min(dzis.od) && now.minutes < min(dzis.do)) {
    out.textContent = `Teraz pracuję, telefon odbieram do ${dzis.do}.`;
    return;
  }
  // najbliższy dzień pracy
  const idx = DNI.indexOf(now.day);
  for (let k = 0; k < 8; k++) {
    const d = DNI[(idx + k) % 7];
    const p = plan[d];
    if (!p) continue;
    if (k === 0 && now.minutes >= min(p.od)) continue;
    const kiedy = k === 0 ? 'dziś' : k === 1 ? 'jutro' : NAZWY[d];
    out.textContent = `Teraz nie pracuję. Telefon odbieram ${kiedy} od ${p.od}.`;
    return;
  }
}
