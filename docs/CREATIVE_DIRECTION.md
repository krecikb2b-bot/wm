# CREATIVE_DIRECTION

Status: v1 (propozycja do akceptacji) · 2026-12-01 · Właściciel: AGENT 02
Podstawa: `DEEP_RESEARCH_VISUAL.md`, `DEEP_RESEARCH.md`

## 1. Idea przewodnia

**„Od surowego terenu do gotowej przestrzeni.”**
Strona opowiada jedną transformację w jednym ujęciu kamery. Przez cały scroll zmienia się światło, od chłodnej, niebieskozielonej mgły przed świtem do ciepłego, pełnego dnia nad gotowym parkiem. Ta zmiana jest emocjonalnym kręgosłupem historii: każdy akt jest odrobinę jaśniejszy i cieplejszy od poprzedniego.

Ton: spokojny, pewny siebie, rzemieślniczy. Bez krzyku, bez wykrzykników. Firma, która wie, co robi.

**Robocze hasło (do akceptacji):** „Kształtujemy teren. Zostawiamy zieleń.” · alternatywy: „Od pierwszego cięcia do ostatniego nasadzenia.” / „Teren. Praca. Zieleń.”

## 2. Paleta

Kolory podstawowe (UI i tekst):

| Token | Hex | Użycie |
|---|---|---|
| `forest-950` | `#0B110D` | tło bazowe, czerń z zielenią |
| `forest-900` | `#121A15` | tła sekcji biznesowych |
| `forest-800` | `#1C2820` | karty, obramowania |
| `moss-600` | `#4E5B3A` | akcent stonowany (linie, ikony) |
| `olive-400` | `#8A8F5C` | akcent aktywny (hover, aktywny rozdział) |
| `stone-300` | `#BDB5A6` | tekst drugorzędny |
| `bone-100` | `#ECE8DF` | tekst główny (ciepła biel, nie #FFF) |
| `ember-500` | `#C8873A` | **jedyny** kolor CTA, używany oszczędnie (przycisk „Wycena”, aktywny stan) |

Zasada: maksymalnie 1 akcent ciepły na ekranie. Bez gradientów poza naturalnym przyciemnieniem obrazu (scrim pod tekstem).
Kontrast: `bone-100` na `forest-950` ≈ 15:1, `stone-300` na `forest-950` ≈ 9:1 (oba spełniają AA/AAA). **[W]** Zweryfikować narzędziem po wdrożeniu.

Grading obrazu (wspólny LUT, zmienny per akt):
| Akt | Temperatura | Kontrast | Nasycenie | Nastrój |
|---|---|---|---|---|
| 01 Las | zimna (~4500K), cyjan w cieniach | niski, dużo mgły | niskie | cisza, tajemnica |
| 02 Cięcie | neutralna, ciepłe refleksy na drewnie | wysoki, twarde światło | średnie | koncentracja, siła |
| 03 Ziemia | neutralno-ciepła, pył w kontrze | średni | średnie, ziemiste | skala, moc |
| 04 Budowa | ciepła (~5200K) | średni | rosnące | porządek |
| 05 Zieleń | ciepła, „złota” z gradingu i kontry (słońce wyżej niż w 04, patrz SCENE_SPECIFICATIONS §1.6) | miękki | wysokie zielenie | życie, troska |
| 06 Park | pełny ciepły dzień | zbalansowany | najwyższe | harmonia, finał |

## 3. Typografia

Propozycja (fonty darmowe, z polskimi znakami; **[W]** przed wdrożeniem sprawdzić ą ę ł ń ó ś ź ż w każdej grubości):

- **Display:** serif editorial o wysokim kontraście, np. *Fraunces* (zmienna oś optyczna) lub *Newsreader Display*. Tylko nagłówki aktów i hasła.
- **Tekst / UI:** grotesk, np. *Inter Tight* lub *Manrope*.
- **Etykiety:** ten sam grotesk, wersaliki, rozstrzelenie +0.14em, rozmiar 12–13 px (np. „AKT 02 — WYCINKA”).

Skala (fluid, `clamp`):
| Rola | Desktop | Mobile |
|---|---|---|
| H1 hero | 88–112 px / lh 0.95 | 44–52 px |
| H2 akt | 56–72 px / lh 1.0 | 34–40 px |
| H3 | 28–32 px | 22–24 px |
| Body | 18–19 px / lh 1.55 | 16–17 px |
| Label | 12–13 px caps | 11–12 px caps |

Zasada: w części filmowej nagłówek ≤ 6 słów, opis ≤ 2 zdania.

## 4. Siatka i marginesy

- Desktop: 12 kolumn, max 1440 px, marginesy 64–96 px, gutter 24 px.
- Tablet: 8 kolumn, marginesy 40 px.
- Mobile: 4 kolumny, marginesy 20 px.
- Rytm pionowy: wielokrotności 8 px; sekcje biznesowe 120–160 px odstępu (desktop), 72–96 px (mobile).
- Tekst nad obrazem zawsze w jednej z 3 stref: lewy dół, lewy środek, centrum (tylko hero i finał). Strefa zależy od kompozycji ujęcia: tekst nigdy nie zasłania punktu ogniskowego (piła, łyżka koparki).

## 5. Komponenty

- **Nawigacja:** logo/sygnet lewa strona; 3–4 linki (Usługi, Realizacje, O firmie, Kontakt); po prawej stały przycisk **„Wycena”** (`ember-500`) i ikona telefonu. Przy scrollu w dół nawigacja się chowa, przy scrollu w górę wraca. Mobile: logo + telefon + „Menu” (pełnoekranowe menu, ciemne).
- **Wskaźnik rozdziałów:** pionowa linia z 6 punktami (desktop, prawa krawędź). Aktywny akt podświetlony `olive-400`, punkty klikalne (skok do aktu). Mobile: cienki pasek postępu u góry.
- **„Pomiń intro”:** link w hero i we wskaźniku → skacze do części ofertowej.
- **Przyciski:** Primary = wypełnienie `ember-500`, tekst `forest-950`, prostokąt z promieniem 2 px. Secondary = obramowanie 1 px `bone-100/40`, hover wypełnienie `bone-100/8`. Link = podkreślenie rysujące się od lewej. Bez cieni, bez glassmorphismu.
- **Ikony:** liniowe, 1.5 px, 24 px, geometryczne (np. Lucide jako baza, ręcznie dopasowane). Bez kolorowych ikon.
- **Karty usług:** pełna szerokość wiersza, numer (01–08), nazwa, 1 zdanie, strzałka. Hover: pojawia się mały kadr z historii. Bez pudełek z cieniem.
- **Portfolio realizacji:** indeks w stylu studiów architektonicznych: lista wierszy (miejsce · rok · zakres · typ klienta), podgląd zdjęcia przy hover / tap. Strona realizacji: duże zdjęcie, przed/po (suwak), dane, galeria. **Tylko prawdziwe realizacje.**
- **Formularz:** 2 kroki. (1) Kim jesteś: osoba prywatna / firma / instytucja; czego dotyczy (multi-select usług). (2) Lokalizacja, opis, termin, zdjęcia terenu (opcjonalnie), kontakt. Duże pola, etykiety nad polami, walidacja inline, jasny komunikat sukcesu z czasem odpowiedzi `[DO POTWIERDZENIA]`.

## 6. Ruch i mikrointerakcje

- Jedna krzywa dla całego UI: `cubic-bezier(0.22, 1, 0.36, 1)`, czasy 400–700 ms.
- Teksty aktów: wejście opacity 0→1 + translateY 24→0 px, linie nagłówka z opóźnieniem 60 ms. Wyjście szybsze (250 ms). Przy scrollu wstecz odwrotnie: wszystko powiązane ze scrollem, bez „odpalania raz”.
- Przejścia między aktami w obrazie, nie w UI: **zasłony** (mgła → trociny → pył → światło). Tekst gaśnie przed zasłoną, wraca po niej.
- Bez: parallaxu na każdym elemencie, kursorów-magnesów, glitchy, scrolla poziomego, odliczania liczb „0→500 realizacji”.
- `prefers-reduced-motion`: tylko przejścia opacity, statyczne kadry.

## 7. Struktura strony (narracja + biznes)

1. **Hero / Akt 01:** las, hasło, 1 zdanie „czym się zajmujemy”, CTA „Wycena” + „Zobacz, jak pracujemy ↓”, „Pomiń intro”.
2. **Akty 02–06:** filmowa historia; w każdym akcie etykieta usługi + link „Więcej o usłudze”.
3. **Usługi:** indeks 6–8 usług (tylko potwierdzone, `OPEN_QUESTIONS` B).
4. **Realizacje:** indeks + 3 wyróżnione (gdy będą materiały; do tego czasu sekcja ukryta lub „wkrótce”, **nie fikcja**).
5. **Dla inwestorów i instytucji:** przetargi, dokumenty, zakres, uprawnienia (tylko potwierdzone).
6. **O firmie:** Wojtek, podejście, sprzęt (jeśli potwierdzony), obszar działania.
7. **Akt 07 / Kontakt:** spokojny kadr parku o zmierzchu, formularz, telefon, e-mail, obszar działania.
8. **Stopka:** dane firmy, polityka prywatności, informacja o wizualizacjach AI.

## 8. Oznaczanie AI

Dyskretny podpis w rogu kadrów generowanych („Wizualizacja”) oraz zdanie w stopce. Prawdziwe zdjęcia realizacji podpisane miejscem i rokiem, co dodatkowo buduje wiarygodność przez kontrast.

## 9. Czego unikamy (checklista QA)

Szablonowe sekcje „3 kolumny z ikonkami”, stockowe zdjęcia ludzi w kaskach, zielone gradienty, glassmorphism, więcej niż 1 kolor akcentu, teksty > 2 zdania na obrazie, tekst wpisany w obraz, fikcyjne liczby i opinie.
