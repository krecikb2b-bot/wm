// Generuje fragmenty HTML z danych w src/config.js.
// Używa tego plugin w vite.config.js (wstrzykuje treść przy budowaniu, żeby była w HTML dla SEO).
// Tu jest tylko tekst stron i układ; wszystkie dane firmy (telefon, ceny, godziny, miejscowości)
// pochodzą z configu.

import { firma, uslugi, etapy } from '../config.js';
import { ico } from './icons.js';
import { existsSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

export const esc = (s) =>
  String(s ?? '')
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');

const nbsp = (s) => esc(s).replace(/(\d) (\d)/g, '$1&nbsp;$2').replace(/ (zł|m²|mb|km|dni|godzin|mies\.)/g, '&nbsp;$1');

const telDigits = firma.telefonHref.replace(/^tel:/, '');
const rok = new Date().getFullYear();
const latPracy = rok - firma.odRoku;

const uslugiDla = (id) => uslugi.filter((u) => u.id === id);

// Prefiks linków do sekcji strony głównej: '' na stronie głównej, './' na podstronach.
let P = '';
export const setPrefix = (p) => {
  P = p;
};

// Ikony rysowane w kodzie (prosty obrys, jeden styl na stronie)
const ikona = {
  tel: '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2"/></svg>',
  wa: '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M3.5 20.5l1.3-4.2A8.5 8.5 0 1 1 8 19.4z"/><path d="M9 8.5c0 3 2.5 6 6 6.5l1.2-1.3-2-1-1 .8a5 5 0 0 1-2.2-2.2l.8-1-1-2z"/></svg>',
  msg: '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3c5 0 9 3.6 9 8.2s-4 8.2-9 8.2c-.9 0-1.8-.1-2.6-.3L5 21v-3.6A7.9 7.9 0 0 1 3 11.2C3 6.6 7 3 12 3z"/><path d="M7.5 13.5l3-3 2.5 2 3.5-3"/></svg>',
  zdj: '<svg class="i" viewBox="0 0 24 24" aria-hidden="true"><rect x="3" y="6" width="18" height="14" rx="2"/><path d="M8 6l1.5-2h5L16 6"/><circle cx="12" cy="13" r="3.5"/></svg>',
};

// ---------- przyciski (jedna treść na akcję w całej stronie) ----------
export const btnZadzwon = (extra = '') =>
  `<a class="btn btn--primary${extra}" href="${esc(firma.telefonHref)}" data-call>${ikona.tel}<span>Zadzwoń teraz</span></a>`;
const btnZdjecia = () => `<a class="btn btn--secondary" href="${P}#kontakt">${ikona.zdj}<span>Wyślij zdjęcia pokoju</span></a>`;
const btnWhatsApp = () =>
  firma.whatsapp
    ? `<a class="btn btn--secondary" href="${esc(firma.whatsapp)}" target="_blank" rel="noopener">${ikona.wa}<span>Napisz na WhatsApp</span></a>`
    : '';
const btnMessenger = () =>
  firma.messenger
    ? `<a class="btn btn--secondary" href="${esc(firma.messenger)}" target="_blank" rel="noopener">${ikona.msg}<span>Napisz na Messengerze</span></a>`
    : '';

// ---------- nagłówek ----------
export function renderLogo() {
  return `<a class="logo" href="${P}#start">
    <span class="mark" aria-hidden="true">ŁP</span>
    <span class="logo__txt"><span class="logo__name">${esc(firma.nazwa)}</span><span class="logo__sub">${esc(firma.podtytul)}</span></span><span class="vh">, strona główna</span>
  </a>`;
}

const navLinks = [
  ['#sciany', 'Usługi'],
  ['#przebieg', 'Przebieg'],
  ['#obszar', 'Obszar'],
  ['#pytania', 'Pytania'],
  ['#kontakt', 'Kontakt'],
];

export function renderHeader() {
  return `<header class="nav">
  <div class="wrap nav__in">
    <a class="skip" href="#tresc">Przejdź do treści</a>
    ${renderLogo()}
    <nav class="nav__links" aria-label="Główne">
      ${navLinks.map(([h, t]) => `<a href="${P}${h}">${t}</a>`).join('\n      ')}
    </nav>
    <div class="nav__act">
      <a class="nav__tel" href="${esc(firma.telefonHref)}">${nbsp(firma.telefon)}</a>
      ${btnZadzwon(' nav__btn')}
      <button class="btn btn--secondary nav__menu" type="button" aria-expanded="false" aria-controls="menu">Menu</button>
    </div>
  </div>
  <div class="sheet" id="menu" hidden>
    <nav aria-label="Menu na telefonie">
      ${navLinks.map(([h, t]) => `<a href="${P}${h}">${t}</a>`).join('\n      ')}
    </nav>
    <div class="sheet__foot">
      <p>${nbsp(firma.telefon)}</p>
      ${renderHours('sheet__hours')}
    </div>
  </div>
</header>`;
}

// ---------- godziny ----------
const dniMap = { 'pon–pt': 'mon-fri', sobota: 'sat', niedziela: 'sun' };
export function renderHours(cls = '') {
  return `<dl class="hours ${cls}" data-tz="Europe/Warsaw">
    ${firma.godziny
      .map(
        (g) =>
          `<div class="hours__row"><dt data-days="${dniMap[g.dni] || ''}">${esc(g.dni)}</dt><dd>${
            g.od ? `${esc(g.od)}–${esc(g.do)}` : 'nie pracuję'
          }</dd></div>`
      )
      .join('\n    ')}
  </dl>`;
}

// ---------- etapy podróży 3D ----------
// Nazwy etapów na osi podróży (kolejność i id z `etapy` w configu).
const nazwyEtapow = { przed: 'Przed', sciany: 'Ściany', sufit: 'Sufit', podloga: 'Podłoga', lazienka: 'Łazienka', po: 'Gotowe' };

const tekstyEtapow = {
  przed: null, // hero, osobno niżej
  sciany: {
    label: 'Ściany',
    h2: 'Gładzie i malowanie ścian',
    lead: 'Wypełniam ubytki, kładę gładź i szlifuję ją szlifierką z odkurzaczem, więc w mieszkaniu prawie nie ma pyłu.',
  },
  sufit: {
    label: 'Sufit',
    h2: 'Sufity podwieszane i oświetlenie',
    lead: 'Sufit z płyt g-k wyrównuje krzywy strop i chowa przewody. Od razu montuję w nim linie LED albo oczka.',
  },
  podloga: {
    label: 'Podłoga',
    h2: 'Panele, winyl i listwy',
    lead: 'Zdejmuję stare panele, kładę podkład i nowe deski. Listwy w narożnikach docinam pod kątem, bez szpar.',
  },
  lazienka: {
    label: 'Łazienka',
    h2: 'Płytki w łazience',
    lead: 'Kładę płytki na ścianach i podłodze. W strefie prysznica robię hydroizolację, żeby woda nie szła w ściany.',
  },
};

const dwieCyfry = (n) => String(n).padStart(2, '0');

// Cena z licznikiem: liczba w osobnym <span data-count>, reszta zwykłym tekstem.
// Bez JS (i dla wyszukiwarek) to zwykły tekst „od 32 zł/m²”.
const cenaHtml = (cena) => {
  const m = /^(.*?)(\d+(?: \d{3})*)(.*)$/.exec(cena);
  if (!m) return nbsp(cena);
  const liczba = m[2].trim();
  return `${nbsp(m[1]).replace(/ $/, "&nbsp;")}<span class="num" data-count="${liczba.replace(/\s/g, '')}">${nbsp(liczba)}</span>${nbsp(m[3])}`;
};

const rowsUslug = (lista) =>
  `<ul class="rows">
      ${lista
        .map(
          (u) => `<li class="rows__item">
        <div class="rows__top"><h3>${esc(u.nazwa)}</h3><span class="price">${cenaHtml(u.cena)}</span></div>
        <p>${esc(u.opis)}</p>
      </li>`
        )
        .join('\n      ')}
    </ul>`;

const notaCen = 'Ceny to robocizna brutto, bez materiału. Dokładną kwotę podaję po obejrzeniu mieszkania.';

const btnWiecej = (body) =>
  `<button class="stage__more" type="button" aria-expanded="false" aria-controls="${body}" hidden><span>Szczegóły</span>${ico('plus', 'i stage__more-ico')}</button>`;

// Górny wiersz karty: numer etapu, ikona, nazwa. Na telefonie także przycisk rozwijania arkusza.
function kartaGlowa(id, i, body) {
  return `<div class="stage__head">
        <p class="stage__no" aria-hidden="true">${dwieCyfry(i + 1)}<span>/${dwieCyfry(etapy.length)}</span></p>
        <p class="label stage__label">${ico(id, 'i stage__ico')}<span>${esc(nazwyEtapow[id] || id)}</span><span class="vh">, etap ${i + 1} z ${etapy.length}</span></p>
        ${btnWiecej(body)}
      </div>`;
}

// Skrót na zwiniętym arkuszu (telefon): pierwsza usługa i jej cena.
function kartaSkrot(lista) {
  const u = lista[0];
  if (!u) return '';
  return `<p class="stage__peek" aria-hidden="true"><span>${esc(u.nazwa)}</span><strong class="price">${cenaHtml(u.cena)}</strong></p>`;
}

function renderHero(i) {
  const odswiezenie = uslugiDla('po')[0];
  return `<section class="stage stage--left stage--hero" id="start" data-stage="przed" aria-labelledby="h1">
  <div class="wrap stage__in">
    <div class="card stage__card" data-sheet>
      <div class="stage__head">
        <p class="pill"><span class="pill__name">${esc(firma.nazwa)}, </span>${esc(firma.miasto)} i okolice do&nbsp;${firma.zasiegKm}&nbsp;km</p>
        ${btnWiecej('body-przed')}
      </div>
      <h1 id="h1">${esc(firma.podtytul)} w&nbsp;${esc(firma.miasto === 'Mikołów' ? 'Mikołowie' : firma.miasto)}</h1>
      <p class="fact">Bezpłatna wycena, start ${esc(firma.terminStartu)}.${odswiezenie ? ` ${esc(odswiezenie.nazwa)} <span class="price">${cenaHtml(odswiezenie.cena)}</span>.` : ''}</p>
      <div class="stage__body" id="body-przed"><div class="stage__body-in">
        <p class="lead">Gładzie, malowanie, sufity, podłogi i płytki w małych mieszkaniach. Wycenę robię na miejscu, a na pracę daję ${firma.gwarancjaMiesiecy}&nbsp;miesiące gwarancji.</p>
        <div class="btn-row">${btnZadzwon()}${btnZdjecia()}</div>
      </div></div>
    </div>
  </div>
</section>`;
}

function renderEtap(id, i) {
  const t = tekstyEtapow[id];
  const side = i % 2 === 0 ? 'left' : 'right';
  const lista = uslugiDla(id);
  return `<section class="stage stage--${side}" id="${id}" data-stage="${id}" aria-labelledby="h-${id}">
  <div class="wrap stage__in">
    <div class="card stage__card" data-sheet>
      ${kartaGlowa(id, i, `body-${id}`)}
      <h2 id="h-${id}">${esc(t.h2)}</h2>
      ${kartaSkrot(lista)}
      <div class="stage__body" id="body-${id}"><div class="stage__body-in">
        <p class="lead">${esc(t.lead)}</p>
        ${rowsUslug(lista)}
      </div></div>
    </div>
  </div>
</section>`;
}

function renderFinal(i) {
  const u = uslugiDla('po')[0];
  const side = i % 2 === 0 ? 'left' : 'right';
  return `<section class="stage stage--${side} stage--final" id="po" data-stage="po" aria-labelledby="h-po">
  <div class="wrap stage__in">
    <div class="card stage__card" data-sheet>
      ${kartaGlowa('po', i, 'body-po')}
      <h2 id="h-po">${u ? `${esc(u.nazwa.replace(/ \d.*$/, ''))} <span class="price">${cenaHtml(u.cena)}</span>` : 'Odświeżenie pokoju'}</h2>
      <div class="stage__body" id="body-po"><div class="stage__body-in">
        <p class="lead">${u ? `${esc(u.nazwa)}: ${esc(u.opis.charAt(0).toLowerCase() + u.opis.slice(1))}` : ''}</p>
        <p class="note">${notaCen}</p>
        <div class="btn-row">${btnZadzwon()}${btnZdjecia()}</div>
      </div></div>
    </div>
  </div>
</section>`;
}

// Oś podróży: pionowa na desktopie, pozioma na telefonie. Zwykłe linki do sekcji, więc działa też bez JS.
function renderRail() {
  return `<nav class="rail" aria-label="Etapy remontu" data-rail>
  <ol class="rail__list">
    ${etapy
      .map(
        (id, i) => `<li><a class="rail__item" href="#${id === 'przed' ? 'start' : id}" data-rail-item="${i}">
      <span class="rail__no">${dwieCyfry(i + 1)}</span><span class="rail__name">${esc(nazwyEtapow[id] || id)}</span><span class="rail__bar" aria-hidden="true"><i></i></span>
    </a></li>`
      )
      .join('\n    ')}
  </ol>
</nav>
<div class="loader" data-loader aria-hidden="true">
  <span class="loader__txt">Wczytuję mieszkanie 3D</span><span class="loader__pct" data-loader-pct></span>
  <span class="loader__bar"><i data-loader-bar></i></span>
</div>
<p class="scroll-hint" aria-hidden="true">${ico('strzalka', 'i scroll-hint__ico')}Przewiń, żeby zobaczyć remont</p>`;
}

export function renderStages() {
  return (
    renderRail() +
    '\n' +
    etapy
      .map((id, i) => (id === 'przed' ? renderHero(i) : id === 'po' ? renderFinal(i) : tekstyEtapow[id] ? renderEtap(id, i) : ''))
      .join('\n')
  );
}

// Obraz z renderu sceny (public/renders/<nazwa>.webp od sesji 1). Dopóki renderu nie ma,
// bierzemy kadr zastępczy etapu (public/fallback/<etap>.webp). Sprawdzane przy budowaniu.
const publicDir = resolve(dirname(fileURLToPath(import.meta.url)), '../../public');
function kadr(nazwa, etap) {
  if (existsSync(resolve(publicDir, 'renders', `${nazwa}.webp`))) return `${P}renders/${nazwa}.webp`;
  return `${P}fallback/${etap}.webp`;
}
const obraz = (src, alt, cls, w = 1600, h = 1000) =>
  `<img class="${cls}" src="${src}" alt="${esc(alt)}" width="${w}" height="${h}" loading="lazy" decoding="async">`;

// ---------- po podróży ----------
export function renderPrzebieg() {
  const kroki = [
    ['telefon', 'Dzwonisz albo wysyłasz zdjęcia', 'Pytam o metraż i o to, co chcesz zmienić. Po zdjęciach podaję wstępną cenę przez telefon.'],
    ['miarka', 'Bezpłatna wycena na miejscu', 'Przyjeżdżam, mierzę i mówię, ile to kosztuje i ile potrwa. Wycena do niczego nie zobowiązuje.'],
    ['kalendarz', 'Ustalamy termin', `Start ${esc(firma.terminStartu)}. Dostajesz listę materiałów i wiesz, kiedy skończę.`],
    ['odbior', 'Odbiór z gwarancją', `Oglądamy razem gotową pracę i poprawiam to, co trzeba. Na robociznę daję ${firma.gwarancjaMiesiecy}&nbsp;miesiące gwarancji.`],
  ];
  return `<section class="panel panel--seam" id="przebieg" aria-labelledby="h-przebieg">
  <div class="wrap">
    <h2 id="h-przebieg">Remont w czterech krokach</h2>
    <p class="sub">Od pierwszego telefonu do odbioru rozmawiasz cały czas ze mną, bez pośredników.</p>
    <ol class="steps">
      ${kroki
        .map(
          ([ic, h, p], i) => `<li class="step"><div class="step__top"><span class="step__ico">${ico(ic)}</span><span class="step__n" aria-hidden="true">${dwieCyfry(i + 1)}</span></div><h3>${h}</h3><p>${p}</p></li>`
        )
        .join('\n      ')}
    </ol>
  </div>
  <div class="wrap">
    <figure class="frame frame--wide">${obraz(kadr('salon', 'po'), 'Wizualizacja mieszkania po remoncie: zielona ściana, jasna podłoga z dębu, sofa i aneks kuchenny', 'frame__img')}</figure>
  </div>
</section>`;
}

const ikonySprzetu = ['szlifierka', 'agregat', 'laser', 'poziomica'];

export function renderSprzet() {
  const fakty = [
    [`od ${firma.odRoku}`, `pracuję w wykończeniach, to ${latPracy} lat`],
    [`${firma.gwarancjaMiesiecy} mies.`, 'gwarancji na robociznę'],
    ['0 zł', 'za wycenę na miejscu'],
  ];
  return `<section class="panel panel--alt" id="sprzet" aria-labelledby="h-sprzet">
  <div class="wrap split">
    <div>
      <h2 id="h-sprzet">Własny sprzęt na każdą robotę</h2>
      <p class="sub">Przyjeżdżam z kompletem narzędzi, więc nie czekamy na wypożyczalnię, a ściany i podłogi wychodzą równe.</p>
      <dl class="facts">
        ${fakty.map(([a, b]) => `<div><dt>${nbsp(a)}</dt><dd>${esc(b)}</dd></div>`).join('\n        ')}
      </dl>
    </div>
    <div class="split__side">
      <figure class="frame">${obraz(kadr('narzedzia', 'sciany'), 'Wizualizacja ściany w trakcie remontu: gładź, wiadro i narzędzia przy ścianie', 'frame__img')}</figure>
      <ul class="tools">
        ${firma.sprzet
          .map((s, i) => {
            const [a, ...b] = s.split(' – ');
            return `<li>${ico(ikonySprzetu[i] || 'poziomica', 'i tools__ico')}<div><strong>${esc(a.charAt(0).toUpperCase() + a.slice(1))}</strong>${b.length ? `<span>${esc(b.join(' – '))}</span>` : ''}</div></li>`;
          })
          .join('\n        ')}
      </ul>
    </div>
  </div>
</section>`;
}

// Przybliżone położenie miejscowości (stopnie WGS84) do stylizowanej mapy. Miejscowość z configu,
// której tu nie ma, zostaje na liście, a na mapie się nie pojawi.
const GEO = {
  Mikołów: [50.1705, 18.9036],
  'Łaziska Górne': [50.1497, 18.8432],
  Orzesze: [50.1466, 18.777],
  Tychy: [50.128, 18.996],
  Ornontowice: [50.194, 18.748],
  'Katowice-Ligota': [50.232, 18.972],
  'Katowice-Kostuchna': [50.188, 19.003],
};

const STRONA = { 'Łaziska Górne': 'dol', Orzesze: 'lewo', Ornontowice: 'lewo', Tychy: 'prawo', 'Katowice-Ligota': 'prawo', 'Katowice-Kostuchna': 'prawo' };

function renderMapa() {
  const c = GEO[firma.miasto];
  if (!c) return '';
  const R = firma.zasiegKm;
  const S = 10; // px na km
  const half = (R + 3) * S;
  const kx = 111.32 * Math.cos((c[0] * Math.PI) / 180);
  const pt = ([lat, lon]) => [Math.round((lon - c[1]) * kx * S), Math.round(-(lat - c[0]) * 110.57 * S)];
  // etykieta po stronie, gdzie jest więcej miejsca
  const miejsca = firma.obszar
    .map((m, i) => ({ m, i, p: GEO[m] && pt(GEO[m]) }))
    .filter((x) => x.p);
  const rings = [5, 10, 15, 20, 25].filter((r) => r <= R);
  return `<figure class="map" data-map>
    <svg viewBox="${-half} ${-half} ${half * 2} ${half * 2}" role="img" aria-labelledby="map-t">
      <title id="map-t">Mapa: ${esc(firma.miasto)} i miejscowości w promieniu ${R} km</title>
      <defs>
        <pattern id="map-grid" width="${S * 5}" height="${S * 5}" patternUnits="userSpaceOnUse" x="${-half}" y="${-half}">
          <path d="M ${S * 5} 0 L 0 0 0 ${S * 5}" class="map__grid"/>
        </pattern>
        <radialGradient id="map-glow"><stop offset="0" class="map__glow-a"/><stop offset="1" class="map__glow-b"/></radialGradient>
      </defs>
      <rect x="${-half}" y="${-half}" width="${half * 2}" height="${half * 2}" fill="url(#map-grid)"/>
      <circle r="${R * S}" fill="url(#map-glow)"/>
      ${rings.map((r) => `<circle r="${r * S}" class="map__ring${r === R ? ' map__ring--max' : ''}"/>`).join('')}
      <text x="0" y="${-R * S - 8}" class="map__km">${R} km</text>
      <text x="0" y="${-10 * S - 8}" class="map__km map__km--s">10 km</text>
      ${miejsca
        .map(({ m, i, p: [x, y] }) => {
          const glowne = m === firma.miasto;
          // strona etykiety: z tabeli (żeby się nie nakładały), domyślnie od środka mapy na zewnątrz
          const strona = glowne ? 'dol' : STRONA[m] || (x < 0 ? 'lewo' : 'prawo');
          const tx = strona === 'lewo' ? x - 12 : strona === 'prawo' ? x + 12 : x;
          const ty = strona === 'dol' ? y + (glowne ? 34 : 24) : strona === 'gora' ? y - 12 : y + 5;
          const anchor = strona === 'lewo' ? 'end' : strona === 'prawo' ? 'start' : 'middle';
          return `<g class="map__pt${glowne ? ' map__pt--home' : ''}" data-place="${i}">
        ${glowne ? `<circle r="15" class="map__home-bg"/><path d="M-7 1 0-6 7 1M-5-.5V7h10v-7.5" class="map__home"/>` : `<circle cx="${x}" cy="${y}" r="5" class="map__dot"/>`}
        <text x="${tx}" y="${ty}" text-anchor="${anchor}" class="map__label">${esc(m)}</text>
      </g>`;
        })
        .join('\n      ')}
      <g class="map__north" transform="translate(${half - 34} ${-half + 40})"><path d="M0-14 6 6 0 2-6 6z"/><text y="22" text-anchor="middle">N</text></g>
      <g class="map__scale" transform="translate(${-half + 24} ${half - 28})"><path d="M0 0v6h${S * 5}V0"/><text x="${S * 2.5}" y="-6" text-anchor="middle">5 km</text></g>
    </svg>
  </figure>`;
}

export function renderObszar() {
  return `<section class="panel" id="obszar" aria-labelledby="h-obszar">
  <div class="wrap split split--map">
    <div>
      <h2 id="h-obszar">${esc(firma.miasto)} i okolice do&nbsp;${firma.zasiegKm}&nbsp;km</h2>
      <p class="sub">Dojeżdżam do tych miejscowości bez dopłaty. Mieszkasz trochę dalej: zadzwoń, sprawdzę, czy dam radę.</p>
      <ul class="places">
        ${firma.obszar.map((m, i) => `<li data-place="${i}">${ico('pinezka', 'i places__ico')}${esc(m)}</li>`).join('\n        ')}
      </ul>
    </div>
    ${renderMapa()}
  </div>
</section>`;
}

export function renderFaq() {
  const odsw = uslugiDla('po')[0];
  const pyt = [
    ['Czy wycena kosztuje?', 'Nie. Przyjeżdżam, mierzę i podaję cenę na miejscu. Wycena do niczego nie zobowiązuje.'],
    ['Czy weźmiesz małe zlecenie, na przykład jeden pokój?', 'Tak. Odświeżenie jednego pokoju albo samo położenie paneli w przedpokoju to normalne zlecenie.'],
    [
      'Ile trwa odświeżenie pokoju?',
      odsw ? `${esc(odsw.nazwa)}: ${esc(odsw.opis.split('. ').pop().replace(/^./, (c) => c.toLowerCase()))} Dokładny czas podaję przy wycenie.` : 'Dokładny czas podaję przy wycenie.',
    ],
    ['Kto kupuje materiał?', 'Jak wolisz. Dostajesz ode mnie listę z ilościami i kupujesz sam albo kupuję ja i rozliczamy się według paragonów.'],
    ['Czy po szlifowaniu gładzi będzie wszędzie pył?', 'Szlifuję szlifierką podłączoną do odkurzacza, więc pyłu jest bardzo mało. Meble i podłogi i tak zabezpieczam folią.'],
    ['Jak długo czeka się na termin?', `${esc(firma.terminStartu.charAt(0).toUpperCase() + firma.terminStartu.slice(1))} od wyceny. Przy drobnych pracach czasem szybciej.`],
    ['Co obejmuje gwarancja?', `Robociznę przez ${firma.gwarancjaMiesiecy}&nbsp;miesiące. Jeśli coś odpadnie albo pęknie z mojej winy, przyjeżdżam i poprawiam bez opłat.`],
  ];
  return `<section class="panel panel--alt" id="pytania" aria-labelledby="h-pytania">
  <div class="wrap">
    <h2 id="h-pytania">Pytania o remont</h2>
    <div class="faq">
      ${pyt.map(([q, a]) => `<div class="faq__item"><h3>${q}</h3><p>${a}</p></div>`).join('\n      ')}
    </div>
  </div>
</section>`;
}

export function renderKontakt() {
  const miejscowosci = firma.obszar.map((m) => `<option value="${esc(m)}"></option>`).join('');
  return `<section class="panel" id="kontakt" aria-labelledby="h-kontakt">
  <div class="wrap split split--form">
    <div class="contact">
      <h2 id="h-kontakt">Oddzwonię w ciągu ${esc(firma.odpowiedzW)}</h2>
      <p class="sub">Zostaw numer i dołącz 1–3 zdjęcia pomieszczenia. Po zdjęciach podam wstępną cenę już przez telefon.</p>
      <p class="contact__tel"><a href="${esc(firma.telefonHref)}">${nbsp(firma.telefon)}</a></p>
      <div class="btn-col">${btnZadzwon()}${btnWhatsApp()}${btnMessenger()}</div>
      <h3 class="contact__h">Godziny pracy</h3>
      ${renderHours()}
      <p class="open-now" data-open-now></p>
    </div>
    <form class="form card" id="formularz" action="kontakt.php" method="post" enctype="multipart/form-data" novalidate>
      <h3 class="form__h">Formularz „oddzwonię”</h3>
      <div class="field">
        <label for="f-imie">Imię</label>
        <input id="f-imie" name="imie" type="text" autocomplete="given-name" required minlength="2" maxlength="60">
      </div>
      <div class="field">
        <label for="f-tel">Telefon</label>
        <input id="f-tel" name="telefon" type="tel" autocomplete="tel" inputmode="tel" required pattern="[0-9 +()\\-]{9,20}" maxlength="20">
      </div>
      <div class="field">
        <label for="f-miejsce">Miejscowość</label>
        <input id="f-miejsce" name="miejscowosc" type="text" list="lista-miejsc" autocomplete="address-level2" required minlength="2" maxlength="60">
        <datalist id="lista-miejsc">${miejscowosci}</datalist>
      </div>
      <div class="field">
        <label for="f-opis">Co jest do zrobienia</label>
        <textarea id="f-opis" name="opis" rows="4" required minlength="5" maxlength="2000" placeholder="Na przykład: pokój 12 m², gładź na dwóch ścianach, malowanie, nowe listwy"></textarea>
      </div>
      <div class="field">
        <label for="f-zdj">Zdjęcia pomieszczenia, 1–3 pliki (jpg, png, heic, razem do 8&nbsp;MB)</label>
        <input id="f-zdj" name="zdjecia[]" type="file" multiple accept="image/jpeg,image/png,image/heic,image/heif,.jpg,.jpeg,.png,.heic,.heif">
        <ul class="files"></ul>
        <p class="files__sum" aria-live="polite"></p>
      </div>
      <div class="hp" aria-hidden="true">
        <label for="f-www">Zostaw to pole puste</label>
        <input id="f-www" name="strona_www" type="text" tabindex="-1" autocomplete="off">
      </div>
      <div class="check">
        <input id="f-zgoda" name="zgoda" type="checkbox" value="1" required>
        <label for="f-zgoda">Zgadzam się, żeby ${esc(firma.nazwa)} użył moich danych i zdjęć do odpowiedzi na to zgłoszenie. Szczegóły w <a class="link" href="polityka-prywatnosci.html">polityce prywatności</a>.</label>
      </div>
      <button class="btn btn--primary btn--block" type="submit">Poproś o telefon</button>
      <p class="form__status" role="status" aria-live="polite"></p>
    </form>
  </div>
</section>`;
}

export function renderFooter() {
  return `<footer class="closing">
  <div class="wrap closing__in">
    <div>
      ${renderLogo()}
      <p class="closing__line">${esc(firma.podtytul)}: ściany, sufity, podłogi i łazienki. ${esc(firma.miasto)} i okolice do&nbsp;${firma.zasiegKm}&nbsp;km.</p>
    </div>
    <div>
      <h2 class="closing__h">Telefon</h2>
      <p><a class="link" href="${esc(firma.telefonHref)}">${nbsp(firma.telefon)}</a></p>
      ${firma.email ? `<p><a class="link" href="mailto:${esc(firma.email)}">Napisz e-mail</a></p>` : ''}
    </div>
    <div>
      <h2 class="closing__h">Godziny pracy</h2>
      ${renderHours()}
    </div>
  </div>
  <div class="wrap legal">
    <p>© ${rok} ${esc(firma.nazwa)}</p>
    <p><a class="link" href="polityka-prywatnosci.html">Polityka prywatności</a></p>
  </div>
</footer>`;
}

export function renderActionBar() {
  return `<nav class="actionbar" aria-label="Szybki kontakt">
  ${btnZadzwon()}
  ${firma.whatsapp ? `<a class="btn btn--secondary" href="${esc(firma.whatsapp)}" target="_blank" rel="noopener">${ikona.wa}<span>WhatsApp</span></a>` : btnZdjecia()}
</nav>`;
}

// ---------- head: meta, OG, schema.org ----------
function parseCena(cena) {
  const m = /od\s+([\d\s]+)\s*zł(?:\/(.+))?/.exec(cena);
  if (!m) return null;
  return { price: Number(m[1].replace(/\s/g, '')), unit: m[2] || null };
}

export function schemaOrg(siteUrl = '') {
  const dzienSchema = { 'pon–pt': ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'], sobota: ['Saturday'], niedziela: ['Sunday'] };
  const pad = (t) => (t.length === 4 ? '0' + t : t);
  const data = {
    '@context': 'https://schema.org',
    '@type': 'HomeAndConstructionBusiness',
    name: `${firma.nazwa}, ${firma.podtytul}`,
    description: `${firma.podtytul} w ${firma.miasto === 'Mikołów' ? 'Mikołowie' : firma.miasto} i okolicach: gładzie, malowanie, sufity podwieszane, panele, listwy i płytki. Bezpłatna wycena, ${firma.gwarancjaMiesiecy} miesiące gwarancji.`,
    telephone: telDigits,
    ...(firma.email ? { email: firma.email } : {}),
    ...(siteUrl
      ? { url: siteUrl, image: siteUrl.replace(/\/$/, '') + ogImage.path, logo: siteUrl.replace(/\/$/, '') + '/icons/icon-512.png' }
      : {}),
    foundingDate: String(firma.odRoku),
    founder: { '@type': 'Person', name: firma.nazwa },
    address: { '@type': 'PostalAddress', addressLocality: firma.miasto, addressRegion: 'śląskie', addressCountry: 'PL' },
    areaServed: firma.obszar.map((m) => ({ '@type': 'City', name: m })),
    openingHoursSpecification: firma.godziny
      .filter((g) => g.od)
      .map((g) => ({ '@type': 'OpeningHoursSpecification', dayOfWeek: dzienSchema[g.dni] || [], opens: pad(g.od), closes: pad(g.do) })),
    hasOfferCatalog: {
      '@type': 'OfferCatalog',
      name: 'Usługi wykończeniowe',
      itemListElement: uslugi.map((u) => {
        const p = parseCena(u.cena);
        return {
          '@type': 'Offer',
          itemOffered: { '@type': 'Service', name: u.nazwa, description: u.opis },
          ...(p
            ? {
                priceSpecification: {
                  '@type': 'UnitPriceSpecification',
                  minPrice: p.price,
                  priceCurrency: 'PLN',
                  ...(p.unit ? { unitText: p.unit } : {}),
                },
              }
            : {}),
        };
      }),
    },
  };
  return `<script type="application/ld+json">${JSON.stringify(data).replace(/</g, '\\u003c')}</script>`;
}

// Obraz do udostępniania: render od sesji 1 (public/og.jpg, 1200×630), a do tego czasu kadr „po”.
const ogImage = existsSync(resolve(publicDir, 'og.jpg'))
  ? { path: '/og.jpg', type: 'image/jpeg', w: 1200, h: 630 }
  : { path: '/fallback/po.webp', type: 'image/webp', w: 1280, h: 800 };

export function renderHead({ siteUrl = '', page = 'index' } = {}) {
  const base = siteUrl.replace(/\/$/, '');
  const miejsc = firma.miasto === 'Mikołów' ? 'Mikołowie' : firma.miasto;
  const title =
    page === 'index'
      ? `${firma.podtytul} ${firma.miasto}: gładzie, malowanie, panele | ${firma.nazwa}`
      : `Polityka prywatności | ${firma.nazwa}, ${firma.podtytul.toLowerCase()}`;
  const odsw = uslugiDla('po')[0];
  const desc =
    page === 'index'
      ? `${firma.podtytul} w ${miejsc} i okolicach do ${firma.zasiegKm} km: gładzie, malowanie, sufity g-k, panele, płytki. Bezpłatna wycena na miejscu${
          odsw ? `, ${odsw.nazwa.toLowerCase()} ${odsw.cena}` : ''
        }. Tel. ${firma.telefon}.`
      : `Jak ${firma.nazwa} używa danych z formularza kontaktowego i rozmów telefonicznych.`;
  const path = page === 'index' ? '/' : '/polityka-prywatnosci.html';
  return [
    `<title>${esc(title)}</title>`,
    `<meta name="description" content="${esc(desc)}">`,
    base ? `<link rel="canonical" href="${esc(base + path)}">` : '',
    `<meta property="og:type" content="website">`,
    `<meta property="og:locale" content="pl_PL">`,
    `<meta property="og:site_name" content="${esc(firma.nazwa)}, ${esc(firma.podtytul.toLowerCase())}">`,
    `<meta property="og:title" content="${esc(title)}">`,
    `<meta property="og:description" content="${esc(desc)}">`,
    base ? `<meta property="og:url" content="${esc(base + path)}">` : '',
    ...(base
      ? [
          `<meta property="og:image" content="${esc(base + ogImage.path)}">`,
          `<meta property="og:image:type" content="${ogImage.type}">`,
          `<meta property="og:image:width" content="${ogImage.w}">`,
          `<meta property="og:image:height" content="${ogImage.h}">`,
          `<meta property="og:image:alt" content="Wizualizacja mieszkania po remoncie: ${esc(firma.podtytul.toLowerCase())}, ${esc(firma.miasto)}">`,
        ]
      : []),
    `<meta name="twitter:card" content="summary_large_image">`,
    `<link rel="icon" href="/favicon.svg" type="image/svg+xml">`,
    `<link rel="icon" href="/favicon-32.png" type="image/png" sizes="32x32">`,
    `<link rel="apple-touch-icon" href="/icons/apple-touch-icon.png">`,
    `<link rel="manifest" href="/icons/site.webmanifest">`,
    page === 'index' ? schemaOrg(base) : '',
  ]
    .filter(Boolean)
    .join('\n    ');
}

// ---------- polityka prywatności ----------
export function renderPolityka() {
  const kontaktAdm = [
    `telefonicznie: <a class="link" href="${esc(firma.telefonHref)}">${nbsp(firma.telefon)}</a>`,
    firma.email ? `e-mailem: <a class="link" href="mailto:${esc(firma.email)}">${esc(firma.email)}</a>` : '',
  ]
    .filter(Boolean)
    .join(', ');
  return `<main id="tresc" class="doc">
  <div class="wrap measure">
    <p class="label"><a class="link" href="./">Wróć na stronę główną</a></p>
    <h1>Polityka prywatności</h1>
    <p class="sub">Krótko i prosto: jakie dane zbieram, po co, jak długo je trzymam i jakie masz prawa. Obowiązuje od 1 grudnia 2026 r.</p>

    <h2>Kto odpowiada za Twoje dane</h2>
    <p>Administratorem danych jest ${esc(firma.nazwa)}, jednoosobowa działalność gospodarcza (${esc(firma.podtytul.toLowerCase())}) z siedzibą w ${esc(firma.miasto === 'Mikołów' ? 'Mikołowie' : firma.miasto)}. W sprawie danych możesz się ze mną skontaktować ${kontaktAdm}.</p>

    <h2>Jakie dane zbieram</h2>
    <ul>
      <li>Z formularza „oddzwonię”: imię, numer telefonu, miejscowość, opis prac i zdjęcia pomieszczenia, jeśli je dołączysz.</li>
      <li>Z rozmowy telefonicznej, SMS-a, WhatsAppa${firma.messenger ? ' albo Messengera' : ''}: numer telefonu lub nazwę konta i to, co sam mi napiszesz lub powiesz.</li>
      <li>Przy zleceniu: dane potrzebne do umowy i rachunku, na przykład imię i nazwisko oraz adres, pod którym wykonuję pracę.</li>
    </ul>
    <p>Na zdjęciach pokazuj samo pomieszczenie. Nie potrzebuję zdjęć ludzi ani dokumentów.</p>

    <h2>Po co i na jakiej podstawie</h2>
    <ul>
      <li>Żeby oddzwonić, przygotować wycenę i umówić termin. To działania przed zawarciem umowy, na Twoją prośbę (art. 6 ust. 1 lit. b RODO).</li>
      <li>Żeby wykonać zlecenie i udzielić gwarancji (art. 6 ust. 1 lit. b RODO).</li>
      <li>Żeby wystawić rachunek lub fakturę i przechowywać dokumenty, bo wymagają tego przepisy podatkowe (art. 6 ust. 1 lit. c RODO).</li>
      <li>Żeby bronić się przed ewentualnymi roszczeniami (art. 6 ust. 1 lit. f RODO, mój uzasadniony interes).</li>
    </ul>

    <h2>Jak długo trzymam dane</h2>
    <ul>
      <li>Zgłoszenia, z których nie powstało zlecenie: do 12 miesięcy od ostatniego kontaktu, potem je usuwam.</li>
      <li>Dane ze zlecenia: przez okres gwarancji i przedawnienia roszczeń.</li>
      <li>Dokumenty księgowe: 5 lat od końca roku, w którym minął termin płatności podatku.</li>
    </ul>

    <h2>Kto jeszcze może zobaczyć dane</h2>
    <p>Nie sprzedaję i nie udostępniam danych do reklamy. Dostęp mogą mieć tylko firmy, z których usług korzystam: firma hostingowa, na której serwerze działa strona i skrzynka e-mail, oraz biuro rachunkowe, jeśli wystawiam fakturę. Gdy piszesz przez WhatsApp${firma.messenger ? ' lub Messengera' : ''}, wiadomości przechodzą przez serwery firmy Meta na jej zasadach.</p>
    <p>Strona wczytuje krój pisma Figtree z serwerów Google Fonts, więc Google widzi adres IP Twojej przeglądarki.</p>

    <h2>Pliki cookies i statystyki</h2>
    <p>Strona nie używa plików cookies do śledzenia ani reklam i nie ma narzędzi do statystyk odwiedzin.</p>

    <h2>Twoje prawa</h2>
    <p>Masz prawo wiedzieć, jakie dane o Tobie mam, poprawić je, usunąć, ograniczyć ich użycie, sprzeciwić się ich użyciu i dostać je w pliku. Jeśli dane były podane na podstawie zgody, możesz ją w każdej chwili wycofać, na przykład telefonicznie. Wystarczy, że się ze mną skontaktujesz.</p>
    <p>Jeśli uważasz, że używam danych niezgodnie z prawem, możesz złożyć skargę do Prezesa Urzędu Ochrony Danych Osobowych (ul. Stawki 2, 00-193 Warszawa, uodo.gov.pl).</p>

    <h2>Czy musisz podać dane</h2>
    <p>Nie musisz, ale bez numeru telefonu nie oddzwonię, a bez adresu nie przyjadę na wycenę. Nie podejmuję decyzji automatycznie i nie profiluję.</p>
  </div>
</main>`;
}
