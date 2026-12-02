# SCROLL_TIMELINE

Status: v1 · 2026-12-01 · Właściciel: AGENT 03 (implementacja), AGENT 02 (treść klatek)

## Zasada
Każdy akt to osobna sekcja `<section data-act>` o wysokości w `svh`, z własnym ScrollTriggerem (`scrub ~0.5`, `ease: "none"`). Postęp sekcji 0→1 mapuje się na klatki sekwencji tego aktu: `frame = round(progress × (frameCount − 1))`. Brak globalnej „jednej osi” — dzięki temu każdy akt można wymienić, przyciąć i ładować osobno, a scroll wstecz po prostu odwraca postęp.

## Tabela (start — długości do strojenia w prototypie)

| Akt | Sekcja (desktop) | Sekcja (mobile) | Klatki desktop / mobile | Teksty (wejście → wyjście, % postępu aktu) | Zasłona na końcu |
|---|---|---|---|---|---|
| 01 Las | 250svh | 200svh | 72 / 48 | hero widoczne 0–40%, gaśnie 40–55% | — (ciągłe ujęcie do polany) |
| 02 Cięcie | 350svh | 280svh | 90 / 60 | (a) 10–45%, (b) 55–85% | trociny 88–100% |
| 03 Ziemia | 300svh | 240svh | 80 / 54 | 15–75% | crane-up 85–100% |
| 04 Budowa | 250svh | 200svh | 72 / 48 | 15–75% | — (ciągły ruch) |
| 05 Zieleń | 250svh | 200svh | 72 / 48 | 15–75% | liście 85–100% |
| 06 Park | 300svh | 240svh | 90 / 60 | H2 30–90% | wyciemnienie do części ofertowej |
| 07 Kontakt | auto | auto | 1–20 / 1–20 | statycznie | — |

Szacunkowa łączna długość części filmowej: ~17 ekranów desktop, ~14 mobile **[S]**. Jeśli testy pokażą zmęczenie — skracamy akty 03/04 jako pierwsze.

## Reguły
- Tekst każdego aktu jest w DOM cały czas (SEO), animowany tylko opacity/transform zależnie od postępu.
- Wskaźnik rozdziałów odczytuje aktywny akt z `onToggle` ScrollTriggerów; klik → `scrollTo` początku sekcji.
- „Pomiń intro” → `scrollTo` części ofertowej, bez zatrzymywania silnika (silnik po prostu nie ładuje pominiętych aktów).
- Ładowanie: akt N+1 zaczyna się wczytywać przy 50% aktu N; przy szybkim scrollu rysujemy najbliższą załadowaną klatkę.
- Zero `preventDefault`, zero scroll-snap, zero pinowania z `pinSpacing` skaczącym przy resize — scena jest `position: sticky`.
