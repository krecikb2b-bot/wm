# EXECUTION_MASTER_PROMPT — strona Wojtka Myśliwca

Wersja 1 · 2026-12-01 · Zastępuje `ORIGINAL_BRIEF.md` jako główna instrukcja realizacji.
Przeczytaj w tej kolejności: ten plik → `PROJECT_STATUS.md` → `OPEN_QUESTIONS.md` → dokument właściwy dla zadania.

---

## 0. Cel w jednym akapicie
Budujemy filmową, sterowaną scrollem stronę firmy Wojtka Myśliwca (wycinka i pielęgnacja drzew, roboty ziemne, zagospodarowanie terenu, parki, nasadzenia). Jedno ciągłe „ujęcie kamery” prowadzi od lasu we mgle przez cięcie, roboty ziemne, budowę i nasadzenia do gotowego parku, a światło przechodzi od chłodnego świtu do ciepłego dnia. Pod historią jest szybka, konkretna część biznesowa i prosty kontakt. Strona ma budować zaufanie klientów prywatnych, firm i instytucji publicznych. Nic o firmie nie jest zmyślone.

## 1. Decyzje (zamknięte — zmiana tylko przez AGENT 01 z wpisem w INTEGRATION_LOG)
| Obszar | Decyzja | Dokument |
|---|---|---|
| Koncepcja | „Od surowego terenu do gotowej przestrzeni”, oś = światło, zasłony mgła/trociny/pył/liście | CREATIVE_DIRECTION |
| Historia | 6 aktów filmowych + część ofertowa HTML + kontakt (akt 07) | STORYBOARD |
| Scroll | sekcja na akt, ScrollTrigger `scrub ~0.5`, postęp aktu → klatki aktu | SCROLL_TIMELINE |
| Stack | Next.js static export, React, TS, Tailwind v4, GSAP+ScrollTrigger+useGSAP | TECHNICAL_ARCHITECTURE |
| Obraz | 1 sticky canvas, sekwencja na akt, warianty desktop/mobile o równej liczbie klatek, Worker + createImageBitmap, okno bitmap, ładowanie progresywne, tiery A/B/C | TECHNICAL_ARCHITECTURE |
| Mobile | osobne kadry 9:16, svh, dolny pasek akcji | MOBILE_ART_DIRECTION |
| Materiały | AI = atmosfera; REAL = realizacje, sprzęt, park (dron); detal pilarki = REAL slow-mo lub HYB; AI oznaczane „Wizualizacja” (AI Act art. 50) | DEEP_RESEARCH §1, DEEP_RESEARCH_AI_TOOLS |

## 2. Zasady pracy (twarde)
1. Nie zmyślaj danych firmy. Brak danych → `[DO POTWIERDZENIA: …]` + wpis w OPEN_QUESTIONS.
2. Najpierw fundament: **żadnych prawdziwych assetów ani pełnej strony, zanim prototyp silnika nie przejdzie kryteriów z §5.**
3. Treść = HTML. Canvas jest dekoracją (`aria-hidden`).
4. Nie blokuj scrolla (bez preventDefault, scroll-snap, normalizeScroll w MVP).
5. Każda decyzja odbiegająca od dokumentów → wpis w `INTEGRATION_LOG.md` (data, co, dlaczego).
6. Po każdym etapie aktualizuj `PROJECT_STATUS.md`. Raportuj tylko to, co faktycznie zrobione i sprawdzone.
7. Wersje pakietów sprawdzaj `npm view` przed instalacją; dokumentację — aktualną, ze źródła.
8. **Limity użycia:** subagentów uruchamiaj pojedynczo lub parami, z wąskim zadaniem i budżetem wyszukiwań. Pierwsza próba równoległa wyczerpała limit.

## 3. Podział pracy
- **AGENT 01 — Project Director (sesja główna).** Właściciel: ten plik, PROJECT_MASTER_PLAN, PROJECT_STATUS, OPEN_QUESTIONS, INTEGRATION_LOG, DEEP_RESEARCH*. Integruje, robi QA, rozstrzyga konflikty.
- **AGENT 02 — Creative Production** (`.claude/agents/creative-production.md`). Właściciel: CREATIVE_DIRECTION, STORYBOARD, MOBILE_ART_DIRECTION, SCENE_SPECIFICATIONS, AI_GENERATION_PROMPTS, ASSET_MANIFEST, `/assets-src`, `/public/seq/**` (pliki obrazów).
- **AGENT 03 — Frontend & Motion** (`.claude/agents/frontend-motion.md`). Właściciel: kod (`/app`, `/components`, `/lib`, `/scripts`), TECHNICAL_ARCHITECTURE, IMAGE_SEQUENCE_ENGINE, SCROLL_TIMELINE, PERFORMANCE_PLAN.
- Kontrakt między 02 i 03 = **`manifest.json` + konwencja nazw** z TECHNICAL_ARCHITECTURE §3. Żaden agent nie edytuje plików, których nie jest właścicielem; prośby przez wpis w INTEGRATION_LOG.

## 4. Kolejność realizacji
| # | Etap | Kto | Wynik |
|---|---|---|---|
| E4.1 | Setup repo: Next.js static export, TS strict, Tailwind v4 z tokenami, GSAP, ESLint/Prettier | 03 | `npm run dev` i `npm run build` działają |
| E4.2 | **Testowa sekwencja syntetyczna**: skrypt generuje 2 akty × 90 klatek (desktop 1600×900, mobile 720×1280) z dużym numerem klatki i gradientem/kształtem w ruchu (ffmpeg `testsrc2` lub canvas w Node) | 03 | `/public/seq/test-*` + manifest |
| E4.3 | Silnik: capability, worker, cache L1/L2, renderer cover+focal, ScrollTrigger per akt, nearestLoaded, ładowanie progresywne, tier C | 03 | strona `/lab` z 2 aktami |
| E4.4 | Testy prototypu (§5) + raport w PERFORMANCE_PLAN | 03 → 01 | zielone kryteria albo lista poprawek |
| E5.1 | Równolegle z E4: SCENE_SPECIFICATIONS (ujęcie po ujęciu), bible wizualna, AI_GENERATION_PROMPTS (uniwersalne + adaptery na narzędzie), struktura `/assets-src` | 02 | dokumenty gotowe do generowania |
| E5.2 | **Czeka na użytkownika:** wybór narzędzia AI i budżetu (OPEN_QUESTIONS E1–E2). Potem: klatki kluczowe aktu 01 (16:9 + 9:16) → akceptacja użytkownika | 02 | 2–4 warianty keyframe |
| E5.3 | Akt 01 pełny: wideo → post → klatki → manifest; podmiana w `/lab` | 02 + 03 | pierwszy prawdziwy akt w silniku |
| E5.4 | Akty 02–07 jeden po drugim, każdy z akceptacją | 02 | sekwencje |
| E6 | Strona: Nav, Hero, Story (6 aktów), ChapterIndicator, SkipIntro, ServiceIndex, ProjectIndex, sekcja instytucji, O firmie, Kontakt + formularz, stopka, polityka, MobileActionBar, podstrony SSG | 03 | kompletna strona z placeholderami |
| E7 | Testy: Chrome/Firefox/Safari desktop, iPhone (Safari), Android średniej klasy, Lighthouse, axe, klawiatura, reduced-motion, wolne 4G, błędy ładowania, formularz | 03 → 01 | raport + poprawki |
| E8 | Finalizacja: optymalizacja assetów, README uruchomienia, lista brakujących danych od Wojtka, deploy (hosting wg F1) | 01 | wersja do wdrożenia |

## 5. Kryteria akceptacji prototypu (bramka E4 → E5.3/E6)
- [ ] Scroll w przód i w tył płynnie zmienia klatki; brak restartu przy zmianie aktu.
- [ ] Bardzo szybki scroll (rzut kółkiem / flick) — brak zawieszeń, brak pustego canvasa (nearestLoaded działa).
- [ ] Resize okna i obrót telefonu — poprawny cover-fit, bez przeskoków strony.
- [ ] iPhone Safari: brak przeładowania karty po 3× przewinięciu całości; pasek adresu nie powoduje skoków.
- [ ] Pamięć L2 w budżecie (DevTools Memory / Safari Web Inspector).
- [ ] Tier C działa (reduced-motion włączone w systemie) i wygląda dobrze.
- [ ] Lighthouse mobile: Performance ≥ 85, CLS ≤ 0,05, LCP ≤ 2,5 s na stronie `/lab`.
- [ ] Brak błędów w konsoli; utrata klatki z sieci nie psuje animacji.

## 6. Kryteria sukcesu całej strony
Z briefu §15 + mierzalnie: Lighthouse mobile Performance ≥ 85 / Accessibility ≥ 95 / SEO ≥ 95; axe bez błędów krytycznych; użytkownik w 5 s od wejścia wie, czym zajmuje się firma (hero zawiera listę usług); CTA „Wycena” dostępne z każdego miejsca strony.

## 7. Niewiadome (blokują konkretne etapy)
- E5.2+: narzędzie AI i budżet (E1, E2), możliwość nagrania REAL (E3).
- E6 treść: usługi (B1–B11), obszar działania (B11), kontakt (D1), logo (A4).
- E6 realizacje: lista i zdjęcia (C4, C5) — bez nich sekcja ukryta.
- E8: dane prawne (A1, A2), domena (A3), hosting (F1), odbiorca formularza (D2).

## 8. Dokumenty do utworzenia w trakcie
PROJECT_MASTER_PLAN (01, przy E4.1), SCENE_SPECIFICATIONS + AI_GENERATION_PROMPTS + ASSET_MANIFEST (02, E5.1), IMAGE_SEQUENCE_ENGINE + PERFORMANCE_PLAN (03, E4.3–E4.4), INTEGRATION_LOG (wszyscy, od teraz).

## 9. Pierwsze polecenie na laptopie
1. Przenieś `/docs` do folderu projektu, sprawdź `.claude/agents/` i `CLAUDE.md`.
2. AGENT 01: utwórz `PROJECT_MASTER_PLAN.md` i `INTEGRATION_LOG.md`, sprawdź `node -v`, `npm view` wersji.
3. Uruchom AGENT 03 na E4.1–E4.3. Jednocześnie (jeśli limit pozwala) AGENT 02 na E5.1.
4. Gdy E4 przejdzie bramkę §5 — poproś użytkownika o narzędzie AI i zacznij E5.2.
