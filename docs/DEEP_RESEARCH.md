# DEEP_RESEARCH — synteza i rekomendacje (Etap 1)

Data: 2026-12-01 · Właściciel: AGENT 01 (Project Director)
Szczegóły: `DEEP_RESEARCH_VISUAL.md` · `DEEP_RESEARCH_TECH.md` · `DEEP_RESEARCH_AI_TOOLS.md` · źródła: `RESEARCH_SOURCES.md`

Oznaczenia: **[F]** fakt ze źródłem · **[S]** szacunek · **[R]** rekomendacja · **[W]** do weryfikacji przed decyzją

---

## 1. Najważniejsze wnioski w 10 punktach

1. **[R] Kierunek z briefu jest słuszny:** sekwencja klatek na canvasie sterowana scrollem, a nie wideo przewijane scrollem. [F] Zespół OPTIKKA (case study na Awwwards) przeszedł z wideo na ponad 1000 klatek WebP, bo wideo szarpało na mobile. Mieli też osobne zestawy klatek na desktop, tablet i mobile.
2. **[R] Architektura hybrydowa:** jeden przypięty canvas na całą historię i **osobna sekwencja klatek na każdy akt**. Każdy akt ma też wariant mobile (pion) o tej samej liczbie klatek. Treści są zwykłym HTML-em nad canvasem.
3. **[R] Oś emocjonalna to światło:** chłodna mgła o świcie → pełny, ciepły dzień w gotowym parku. Przejścia między aktami robi „zasłona” z mgły, trocin lub pyłu. Taka zasłona ukrywa też szwy między sekwencjami AI.
4. **[R] Proporcja obraz/tekst ok. 80/20 w części filmowej.** W każdej scenie etykieta, nagłówek i 1–2 zdania. Konkrety biznesowe idą do zwykłej, szybkiej części ofertowej po historii.
5. **[F] Pamięć to główne ograniczenie techniczne.** Zdekodowana klatka 1920×1080 zajmuje ok. 7,9 MiB, więc 300 klatek to ok. 2,3 GiB. Nie da się trzymać wszystkiego w pamięci, potrzebne jest małe okno bitmap zwalnianych w locie. [F] iOS Safari ma twardy limit pamięci canvasów.
6. **[R] Stack:** Next.js (statyczny eksport) + React + TypeScript + Tailwind + GSAP/ScrollTrigger/useGSAP. W MVP bez Three.js, Lenisa i WebCodecs. [W] Dokładne wersje potwierdzić przez `npm view` przy instalacji.
7. **[R] Trzy poziomy urządzeń:** pełna sekwencja, lżejsza sekwencja i statyczne kadry. Statyczne kadry dostają też `prefers-reduced-motion` i tryb oszczędzania danych.
8. **[F/W] Rynek narzędzi AI zmienia się bardzo szybko.** Według doniesień Sora została zamknięta (03.2026). Liderem do wideo jest dziś Kling 4.0, tańszą opcją Gemini Omni od Google. Ceny i wersje trzeba potwierdzić u źródła przed zakupem.
9. **[R] Prawdziwe tam, gdzie chodzi o zaufanie, AI tam, gdzie chodzi o atmosferę.** Las, mgła i przejścia mogą być AI. Gotowy park, sprzęt i realizacje muszą być prawdziwe (dron, zdjęcia). Zbliżenie pilarki z trocinami najlepiej nagrać naprawdę w slow-motion albo zrobić hybrydę, bo przy scrollu w obie strony AI migocze.
10. **[F] AI Act art. 50 obowiązuje od 2.08.2026.** Materiały AI na stronie oznaczamy dyskretnie jako wizualizację. Strona nie może przedstawiać AI jako realizacji firmy.

---

## 2. Rekomendowana architektura (skrót)

```
<body>
 ├─ <img fetchpriority="high"> poster aktu 01 (LCP), potem canvas go zastępuje
 ├─ <canvas> sticky, fullscreen, jeden na całą historię
 ├─ <section data-act="01..06"> HTML z treścią; każda ma ScrollTrigger (scrub ~0.5)
 │     └─ progress → numer klatki aktywnej sekwencji
 ├─ SequenceEngine
 │     ├─ Worker: fetch → createImageBitmap (dekodowanie poza głównym wątkiem)
 │     ├─ cache L1: pliki skompresowane / cache L2: okno zdekodowanych bitmap (close())
 │     ├─ ładowanie progresywne: co 8. → co 4. → co 2. → wszystkie
 │     ├─ prefetch kolejnego aktu po ~50% bieżącego
 │     └─ przy szybkim scrollu: najbliższa załadowana klatka
 ├─ DeviceTier: high / mid / static (deviceMemory, saveData, reduced-motion, pomiar FPS)
 └─ Część biznesowa: usługi · realizacje · przetargi/instytucje · o firmie · kontakt
```

**Budżety startowe [S]** (do potwierdzenia w prototypie):

| | Desktop | Mobile |
|---|---|---|
| Rozdzielczość klatki | 1600×900 | 720×1280 (pion) |
| Klatek na akt | 60–90 | 40–60 |
| Łączna waga sekwencji | ~35 MB (stopniowo) | ~13 MB |
| Okno bitmap w pamięci | 24 (~132 MiB) | 16 (~56 MiB) |
| Pierwsze wrażenie | ≤ 1,5 MB | ≤ 0,8 MB |

---

## 3. Rekomendowany pipeline produkcji wizualnej

Bible wizualna → klatki kluczowe osobno 16:9 i 9:16 → **akceptacja** → image-to-video, w którym ostatnia klatka aktu N jest pierwszą klatką aktu N+1 → upscaling → deflicker i stabilizacja → ostrożna interpolacja (nie na trocinach) → wspólny LUT/grading → mastery PNG/TIFF → eksport WebP/AVIF.

| | Premium | Budżet |
|---|---|---|
| Stills | Nano Banana 2, Kling Image | Nano Banana 2 / FLUX.2 |
| Wideo | Kling 4.0 (+ Runway Aleph do poprawek) | Gemini Omni Flash / Kling Pro |
| Post | Topaz Video Pro, DaVinci Resolve Studio | RIFE, Resolve (darmowy) |
| Koszt narzędzi [S] | 600–1500 USD | 150–400 USD |

[W] Wszystkie nazwy, wersje i ceny trzeba sprawdzić przed zakupem. Rynek zmienia się z miesiąca na miesiąc.

---

## 4. Korekty storyboardu po researchu [R]

- **Akt 02 (pilarka):** zostaje kulminacją, ale produkcja jest hybrydowa: prawdziwe nagranie slow-motion + AI do otoczenia. Trociny lecące w kamerę są też naturalną „zasłoną” przejścia do aktu 03.
- **Akt 03→04:** przejście przez pył z ziemi i podniesienie kamery z poziomu gruntu do ujęcia z góry. Ten sam ruch kamery spina oba akty.
- **Akt 06 (park):** jeśli to możliwe, prawdziwy dron nad realizacją Wojtka. To najmocniejszy dowód w całej historii.
- **Nowe elementy:** możliwość pominięcia intro, stały przycisk „Zadzwoń / Wycena”, nawigacja z 3–4 linkami.
- Po akcie 06, a przed kontaktem: **szybka część ofertowa** (usługi, realizacje, współpraca z instytucjami) jako zwykły, zwarty HTML.

---

## 5. Agenci — stan faktyczny

- Wszystkie trzy obszary researchu przeszły przez **prawdziwych subagentów** uruchomionych w tle w tej sesji. Pierwsze podejście przerwał limit użycia, drugie się udało.
- Na laptopie rekomenduję: AGENT 01 to główna sesja Claude Code w folderze projektu. AGENT 02 (kreatywny) i AGENT 03 (frontend) jako subagenci z osobnymi instrukcjami w `.claude/agents/`, albo jako osobne sesje, jeśli będzie trzeba. Instrukcje wejdą do `EXECUTION_MASTER_PROMPT.md`.
- Ze względu na limity agentów lepiej uruchamiać **pojedynczo lub parami**, nie wszystkich naraz.

---

## 6. Ryzyka (top 5)

1. Pamięć i stabilność na iOS Safari → małe okno bitmap, wariant mobile, poziomy urządzeń.
2. Migotanie i niespójność AI między aktami → klatki kluczowe first/last, deflicker, zasłony przejść, nagranie prawdziwe tam, gdzie AI nie daje rady.
3. Waga strony i LCP → poster jako `<img>`, ładowanie progresywne, AVIF/WebP.
4. Brak prawdziwych materiałów i danych firmy → `OPEN_QUESTIONS.md`, placeholdery, nic nie zmyślamy.
5. Niestabilność rynku AI → archiwizacja masterów, promptów i klatek kluczowych.

## 7. Następny krok

Etap 2: `CREATIVE_DIRECTION.md`, `STORYBOARD.md`, `TECHNICAL_ARCHITECTURE.md`, potem `EXECUTION_MASTER_PROMPT.md`. Równolegle (na laptopie) prototyp silnika na jednej testowej sekwencji.
