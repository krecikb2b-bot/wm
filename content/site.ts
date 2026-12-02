/**
 * Treść strony. Zasada: niczego nie zmyślamy. Pola nieznane = null, a na stronie
 * wyświetlamy czytelny placeholder `[DO POTWIERDZENIA: …]` (docs/OPEN_QUESTIONS.md).
 * Teksty aktów to robocze propozycje z docs/STORYBOARD.md i docs/CREATIVE_DIRECTION.md.
 */
import type { ActId } from "@/components/visual";

export const tbc = (what: string) => `[DO POTWIERDZENIA: ${what}]`;

export interface Company {
  /** A1 */
  name: string | null;
  /** D1 — format do wyświetlenia, np. "+48 600 000 000" */
  phone: string | null;
  /** D1 / D2 */
  email: string | null;
  /** D1 */
  hours: string | null;
  /** B11 */
  area: string | null;
  /** A2 */
  address: string | null;
  /** A2 */
  nip: string | null;
  /** A3 — pełny adres, np. "https://example.pl" */
  url: string | null;
}

export const company: Company = {
  name: null,
  phone: null,
  email: null,
  hours: null,
  area: null,
  address: null,
  nip: null,
  url: null,
};

export const display = {
  name: company.name ?? tbc("nazwa firmy"),
  phone: company.phone ?? tbc("telefon"),
  email: company.email ?? tbc("e-mail"),
  hours: company.hours ?? tbc("godziny kontaktu"),
  area: company.area ?? tbc("obszar działania"),
  address: company.address ?? tbc("adres siedziby"),
  nip: company.nip ?? tbc("NIP"),
};

/** Telefon w formacie href (tylko cyfry i +). null, gdy numer nieznany. */
export const phoneHref = company.phone ? `tel:${company.phone.replace(/[^\d+]/g, "")}` : null;

export const tagline = "Kształtujemy teren. Zostawiamy zieleń.";
export const intro =
  "Wycinka i pielęgnacja drzew, roboty ziemne, zagospodarowanie terenu i nasadzenia — od surowego terenu do gotowej przestrzeni.";

export const seo = {
  title: `${display.name} · wycinka drzew, roboty ziemne, zieleń`,
  description:
    "Wycinka i pielęgnacja drzew, roboty ziemne i przygotowanie terenu, zagospodarowanie terenu, nasadzenia i budowa terenów zielonych. Dla klientów prywatnych i instytucji.",
};

export const nav = [
  { href: "#uslugi", label: "Usługi" },
  { href: "#jak-pracujemy", label: "Jak pracujemy" },
  { href: "#realizacje", label: "Realizacje" },
  { href: "#faq", label: "FAQ" },
  { href: "#kontakt", label: "Kontakt" },
] as const;

export interface Act {
  id: ActId;
  /** Kotwica sekcji */
  anchor: string;
  label: string;
  title: string;
  text: string;
  points: string[];
  /** Strefa tekstu nad obrazem (CREATIVE_DIRECTION §4) */
  zone: "center" | "left-bottom" | "left-middle";
  link?: { href: string; label: string };
}

export const acts: Act[] = [
  {
    id: "01-forest",
    anchor: "start",
    label: "Wycinka · Zieleń · Roboty ziemne · Parki",
    title: tagline,
    text: intro,
    points: [],
    zone: "center",
  },
  {
    id: "02-cut",
    anchor: "akt-wycinka",
    label: "Akt 02 — Wycinka",
    title: "Wycinka i pielęgnacja drzew",
    text: "Precyzyjna praca przy drzewie, z myślą o bezpieczeństwie ludzi i otoczenia.",
    points: ["Wycinka drzew", "Pielęgnacja drzew", "Prace związane z zielenią"],
    zone: "left-bottom",
    link: { href: "#uslugi", label: "Więcej o usłudze" },
  },
  {
    id: "03-earth",
    anchor: "akt-ziemia",
    label: "Akt 03 — Ziemia",
    title: "Roboty ziemne i przygotowanie terenu",
    text: "Ciężki sprzęt, przemieszczanie ziemi i niwelacja — teren gotowy pod inwestycję.",
    points: ["Roboty ziemne", "Niwelacja terenu", "Przygotowanie terenu pod inwestycję"],
    zone: "left-bottom",
    link: { href: "#uslugi", label: "Więcej o usłudze" },
  },
  {
    id: "04-build",
    anchor: "akt-teren",
    label: "Akt 04 — Teren",
    title: "Zagospodarowanie terenu",
    text: "Teren nabiera kształtu: ścieżki, infrastruktura parku, przemyślany układ.",
    points: ["Budowa ścieżek", "Kształtowanie przestrzeni", "Infrastruktura parku"],
    zone: "left-middle",
    link: { href: "#uslugi", label: "Więcej o usłudze" },
  },
  {
    id: "05-green",
    anchor: "akt-zielen",
    label: "Akt 05 — Zieleń",
    title: "Nasadzenia i pielęgnacja zieleni",
    text: "Nie tylko maszyny. Także wiedza o roślinach i spokojna praca przy zieleni.",
    points: ["Nasadzenia drzew", "Prace ogrodnicze", "Kształtowanie zieleni"],
    zone: "left-bottom",
    link: { href: "#uslugi", label: "Więcej o usłudze" },
  },
  {
    id: "06-park",
    anchor: "akt-park",
    label: "Akt 06 — Park",
    title: "Od surowego terenu do gotowej przestrzeni.",
    text: "Efekt końcowy: zielona, uporządkowana przestrzeń, z której korzystają ludzie.",
    points: ["Budowa parków i terenów zielonych"],
    zone: "center",
    link: { href: "#realizacje", label: "Zobacz realizacje" },
  },
];

export const contactAct = {
  id: "07-contact" as ActId,
  anchor: "kontakt",
  label: "Akt 07 — Kontakt",
  title: "Porozmawiajmy o Twoim terenie.",
  text: "Zapytania od klientów prywatnych, firm i instytucji. Opisz teren i zakres prac — odezwiemy się z odpowiedzią.",
};

/** Usługi — nazwy z briefu właściciela. Szczegółowy zakres: OPEN_QUESTIONS B1–B10. */
export const services = [
  {
    name: "Wycinka drzew",
    text: "Usuwanie drzew na działkach prywatnych i terenach inwestycyjnych.",
  },
  { name: "Pielęgnacja drzew", text: "Prace pielęgnacyjne przy drzewach i zieleni." },
  { name: "Roboty ziemne", text: "Prace koparkami i ciężkim sprzętem, przemieszczanie ziemi." },
  {
    name: "Niwelacja i przygotowanie terenu",
    text: "Wyrównanie i przygotowanie przestrzeni pod inwestycję.",
  },
  {
    name: "Zagospodarowanie terenu",
    text: "Ścieżki, kształtowanie przestrzeni, infrastruktura parku.",
  },
  {
    name: "Nasadzenia i prace ogrodnicze",
    text: "Sadzenie drzew i roślin, kształtowanie zieleni.",
  },
  {
    name: "Budowa parków i terenów zielonych",
    text: "Od surowego terenu do gotowej, zielonej przestrzeni.",
  },
] as const;

export const process = [
  {
    title: "Zapytanie",
    text: "Opisujesz teren, zakres prac i termin. Zdjęcia terenu bardzo pomagają.",
  },
  {
    title: "Oględziny i wycena",
    text: tbc("czy oględziny są bezpłatne i ile trwa przygotowanie wyceny"),
  },
  { title: "Realizacja", text: "Prace według uzgodnionego zakresu i harmonogramu." },
  { title: "Odbiór", text: "Uporządkowany teren i odbiór wykonanych prac." },
] as const;

/** C4 — tylko prawdziwe realizacje, za zgodą. Do tego czasu placeholdery. */
export const projects = [
  { place: tbc("miejsce"), year: tbc("rok"), scope: tbc("zakres"), client: tbc("typ klienta") },
  { place: tbc("miejsce"), year: tbc("rok"), scope: tbc("zakres"), client: tbc("typ klienta") },
  { place: tbc("miejsce"), year: tbc("rok"), scope: tbc("zakres"), client: tbc("typ klienta") },
] as const;

export const faq = [
  {
    q: "Na jakim obszarze pracujecie?",
    a: display.area,
  },
  {
    q: "Czy pracujecie dla klientów prywatnych i instytucji?",
    a: `Tak, przyjmujemy zapytania od klientów prywatnych, firm i instytucji. Szczegóły dotyczące przetargów: ${tbc("doświadczenie w przetargach publicznych")}.`,
  },
  {
    q: "Czy pomagacie w uzyskaniu zezwolenia na wycinkę?",
    a: tbc("czy firma pomaga w formalnościach"),
  },
  {
    q: "Co się dzieje z drewnem i urobkiem po pracach?",
    a: tbc("wywóz i utylizacja urobku/drewna, frezowanie pni"),
  },
  {
    q: "Jak przygotować zapytanie, żeby wycena była szybka?",
    a: "Podaj lokalizację, krótki opis prac, orientacyjny termin i — jeśli możesz — kilka zdjęć terenu.",
  },
  {
    q: "Ile kosztuje wycena?",
    a: tbc("zasady wyceny"),
  },
] as const;

export const clientTypes = ["Osoba prywatna", "Firma", "Instytucja"] as const;
