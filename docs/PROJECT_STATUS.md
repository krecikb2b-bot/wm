# PROJECT_STATUS

Ostatnia aktualizacja: 2026-12-01 (wieczór, laptop)

## Aktualny etap: E4.1–E4.3 ✅ (prototyp silnika na `/lab`) → następny: E4.4 (testy bramki §5, w tym ręczne na telefonach)

## Środowisko (fakty)
- Etapy 1–2 zrobione w chmurowym workspace Claude (sesja z telefonu). Na laptopie projekt przenosimy do podłączonego folderu.
- Agenci: subagenci w tle działają naprawdę (oddzielne konteksty), wynik wraca do sesji głównej. Pierwsze równoległe uruchomienie 3 agentów wyczerpało limit użycia → uruchamiać pojedynczo lub parami.
- Definicje agentów: `.claude/agents/frontend-motion.md` (AGENT 03), `.claude/agents/creative-production.md` (AGENT 02). Sesja główna = AGENT 01. `CLAUDE.md` w katalogu głównym.
- Shell w chmurze nie ma internetu ani npm → kod powstaje na laptopie.

## Zrobione
**Etap 1 — Research**
- [x] `DEEP_RESEARCH_VISUAL.md` (18 przykładów), `DEEP_RESEARCH_TECH.md`, `DEEP_RESEARCH_AI_TOOLS.md`
- [x] Synteza `DEEP_RESEARCH.md` + `RESEARCH_SOURCES.md`
- [x] `OPEN_QUESTIONS.md`

**Etap 2 — Strategia i koncepcja**
- [x] `CREATIVE_DIRECTION.md`: idea, paleta (tokeny hex), typografia, siatka, komponenty, ruch, struktura strony
- [x] `MOBILE_ART_DIRECTION.md`: osobne kadry 9:16, budżety mobile
- [x] `STORYBOARD.md`: 7 aktów, kamera, światło, teksty robocze, REAL/AI/HYB, bible wizualna
- [x] `SCROLL_TIMELINE.md`: długości sekcji, liczby klatek, okna tekstów
- [x] `TECHNICAL_ARCHITECTURE.md`: stack, struktura repo, manifest, moduły silnika, API, budżety
- [x] `EXECUTION_MASTER_PROMPT.md`: decyzje, podział pracy, kolejność E4–E8, bramka prototypu, niewiadome

**Etap 4 — start (laptop, 2026-12-01)**
- [x] Folder projektu podłączony (`C:\Users\mariu\Desktop\WM`), `docs/`, `.claude/agents/`, `CLAUDE.md` na miejscu
- [x] `PROJECT_MASTER_PLAN.md` (kamienie M1–M8, rozpisanie E4, zależności, ryzyka)
- [x] `INTEGRATION_LOG.md` (środowisko, wersje pakietów, D-001 klatki bez ffmpeg, D-002 TypeScript)
- [x] Środowisko: Node v24.22.1, npm 11.19.1, git 2.56.0; **brak ffmpeg** (potrzebny od E5.3)
- [x] **E4.1** Repo: Next 16.4.6 static export, React 19.3.1, TS 6.0.3 strict (TS 7 psuje ESLint — D-002), Tailwind 4.3.5 z tokenami, GSAP 3.15.1 + @gsap/react, ESLint 9 (D-003) + Prettier, `git init` (bez commitów)
- [x] **E4.2** Sekwencja syntetyczna (sharp, bez ffmpeg): 2 akty × 90 klatek, desktop 1600×900 / mobile 720×1280, postery, `manifest.json`; razem 8,28 MiB; build-manifest przerywa build przy niezgodnej liczbie klatek (sprawdzone)
- [x] **E4.3** Silnik `lib/sequence/*` + `/lab` + `docs/IMAGE_SEQUENCE_ENGINE.md`
- [x] Weryfikacja AGENT 01: lint/typecheck/build = 0; `/lab` działa w `npm run preview` w przeglądarce aplikacji; poprawiony 404 segmentu RSC w serwerze podglądu (D-008)

**Bramka §5 — stan (testy headless AGENT 03 + weryfikacja AGENT 01)**
| # | Kryterium | Wynik |
|---|---|---|
| 1 | Scroll w przód/tył, brak restartu | ✅ headless |
| 2 | Szybki scroll, brak pustego canvasa | ✅ headless (chwilowo do 61 klatek od celu, po 1,5 s zgodne) |
| 3 | Resize / obrót | 🟡 resize ✅ headless; obrót telefonu — ręcznie |
| 4 | iPhone Safari | ⬜ ręcznie |
| 5 | Pamięć L2 w budżecie | 🟡 licznik silnika: 131,8/140 MiB desktop, 59,8/60 MiB mobile; DevTools/Web Inspector — ręcznie |
| 6 | Tier C | ✅ headless (`?tier=C` i emulowane reduced-motion); systemowe ustawienie — ręcznie |
| 7 | Lighthouse mobile ≥85, CLS ≤0,05, LCP ≤2,5 s | ✅ 98–100, CLS 0, LCP 0,9 s (`?debug=0`, lokalnie) |
| 8 | Brak błędów konsoli, utrata klatek | ✅ `?fail=0.2` bez awarii; 404 RSC w preview naprawione (D-008) |

**E5.1 — pakiet produkcyjny (AGENT 02) ✅**
- [x] `SCENE_SPECIFICATIONS.md` (bible wizualna §1, akty 01–07 ujęcie po ujęciu, szwy, focal, QA)
- [x] `AI_GENERATION_PROMPTS.md` (prompty uniwersalne keyframe 16:9/9:16 + 16 segmentów image-to-video, szablon adaptera narzędzia)
- [x] `ASSET_MANIFEST.md`, `/assets-src` (struktura, README, szkice `act.json` × 7)
- [x] Decyzja D-009: liczby klatek 60/75/66/60/60/75/1 (równe desktop/mobile); nowe pytania E6–E11 w OPEN_QUESTIONS

**E4.4 — testy automatyczne ✅ (sesja `e44-testy-lab`)**
- [x] `docs/PERFORMANCE_PLAN.md`: §5 → 5 zielonych, 2 z zastrzeżeniem (5.3 resize przesuwa widza w historii, 5.5 pamięć GPU canvasu +224…+802 MiB), 1 tylko ręcznie (5.4 iPhone); żaden czerwony. Lighthouse mediana 100, LCP 0,91 s, CLS 0
- [x] `npm run test:lab` (34/35 PASS, 1 KNOWN), `perf:lab`, `lighthouse:lab` w `scripts/`
- [ ] Poprawki silnika: **FIX-1** (pozycja po resize/obrocie, P1 przed bramką), **FIX-3** (fałszywe obniżenie tieru przy 30 Hz, P1), FIX-2 (pamięć GPU, P1 przed E6, wymaga telefonu), FIX-4…FIX-7 (P2/P3)
- [ ] Test ręczny iPhone/Android wg PERFORMANCE_PLAN §9

**Budżet materiałów: 0 zł (decyzja użytkownika).** Propozycja darmowej ścieżki D-020 (nagrania Wojtka + stock z licencją + przejścia cząsteczkowe w kodzie) czeka na akceptację.

**Darmowe AI — test aktu 01 (D-021, D-022) — gotowy do uruchomienia przez użytkownika**
- [x] Notatnik Colab `assets-src/_tools/act01_free_ai_test.ipynb` (FLUX.1 schnell → klatka 01_K0, Wan 2.2 TI2V-5B → ~4 s wideo 16:9 i 9:16, ZIP z wynikami); składnia sprawdzona lokalnie, **modele nieuruchamiane**
- [x] Instrukcja `docs/TEST_DARMOWE_AI.md`; licencje sprawdzone na Hugging Face: Wan 2.2 TI2V-5B i FLUX.1 schnell — Apache 2.0
- [x] Zamiast Colab: automatyczny przebieg na **Kaggle** (D-023). Klatki K0 16:9 i 9:16 (Wan 2.2 tekst→obraz) ✅, **wideo 16:9 1,4 s (33 kl.) ✅** — `assets-src/01-forest/masters/raw/`, podglądy w `assets-src/01-forest/preview/`
- [ ] Ocena wideo przez użytkownika (checklista `TEST_DARMOWE_AI.md`); wideo 9:16 i dłuższe ujęcie — po odnowieniu limitu GPU **5.12.2026** (limit tygodniowy wyczerpany przez zawieszony v9)

## W toku (2026-12-01)

**Research firmy (2026-12-02)**
- [x] Raport z sieci: `docs/RESEARCH_WOJCIECH_MYSLIWIEC.md`. Dane czekają na potwierdzenie Wojtka; przetargi są zapisane na firmę Marcina Myśliwca.

**Ankieta (2026-12-02)**
- [x] 1 odpowiedź: `docs/ANKIETA_WYNIKI.md`. Strona ma być dla **REDMAR (Marcin Myśliwiec)**.
- [ ] Zmienić markę i treści strony po potwierdzeniu, czy zostaje „Wojtek Myśliwiec”.

## Następne kroki
1. E4.4: ręczne testy — iPhone Safari (3× całość, pasek adresu, Web Inspector), Android, reduced-motion w systemie, dławienie 4G; raport w `docs/PERFORMANCE_PLAN.md`
2. Uwaga: L2 blisko limitów budżetu (mobile 59,8/60) — przy prawdziwych klatkach rozważyć mniejsze okno
3. E5.2 (czeka na E1/E2 + E6, E9, E10): karta adaptera narzędzia → plansze REF → 4–6 wariantów keyframe `01_K0` do akceptacji
4. Użytkownik: zainstalować ffmpeg przed E5.3

## Blokery / potrzebne od użytkownika
- Odpowiedzi Wojtka na pytania P1 z `OPEN_QUESTIONS.md`
- Narzędzie AI + budżet (E1, E2): potrzebne dopiero od E5.2
- Test na prawdziwym iPhonie/Androidzie (punkty 3–6 bramki)
- Akceptacja: hasło, paleta i fonty z `CREATIVE_DIRECTION.md` (można zmieniać do E6)
