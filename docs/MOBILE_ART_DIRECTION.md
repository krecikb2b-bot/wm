# MOBILE_ART_DIRECTION

Status: v1 · 2026-12-01 · Właściciel: AGENT 02 (obraz) + AGENT 03 (implementacja)

## Zasady
1. **Osobne kadry 9:16, nie przycięty desktop.** Każde ujęcie ma klatkę kluczową komponowaną pionowo. Punkt ogniskowy w górnych 55% kadru, dolne ~35% to spokojna strefa na tekst (ziemia, mgła, trawa).
2. **Ta sama liczba klatek co desktop w danym akcie** (wymóg silnika: wspólny postęp scrolla), ale mobile może używać `stride 2` (co druga klatka) na tier B.
3. **Mniej ruchu kamery w poziomie.** Pion lepiej znosi ruchy pionowe (tilt, crane) i najazdy. Panoramy poziome w desktopie → w mobile zamienione na powolny najazd.
4. **Zbliżenia mocniejsze niż na desktopie.** Mały ekran = detale (łańcuch, liście, ziemia na łyżce) robią większe wrażenie niż szerokie plany.

## Kadry per akt (mobile)
| Akt | Desktop | Mobile (zamiana) |
|---|---|---|
| 01 Las | szeroki plan, światło z lewej | wysoki pień + promień światła z góry, mgła na dole |
| 02 Cięcie | operator w planie średnim → zbliżenie | od razu plan bliski: ręce + pilarka, potem detal łańcucha |
| 03 Ziemia | szeroki plac robót | łyżka koparki z góry (crane down), ziemia spada w dół kadru |
| 04 Budowa | z ziemi → ujęcie z góry | ujęcie z góry (top-down) ścieżki jako pionowa linia |
| 05 Zieleń | ręce sadzące + otoczenie | ręce + sadzonka w pionie, liście na pierwszym planie |
| 06 Park | szeroki dron | dron top-down → tilt up do horyzontu |
| 07 Kontakt | park o zmierzchu | lampa / ławka w parku, dużo nieba na tekst |

## Tekst i UI
- Tekst zawsze w dolnej strefie, na scrimie (gradient z `forest-950` 0→70% od dołu, wysokość ~40% ekranu).
- Nagłówek akt ≤ 5 słów, opis 1 zdanie. Szczegóły w części ofertowej.
- Stały dolny pasek akcji (po minięciu hero): „Zadzwoń” + „Wycena”, wysokość 56 px, z safe-area-inset.
- Wysokość sceny `100svh`, nie `dvh` (patrz TECHNICAL_ARCHITECTURE).
- Obszary dotyku ≥ 44×44 px.

## Budżety mobile (start, do strojenia)
- Klatka 720×1280 WebP/AVIF, liczba klatek = desktop (propozycja 60–75 na akt, SCENE_SPECIFICATIONS §0.1), cel ~13–14 MB łącznie (≤ ~35 KB/klatkę), ładowane stopniowo.
- Obszar bezpieczny 9:16: x 0,10–0,90 (telefon 19,5:9) i y 0,125–0,875 (tablet w pionie 3:4) — SCENE_SPECIFICATIONS §0.3.
- Pierwsze wrażenie ≤ 0,8 MB (poster aktu 01 + fonty + krytyczny CSS/JS).
- Okno zdekodowanych bitmap: 16 (~56 MiB).
- Tier C (stare/słabe telefony, oszczędzanie danych, reduced motion): 1 statyczny kadr na akt.
