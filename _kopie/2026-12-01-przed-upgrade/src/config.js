// Jedno źródło danych firmy. Wszystko poniżej jest WYMYŚLONE na potrzeby projektu
// (decyzja właściciela strony, 2026-12-01). Pola oznaczone ZAMIEŃ trzeba podmienić
// na prawdziwe przed publikacją.

export const firma = {
  nazwa: 'Łukasz Pawlik',
  podtytul: 'Wykończenia wnętrz',
  miasto: 'Mikołów',
  obszar: ['Mikołów', 'Łaziska Górne', 'Orzesze', 'Tychy', 'Ornontowice', 'Katowice-Ligota', 'Katowice-Kostuchna'],
  zasiegKm: 25,
  odRoku: 2012, // ZAMIEŃ, jeśli inaczej
  telefon: '+48 600 000 000', // ZAMIEŃ: numer zastępczy
  telefonHref: 'tel:+48600000000', // ZAMIEŃ
  whatsapp: 'https://wa.me/48600000000', // ZAMIEŃ
  messenger: '', // ZAMIEŃ: np. https://m.me/<strona>; pusty = przycisk ukryty
  email: 'kontakt@lukaszpawlik.example', // ZAMIEŃ po założeniu skrzynki na hostingu
  godziny: [
    { dni: 'pon–pt', od: '7:00', do: '17:00' },
    { dni: 'sobota', od: '8:00', do: '13:00' },
    { dni: 'niedziela', od: null, do: null },
  ],
  gwarancjaMiesiecy: 24,
  terminStartu: 'zwykle w ciągu 2–3 tygodni',
  odpowiedzW: '24 godziny',
  sprzet: [
    'szlifierka do gładzi z odkurzaczem – szlifowanie prawie bez pyłu',
    'agregat malarski do dużych powierzchni',
    'laser krzyżowy – proste ściany, sufity i listwy',
    'mieszadła, poziomice, pilarki do paneli i listew',
  ],
};

// Ceny „od” brutto, robocizna bez materiału. Wymyślone, realne dla Śląska w 2026 r. ZAMIEŃ po rozmowie z Łukaszem.
export const uslugi = [
  { id: 'sciany', nazwa: 'Gładzie gipsowe', cena: 'od 32 zł/m²', opis: 'Dwie warstwy, szlifowanie bez pyłu, gotowe pod malowanie.' },
  { id: 'sciany', nazwa: 'Malowanie ścian i sufitów', cena: 'od 16 zł/m²', opis: 'Gruntowanie i dwie warstwy farby, zabezpieczenie podłóg i okien w cenie.' },
  { id: 'sufit', nazwa: 'Sufity podwieszane z płyt g-k', cena: 'od 110 zł/m²', opis: 'Konstrukcja z profili, płyty, spoiny i otwory pod oświetlenie.' },
  { id: 'sufit', nazwa: 'Oświetlenie LED w suficie', cena: 'od 140 zł/mb', opis: 'Linie świetlne i oczka montowane w nowym suficie.' },
  { id: 'podloga', nazwa: 'Panele i winyl', cena: 'od 35 zł/m²', opis: 'Demontaż starych, podkład, ułożenie, docinki przy drzwiach.' },
  { id: 'podloga', nazwa: 'Listwy przypodłogowe', cena: 'od 18 zł/mb', opis: 'Klejone lub na klipsy, narożniki docinane pod kątem.' },
  { id: 'lazienka', nazwa: 'Płytki w łazience', cena: 'od 130 zł/m²', opis: 'Ściany i podłoga, hydroizolacja w strefie prysznica.' },
  { id: 'po', nazwa: 'Odświeżenie pokoju 12 m²', cena: 'od 1 900 zł', opis: 'Gładź w miejscach napraw, malowanie, nowe listwy. Zwykle 3–4 dni.' },
];

// Etapy podróży 3D, w tej kolejności przewijania. Nazwy (id) to umowa między sceną a treścią strony.
export const etapy = ['przed', 'sciany', 'sufit', 'podloga', 'lazienka', 'po'];
