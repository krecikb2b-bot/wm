# PROJECT_MASTER_PLAN

Wersja 1 · 2026-12-01 · Właściciel: AGENT 01 (Project Director)
Źródło decyzji: `EXECUTION_MASTER_PROMPT.md` (ten plik go nie zastępuje — rozpisuje go na zadania, zależności i kryteria „gotowe”).

## 1. Cel i zakres
Filmowa strona sterowana scrollem dla firmy Wojtka Myśliwca: 6 aktów sekwencji obrazów na jednym sticky canvasie + część ofertowa w HTML + kontakt. Static export Next.js. Szczegóły: CREATIVE_DIRECTION, STORYBOARD, SCROLL_TIMELINE, TECHNICAL_ARCHITECTURE.

**Poza zakresem MVP:** Three.js/WebGL, Lenis, WebCodecs, CMS, wersje językowe (F2 otwarte), sklep/płatności.

## 2. Kamienie milowe i bramki
| ID | Kamień milowy | Bramka (warunek przejścia) | Status |
|---|---|---|---|
| M1 | Research + koncepcja (E1–E2) | dokumenty w `docs/` | ✅ |
| M2 | Prototyp silnika (E4.1–E4.3) | `/lab` działa na `npm run dev` i po `npm run build` | ⏳ |
| M3 | Bramka prototypu (E4.4) | wszystkie punkty §5 EXECUTION_MASTER_PROMPT zielone lub z akceptowanym planem poprawek | ⏳ |
| M4 | Pakiet produkcyjny AI (E5.1) | SCENE_SPECIFICATIONS + AI_GENERATION_PROMPTS + struktura `/assets-src` | ⏳ |
| M5 | Pierwszy prawdziwy akt (E5.2–E5.3) | keyframe zaakceptowany przez użytkownika; akt 01 w `/lab` | 🔒 czeka na E1/E2 + M3 |
| M6 | Pełna strona z placeholderami (E6) | wszystkie sekcje, CTA „Wycena” wszędzie, treść w HTML | 🔒 czeka na M3 |
| M7 | Testy przeglądarek/urządzeń (E7) | §6 EXECUTION_MASTER_PROMPT | 🔒 |
| M8 | Wdrożenie (E8) | dane prawne, domena, hosting, odbiorca formularza | 🔒 czeka na A1–A3, D2, F1 |

## 3. Rozpisanie E4 (bieżące)
### E4.1 Setup repo — AGENT 03
- Next.js App Router, `output: 'export'`, `images.unoptimized`, TS strict, Tailwind v4 (`@theme` z tokenami palety z CREATIVE_DIRECTION §2), GSAP + ScrollTrigger + `@gsap/react`, ESLint (flat config) + Prettier.
- Skrypty npm: `dev`, `build` (static export do `out/`), `start`/`preview` (serwowanie `out/`), `lint`, `typecheck`, `gen:testseq`, `build:manifest`.
- **Gotowe gdy:** `npm run dev`, `npm run build`, `npm run lint`, `npm run typecheck` przechodzą.

### E4.2 Sekwencja syntetyczna — AGENT 03
- Skrypt Node + sharp (bez ffmpeg, D-001): 2 akty `test-a`, `test-b` × 90 klatek; desktop 1600×900, mobile 720×1280; duży numer klatki, nazwa aktu i wariantu, ruchomy kształt/gradient, siatka focal; poster na akt; WebP.
- `build-manifest` generuje `public/seq/manifest.json` (schemat TECHNICAL_ARCHITECTURE §3, id aktów rozszerzone o testowe) i **przerywa** przy niezgodnej liczbie klatek desktop/mobile.
- **Gotowe gdy:** pliki w `public/seq/test-*/{desktop,mobile}/` + poprawny manifest; łączna waga zmierzona i zapisana.

### E4.3 Silnik + `/lab` — AGENT 03
- Moduły z TECHNICAL_ARCHITECTURE §4: capability (tiery A/B/C), loader.worker (fetch → Blob L1 → createImageBitmap), cache L1/L2 z `close()`, kolejność ładowania (poster → co 8. → 4. → 2. → wszystkie, priorytet wokół bieżącej klatki), renderer (cover + focal, DPR cap), ScrollTrigger per akt (`scrub: 0.5`), nearestLoaded, tier C (`<picture>` z posterem), retry ×2.
- `/lab`: 2 akty, sticky canvas (`h-svh`), tekst w HTML nad canvasem, panel debug (tier, wariant, klatka docelowa/narysowana, L1/L2 rozmiar, zdekodowane MiB, p75 czasu klatki), przełącznik wymuszenia tieru przez query (`?tier=C`).
- `docs/IMAGE_SEQUENCE_ENGINE.md`: API, moduły, parametry.
- **Gotowe gdy:** `/lab` działa w dev i w `out/`, brak błędów konsoli, scroll w obie strony.

### E4.4 Testy bramki — AGENT 03 → AGENT 01
- Automatycznie (to, co da się na laptopie): build, Lighthouse mobile na `/lab`, szybki scroll w headless przeglądarce, symulacja utraty klatek (404), resize.
- Ręcznie (użytkownik): iPhone Safari, Android, reduced-motion w systemie, pomiar pamięci w DevTools.
- Raport: `docs/PERFORMANCE_PLAN.md`.

## 4. Równoległe: E5.1 — AGENT 02
SCENE_SPECIFICATIONS, bible wizualna, AI_GENERATION_PROMPTS (uniwersalne + adaptery), struktura `/assets-src`. Uruchamiany osobno (limity użycia) po E4.1–E4.3 lub w parze z E4.4.

## 5. Zależności od użytkownika / Wojtka
| Blokuje | Pytania (OPEN_QUESTIONS) |
|---|---|
| E5.2+ | E1 narzędzie AI, E2 budżet, E3 nagrania REAL |
| E6 treść | A1, A4, B1–B11, D1 |
| E6 realizacje | C4, C5 |
| E8 | A2, A3, D2, F1 |
| Środowisko E5.3 | instalacja ffmpeg na laptopie |

## 6. Ryzyka
| Ryzyko | Skutek | Mitygacja |
|---|---|---|
| iOS Safari wyrzuca kartę przy dużej pamięci bitmap | przeładowanie strony | okno L2 ≤ ~60 MiB mobile, `close()`, test na prawdziwym iPhonie (ręcznie) |
| Brak prawdziwego urządzenia iPhone/Android do testu | bramka §5 niepełna | punkt oznaczony „do testu ręcznego”, M3 nie zamykany bez niego |
| Zgodność Next 16 z TS 7 | build nie przechodzi | D-002: fallback TS 6.0.3 |
| Koszt/limity generowania AI | opóźnienie E5 | najpierw keyframe akt 01, akceptacja przed pełnym aktem |
| Brak danych firmy | pusta strona | placeholdery `[DO POTWIERDZENIA]`, sekcje warunkowe |

## 7. Rytm pracy
Po każdym etapie: wpis w PROJECT_STATUS (tylko sprawdzone fakty), decyzje w INTEGRATION_LOG, nowe pytania w OPEN_QUESTIONS. Subagenci pojedynczo lub parami.
