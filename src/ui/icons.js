// Mikro-ikony narzędzi i etapów: jeden zestaw rysowany jedną kreską (24×24, obrys 1.6, zaokrąglone końce).
// Wszystkie mają ten sam ciężar optyczny i mieszczą się w polu 2–22 px. Kolor bierze z currentColor.

const svg = (body, cls = 'i') => `<svg class="${cls}" viewBox="0 0 24 24" aria-hidden="true" focusable="false">${body}</svg>`;

const P = {
  // etapy podróży
  przed: '<path d="M5 21V4.5a1 1 0 0 1 1-1h8.5a1 1 0 0 1 1 1V21"/><path d="M15.5 6.5l3.5-1v15l-3.5.5"/><path d="M3 21h18"/><path d="M12.5 12.5v1"/>',
  sciany: '<rect x="4" y="3.5" width="13" height="5" rx="1.2"/><path d="M17 6h2.5v4.5H11v3"/><path d="M10 13.5h2v7h-2z"/>',
  sufit: '<path d="M3 4.5h18"/><path d="M7 4.5v3h10v-3"/><path d="M12 7.5v3"/><path d="M8.5 15l-1.5 2.5M12 16v3M15.5 15l1.5 2.5"/><path d="M9 10.5h6"/>',
  podloga: '<path d="M3 9.5l9-5 9 5-9 5z"/><path d="M3 9.5v4l9 5 9-5v-4"/><path d="M7.5 7l9 5M12 14.5v4"/>',
  lazienka: '<rect x="3.5" y="3.5" width="17" height="17" rx="1.5"/><path d="M12 3.5v17M3.5 12h17"/><path d="M16.2 14.5c1 1.3 1.6 2.2 1.6 2.9a1.6 1.6 0 0 1-3.2 0c0-.7.6-1.6 1.6-2.9z"/>',
  po: '<path d="M3.5 11L12 4l8.5 7"/><path d="M5.5 9.5V20h13V9.5"/><path d="M9 14.5l2.2 2.2 4-4.2"/>',

  // narzędzia (sekcja sprzęt)
  szlifierka: '<circle cx="9" cy="14" r="5.5"/><circle cx="9" cy="14" r="1.6"/><path d="M12.5 9.7l4-4.2a2 2 0 0 1 2.8 0l.2.2a2 2 0 0 1 0 2.8l-4.2 4"/><path d="M20 6.5c1 .5 1.5 1.5 1.5 2.5V20"/>',
  agregat: '<path d="M4 8.5h10.5a2 2 0 0 1 2 2v1a2 2 0 0 1-2 2H11l-1.5 7H6.5l1-7H4z"/><path d="M16.5 10h3M19.5 7.5l1.5-1M19.5 12.5l1.5 1"/><path d="M9 8.5V5h3"/>',
  laser: '<rect x="8" y="9" width="8" height="8" rx="1.5"/><circle cx="12" cy="13" r="1.4"/><path d="M12 3v4M12 19v2M2.5 13H6M18 13h3.5"/><path d="M9 20.5h6"/>',
  poziomica: '<rect x="2.5" y="8.5" width="19" height="7" rx="1.5"/><rect x="9.5" y="10.5" width="5" height="3" rx="1.5"/><path d="M12 10.5v3M5.5 8.5v2M18.5 8.5v2"/>',

  // kroki współpracy
  telefon: '<path d="M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2"/>',
  miarka: '<rect x="3" y="7" width="15" height="10" rx="2"/><circle cx="10.5" cy="12" r="2.5"/><path d="M18 14h3.5v3"/>',
  kalendarz: '<rect x="3.5" y="5" width="17" height="15.5" rx="2"/><path d="M3.5 10h17M8 3v4M16 3v4"/><path d="M8 14h2M14 14h2M8 17h2"/>',
  odbior: '<path d="M12 3l7.5 3v5.5c0 4.5-3.2 8-7.5 9.5-4.3-1.5-7.5-5-7.5-9.5V6z"/><path d="M8.5 12l2.5 2.5 4.5-5"/>',

  // drobne elementy interfejsu
  plus: '<path d="M12 5v14M5 12h14"/>',
  strzalka: '<path d="M5 12h14M13 6l6 6-6 6"/>',
  pinezka: '<path d="M12 21s-6.5-6-6.5-11a6.5 6.5 0 0 1 13 0c0 5-6.5 11-6.5 11z"/><circle cx="12" cy="10" r="2.3"/>',
  zdjecie: '<rect x="3" y="5" width="18" height="14" rx="2"/><circle cx="9" cy="10" r="1.8"/><path d="M21 15.5l-5-4.5-8.5 8"/>',
  zamknij: '<path d="M6 6l12 12M18 6L6 18"/>',
};

export const ico = (name, cls) => (P[name] ? svg(P[name], cls) : '');
