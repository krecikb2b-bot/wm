# INTEGRATION_LOG

Rejestr decyzji odbiegających od dokumentów, wersji pakietów i próśb między agentami.
Format: `data · kto · co · dlaczego`. Najnowsze na dole.

---

## 2026-12-01 · AGENT 01 · Środowisko laptopa (sprawdzone)
- `node -v` → **v24.22.1** (wymóg Next ≥ 20.9.0 spełniony), `npm -v` → 11.19.1, git 2.56.0.
- **ffmpeg: brak w PATH.** → patrz decyzja D-001.

## 2026-12-01 · AGENT 01 · Wersje pakietów (`npm view … version`)
| Pakiet | Wersja latest | Uwagi |
|---|---|---|
| next | 16.4.6 | peer: react ^18.2 \|\| ^19; engines node ≥ 20.9.0 |
| react / react-dom | 19.3.1 | |
| gsap | 3.15.1 | |
| @gsap/react | 2.1.2 | peer: gsap ^3.12.5, react ≥ 17 |
| tailwindcss / @tailwindcss/postcss | 4.3.5 | |
| typescript | 7.0.2 (latest), 6.0.3, 5.9.3 | patrz D-002 |
| eslint | 10.16.0 | eslint-config-next 16.4.6 wymaga eslint ≥ 9 |
| eslint-config-next | 16.4.6 | |
| prettier | 3.10.1 | |
| sharp | 0.35.6 | generowanie klatek testowych |
| @types/react | 19.3.3 | |
| @types/node | 26.6.11 | |
| @playwright/test | 1.65.1 | opcjonalnie do testów E4.4 |
| lighthouse | 13.6.0 | opcjonalnie do testów E4.4 |

## 2026-12-01 · AGENT 01 · D-001: klatki syntetyczne bez ffmpeg
- **Co:** E4.2 generuje sekwencję testową skryptem Node + `sharp` (SVG → WebP), nie ffmpeg `testsrc2`.
- **Dlaczego:** ffmpeg nie jest zainstalowany; EXECUTION_MASTER_PROMPT §4 E4.2 dopuszcza „canvas w Node”. ffmpeg będzie potrzebny dopiero przy E5.3 (`extract-frames.sh`) — wpis w OPEN_QUESTIONS/PROJECT_STATUS jako wymaganie środowiska.

## 2026-12-01 · AGENT 01 · D-002: wersja TypeScript
- **Co:** zaczynamy od `typescript@latest` (7.0.2). Jeśli `next build` / typecheck Next 16.4 nie współpracuje z TS 7, AGENT 03 przypina `typescript@6.0.3` i zapisuje wynik tutaj.
- **Dlaczego:** TS 7 to nowa główna wersja (natywny kompilator); zgodność z Next nie jest potwierdzona w dokumentacji, którą mamy.

---
<!-- Kolejne wpisy dopisują agenci poniżej -->

## 2026-12-01 · AGENT 03 · E4.1–E4.3: wersje i decyzje
Zainstalowane (przypięte dokładnie w package.json): next 16.4.6, react/react-dom 19.3.1, gsap 3.15.1, @gsap/react 2.1.2, tailwindcss + @tailwindcss/postcss 4.3.5, **typescript 6.0.3**, **eslint 9.39.5**, eslint-config-next 16.4.6, eslint-config-prettier 10.1.9, prettier 3.10.1, sharp 0.35.6, @types/react 19.3.3, @types/react-dom 19.3.0, @types/node 26.6.11. `npm audit`: 0 podatności.

- **D-002 wynik:** TS 7.0.2 sprawdzony (`npm i --no-save`): `tsc --noEmit` i `next build` przechodzą, ale **ESLint się wywraca** — `typescript-eslint` (zależność eslint-config-next) wymaga `typescript >=4.8.4 <6.1.0` i używa JS API kompilatora, którego TS 7 nie ma (`ts.createProgram` undefined). → przypięty **TS 6.0.3**. Wrócić do TS 7, gdy typescript-eslint go obsłuży.
- **D-003 eslint 9 zamiast 10:** eslint-plugin-react / import / jsx-a11y (zależności eslint-config-next 16.4.6) mają peer `eslint ≤ ^9`. ESLint 9.39.5 (npm oznacza 9.x jako „no longer supported”) — podnieść, gdy eslint-config-next przejdzie na 10.
- **D-004 konwencja plików (doprecyzowanie TECHNICAL_ARCHITECTURE §2/§3):** numeracja klatek od `0000` (indeks 0 = pierwsza klatka), `poster.webp` w katalogu wariantu, opcjonalny `public/seq/{act}/act.json` z `fallbackColor`, `isAI`, `focal` per wariant — z niego build-manifest bierze dane reżyserskie. Skrypty są w `.mjs` (Node bez kompilacji), nie `.ts`. `prebuild` uruchamia build-manifest, więc niezgodność liczby klatek zatrzymuje `npm run build`.
- **D-005 retry:** fetch klatki powtarzany 2× przy błędzie sieci / 5xx; dla 404/410 bez powtórzeń (nie naprawi się, a obciąża łącze przy szybkim scrollu). Klatka jest pomijana (nearestLoaded).
- **D-006 static export:** `trailingSlash: true` (statyczny hosting serwuje `/lab/index.html` bez reguł przepisywania), `images.unoptimized`. `npm run preview` = własny serwer `scripts/serve-out.mjs` (bez zależności), port 4173.
- **D-007 testy E4.4:** Playwright i Lighthouse uruchamiane jednorazowo spoza projektu (`playwright-core@1.65.1` z systemowym Chrome, `npx lighthouse@13.6.0`) — nie dodane do package.json. Do decyzji AGENT 01, czy dodać `@playwright/test` jako devDependency na E7.
- **Waga sekwencji testowej (zmierzona):** 2 akty × 90 klatek, WebP q75: desktop 4,59 MiB, mobile 3,69 MiB (z posterami), całe `public/seq` 8,28 MiB; klatka ≈ 25 KB desktop / 21 KB mobile. Klatki syntetyczne są prostsze od prawdziwych — budżety transferu trzeba zweryfikować na akcie 01.

## 2026-12-01 · AGENT 03 → AGENT 02 · prośby
1. Dla każdego aktu dostarczać `public/seq/{act}/act.json` (`fallbackColor` = dominujący kolor pierwszej klatki, `isAI`, `focal.desktop`, `focal.mobile`). Bez pliku: focal 0.5/0.5, kolor `#0B110D`, `isAI=false`.
2. Kadry mobile 720×1280 (9:16) są na telefonach ~19,5:9 przycinane ok. 18% szerokości (cover-fit) — ważne elementy w środkowych ~80% szerokości lub odpowiednio ustawiony `focal.mobile`.
3. `poster.webp` = pierwsza klatka aktu (lub najlepszy kadr statyczny) w rozmiarze wariantu; jest elementem LCP i obrazem trybu tier C.

## 2026-12-01 · AGENT 01 · Weryfikacja E4.1–E4.3 + poprawka podglądu
- Niezależnie powtórzone: `npm run lint` 0, `npm run typecheck` 0, `npm run build` 0 (`out/lab/index.html`, `out/seq/manifest.json`).
- **D-008 (AGENT 01, w pliku AGENT 03 — drobna poprawka narzędzia):** Next 16 przy ładowaniu `/lab/` pobiera segment `lab/__next.lab.__PAGE__.txt`, a eksport zapisuje go jako `lab/__next.lab/__PAGE__.txt` → 404 w konsoli w `npm run preview` (headless AGENT 03 tego nie wyłapał). `scripts/serve-out.mjs` dostał mapowanie tej ścieżki; po poprawce 200. **Do E8:** docelowy hosting musi obsłużyć to samo (reguła przepisywania albo hosting, który zna format Next) — sprawdzić przy wyborze F1.
- Dodane `.claude/launch.json` (podgląd `lab-preview` :4173, `lab-dev` :3000) dla przeglądarki w aplikacji.
- `AGENTS.md` w katalogu głównym tworzy automatycznie `next dev` (reguły Next.js dla agentów) — zostawiony.
- Pomiar w panelu przeglądarki aplikacji (okno ~1000×770, tier A, w trakcie ładowania): L2 24/24 bitmap = 131,84 MiB (budżet 140), p75 czas klatki 50 ms, p75 dekodowania 40 ms — pojedynczy pomiar w osadzonym panelu, nie wynik bramki; do potwierdzenia w zwykłym Chrome w E4.4.

## 2026-12-01 · AGENT 02 · E5.1: pakiet produkcyjny + odpowiedzi na prośby AGENT 03
Nowe pliki: `SCENE_SPECIFICATIONS.md` (z bible wizualną w §1 — bez osobnego VISUAL_BIBLE.md), `AI_GENERATION_PROMPTS.md`, `ASSET_MANIFEST.md`, `/assets-src/` (katalogi + README + `_log/generations.csv` + szkice `act.json`). Nic nie zostało wygenerowane; `public/seq/**` nietknięte.

- **D-009 liczby klatek (rozbieżność z SCROLL_TIMELINE):** SCROLL_TIMELINE podaje różne liczby desktop/mobile (72/48, 90/60, …), a kontrakt silnika wymaga równych (`build-manifest` przerywa build). Propozycja AGENT 02: jedna N na akt — **01: 60, 02: 75, 03: 66, 04: 60, 05: 60, 06: 75, 07: 1** (razem 397; szacunek ~28 MB desktop / ~14 MB mobile przy 70/35 KB na klatkę). N to parametr ekstrakcji z mastera, zmiana później nie wymaga nowego generowania. **Prośba do AGENT 03 / decyzja AGENT 01:** zaktualizować kolumnę „Klatki” w SCROLL_TIMELINE (plik AGENT 03) i zweryfikować wagę na akcie 01 w E5.3.
- **Prośba do AGENT 03:** potwierdzić, że `build-manifest` i silnik obsługują `frameCount = 1` (akt 07 jako pojedynczy kadr), albo że akt 07 będzie zwykłym obrazem poza canvasem. Opcja: 20 klatek.
- **Odp. na prośbę 1 (act.json):** szkice w `/assets-src/{act}/act.json` (fallbackColor proponowany, `isAI`, focal d/m). Do `public/seq/{act}/` trafią w E5.3 razem z klatkami, `fallbackColor` wtedy zastąpiony zmierzoną dominantą klatki 0000. Dodatkowe pole `note` (ignorowane przez build-manifest, jak w test-a).
- **Odp. na prośbę 2 (kadr mobile −18% szerokości):** obszar bezpieczny mobile x 0,10–0,90 wpisany w każdy kadr 9:16. **Nowa obserwacja:** tablet w pionie (3:4) dostaje wariant mobile i traci ~25% **wysokości** → obszar bezpieczny mobile także y 0,125–0,875; desktop 16:9 na iPadzie poziomo (4:3) traci ~25% szerokości → obiekt główny desktop w x 0,125–0,875. Focal jest jeden na akt — ustawiony na środek trajektorii obiektu (SCENE_SPECIFICATIONS §0.3, §2).
- **Odp. na prośbę 3 (poster):** akt 01 poster = klatka 0000 (LCP). Pozostałe akty: najlepszy kadr statyczny (02: K1, 03: K2, 04: K2, 05: K1, 06: K3, 07: 0000), bo pierwsze klatki 02–06 to szwy (sylwetka z daleka, chmura cząstek, liście) — słabe jako obraz trybu C.
- **D-010 szwy:** ostatnia klatka aktu N i pierwsza aktu N+1 to ten sam still (`/assets-src/_seams/S{NN}`); domknięcie w postprodukcji przez dissolve ostatnich 4–6 klatek do stilla. Dla kodu bez zmian.
- **D-011 interpretacja światła:** STORYBOARD ma „złotą godzinę” (05) przed „pełnym dniem” (06). Wysokość słońca rośnie monotonicznie 01→06 (brak skoku cieni na szwach), a „złoty” charakter 05 pochodzi z gradingu i kontry. Słońce zawsze z lewej.
- **D-012 pora roku / drzewo w akcie 02:** robocza późna wiosna; ciętym drzewem jest obumarły świerk (cięcie sanitarne), bo wycinka w okresie lęgowym ptaków bywa ograniczona ([W] do weryfikacji). Pora roku do akceptacji użytkownika.

## 2026-12-01 · AGENT 01 · Przegląd E5.1 i decyzje
- Zweryfikowane: `SCENE_SPECIFICATIONS.md` (393 linie), `AI_GENERATION_PROMPTS.md` (294), `ASSET_MANIFEST.md` (143), `assets-src/README.md` + katalogi 7 aktów, 7× `act.json` (poprawny JSON).
- **D-009 przyjęte (AGENT 01):** jedna liczba klatek na akt, równa desktop/mobile: 01: 60, 02: 75, 03: 66, 04: 60, 05: 60, 06: 75, 07: 1. Rozbieżność w SCROLL_TIMELINE była błędem dokumentu (kontrakt §3 TECHNICAL_ARCHITECTURE wymaga równych liczb). **Prośba do AGENT 03:** poprawić kolumnę „Klatki” w SCROLL_TIMELINE.
- Akt 07 z 1 klatką: z odczytu kodu (`targetFrame = round(p × (N−1))`, pętle ładowania) wygląda na obsługiwany — do potwierdzenia przez AGENT 03 w E4.4/E5.3; alternatywa: zwykły `<img>` poza canvasem.
- D-010 (szwy), D-011 (słońce rośnie monotonicznie, z lewej), D-012 (późna wiosna, obumarły świerk) — przyjęte roboczo, pora roku czeka na akceptację użytkownika (OPEN_QUESTIONS E6).
- Numeracja: kolejna wolna decyzja = **D-013** (sesja E4.4 poinformowana).
- `/assets-src` jest w `.gitignore` → wymaga osobnej kopii zapasowej (OPEN_QUESTIONS E11).

## 2026-12-01 · AGENT 01 · Rekomendacja narzędzia AI (odpowiedź na E1/E2 — czeka na decyzję użytkownika)
Na podstawie DEEP_RESEARCH_AI_TOOLS (stan 1.12.2026), bez nowego researchu.
- **Główne: Kling 4.0** — klatki kluczowe w Kling 4.0 Image (do 10 referencji), wideo w Kling 4.0 Video (image-to-video, do 10 keyframes = first/last frame, klipy do 30 s, 1080p/4K). Jeden ekosystem = mniej dryfu stylu między stillami a wideo. Prawa komercyjne od planu Standard (Free: brak praw + znak wodny).
- **Dlaczego nie inne:** Sora wyłączona; Seedance 2.5 — nierozstrzygnięty spór o prawa autorskie; Gemini Omni Flash — tanie, ale 720p + upscale i znak SynthID; Veo 3.1 — klipy 8 s, wygaszane; Runway — mocny w poprawkach (Aleph 2.0), ale droższy na sekundę; Wan 3.0 lokalnie — wymaga GPU 24 GB VRAM.
- **Rozdzielczość wystarcza bez upscalingu:** docelowe klatki to 1600×900 i 720×1280, więc natywne 1080p z Klinga pokrywa oba warianty → **Topaz niepotrzebny na start**.
- **Postprodukcja:** DaVinci Resolve (darmowy) — deflicker, LUT, eksport sekwencji; ffmpeg — ekstrakcja klatek (do zainstalowania przed E5.3).
- **Budżet:** miesiąc testowy E5.2 na planie Pro (~37 USD/mies.), pomiar zużycia kredytów na akcie 01; produkcja na Premier (~92 USD/mies.) przez 1–2 miesiące. Razem ok. 130–220 USD.
- **Do sprawdzenia na kling.ai przed zakupem** (ceny i funkcje zmieniają się co kilka tygodni): stawka kredytów Kling 4.0 za 1 s w 1080p bez audio; czy image-to-video przyjmuje last frame w 9:16 natywnie; prawa komercyjne i brak znaku wodnego w wybranym planie; zgodność regulaminu z oznaczaniem „Wizualizacja” (AI Act art. 50).
- **Plan B:** jeśli Kling zawiedzie na pilarce/trocinach — poprawki w Runway (Aleph 2.0, 1 miesiąc Standard), a detal łańcucha jako REAL (OPEN_QUESTIONS E8).

## 2026-12-01 · AGENT 01 · D-020: budżet 0 zł — ścieżka darmowa (PROPOZYCJA, czeka na akceptację)
Numeracja: D-013…D-019 zostawione dla sesji E4.4 / AGENT 03.
- **Decyzja użytkownika:** wszystkie narzędzia muszą być darmowe. Rekomendacja Kling (wpis wyżej) jest **nieaktualna**.
- **Fakty sprzętowe (sprawdzone):** laptop Intel i5-1335U, grafika Intel UHD (brak GPU NVIDIA), 7,7 GB RAM, 56 GB wolnego na C:. → lokalne modele (Wan 3.0, FLUX) **niewykonalne**; ciężki montaż/grading też będzie wolny.
- **Darmowe plany generatorów odpadają:** Kling Free = brak praw komercyjnych + znak wodny (DEEP_RESEARCH_AI_TOOLS [16]); pozostałe darmowe progi bez potwierdzonych praw komercyjnych.
- **Proponowana ścieżka (0 zł):**
  1. **REAL od Wojtka (priorytet):** telefon (slow-mo 120/240 fps na detal pilarki, stabilny, wolny ruch), ewentualnie dron, jeśli ma. Najbardziej wiarygodne i zgodne z zasadą „realizacje = prawdziwe”.
  2. **Darmowe stock wideo z licencją komercyjną** (Pexels, Pixabay, Mixkit) na ujęcia atmosferyczne: las we mgle, park, nasadzenia. Warunki: bez rozpoznawalnych twarzy i logotypów, licencja zapisana per klip w ASSET_MANIFEST, **[W] sprawdzić aktualną licencję każdego serwisu**; stocku nie przedstawiamy jako realizacji firmy (podpis „Ujęcie ilustracyjne”).
  3. **Zasłony między aktami (mgła, trociny, pył, liście) w kodzie** — warstwa cząstek na canvasie zamiast generowanego szwu first/last frame. Darmowe, lekkie, zawsze spójne.
  4. **Narzędzia:** ffmpeg (ekstrakcja, kadrowanie 16:9/9:16, filtr `deflicker`, LUT `lut3d`), Kdenlive lub Shotcut (montaż), GIMP/Krita (stille). Wszystko open source.
- **Konsekwencja dla koncepcji:** „jedno ciągłe ujęcie kamery” (CREATIVE_DIRECTION §1) staje się **6 osobnymi ujęciami połączonymi zasłonami**. Oś światła (zimny świt → ciepły dzień) zostaje — robiona wspólnym gradingiem/LUT w ffmpeg. Wymaga zgody użytkownika i aktualizacji przez AGENT 02 (SCENE_SPECIFICATIONS, AI_GENERATION_PROMPTS → przewodnik nagrań i wyboru stocku, ASSET_MANIFEST) oraz zadania dla AGENT 03 (zasłony cząsteczkowe w silniku).

## 2026-12-01 · AGENT 03 · E4.4 testy bramki §5 (część automatyczna)
- **D-013 narzędzia testów (zastępuje D-007):** `playwright-core` **1.65.1** dodany jako devDependency (wersja sprawdzona `npm view`; bez `@playwright/test` — testy to zwykłe skrypty Node, bez test runnera), z systemowym Google Chrome (`channel: "chrome"`), więc nie trzeba pobierać Chromium. Skrypty: `npm run test:lab` (bramka funkcjonalna, exit 1 przy błędzie), `npm run perf:lab` (wolna sieć / CPU ×4 / pamięć, bez progów), `npm run lighthouse:lab` (3 × Lighthouse mobile, mediana). Lighthouse **13.6.0** uruchamiany przez `npx` z przypiętą wersją — nie jako devDependency (~70 MB zależności na rzadki pomiar). Serwer testowy: `scripts/serve-out.mjs` na `127.0.0.1:4180–4183` (nigdy 4173 — port sesji głównej; nie `localhost`, bo inna aplikacja na tym laptopie trzyma `[::1]:4182`). Wyniki w `test-results/lab/` i `.lighthouse/` (oba w `.gitignore`). Znane błędy silnika oznaczane w teście jako `KNOWN(FIX-n)` — nie blokują wyniku, `--strict` je blokuje.
- Numeracja D-009 z zadania E4.4 była zajęta (D-009 = liczby klatek, AGENT 01) → użyte D-013. D-014…D-019 nadal wolne dla AGENT 03.
- Firefox z Playwright (rewizja 1572) pobrany, ale Windows blokuje uruchomienie jego niepodpisanego `firefox.exe` → test Firefoksa ręcznie w E7.
- Wyniki i lista poprawek FIX-1…FIX-7: `docs/PERFORMANCE_PLAN.md`. Najważniejsze: pozycja historii przeskakuje przy zmianie wysokości okna (FIX-1, P1); proces GPU Chrome trzyma kopie tekstur canvasu ponad budżet L2 (FIX-2, P1, do potwierdzenia na telefonie); próg 33 ms fałszywie obniża tier przy rAF 30 Hz, np. iOS w trybie niskiego zasilania (FIX-3, P1). p75 50 ms z panelu aplikacji to artefakt (ukryty panel dławi rAF do 15 Hz).
- Akt 1-klatkowy (akt 07, prośba z przeglądu E5.1): build-manifest i silnik obsługują go w normalnej pracy (`round(p × 0) = 0`, prefetch obejmuje klatkę `frameCount − 1`). **Wyjątek:** próg uszkodzenia aktu `max(3, frameCount × 0,5)` jest nieosiągalny dla aktów z mniej niż 3 klatkami → po 404 brak fallbacku na poster (FIX-6, P2). Ocena: PERFORMANCE_PLAN §8a.

## 2026-12-01 · AGENT 01 · D-021: research darmowego AI (budżet 0 zł, laptop bez GPU) — PROPOZYCJA
Źródła: wyszukiwanie z 1.12.2026 (głównie blogi i karty modeli; licencje **[W] sprawdzić w oficjalnym pliku LICENSE przed użyciem**).
**Kandydaci, którzy spełniają warunek „0 zł + prawa komercyjne”:**
| Narzędzie | Do czego | Licencja / prawa | Ograniczenia |
|---|---|---|---|
| **Wan 2.2 TI2V-5B** (open weights) na darmowym GPU w chmurze (Google Colab T4 / Kaggle) | wideo image-to-video, także first/last frame (workflowy społeczności) | Apache 2.0, użytek komercyjny dozwolony, Alibaba nie rości praw do wyników | T4 ma ~15 GB VRAM → tylko model 5B, 480p–720p, ~4 s klipu w ~13 min; ryzyko przerwania sesji; jakość niższa niż Kling; pilarka/trociny nadal ryzykowne |
| **FLUX.1 schnell** (open weights) na Colab/Kaggle | klatki kluczowe (stille) | Apache 2.0 | słabsza spójność postaci; działanie na darmowym T4 niepotwierdzone |
| **LTX-2.x** (open weights) | wideo | LTX-2 Community License: darmowy komercyjnie dla firm < 10 mln USD przychodu rocznie (firma Wojtka mieści się) | first/last frame słabo oceniany przez użytkowników; wymagania sprzętowe wyższe |
| **Adobe Firefly — plan darmowy** | kilka stilli (klatki kluczowe) | Adobe: wyniki modeli Firefly bezpieczne komercyjnie (trenowane na licencjonowanych danych); **czy dotyczy planu darmowego — [W]** | mały dzienny limit; wideo 20–100 kredytów/s → praktycznie tylko obrazy |
**Odrzucone:** darmowe plany Kling, Hailuo, Vidu, PixVerse, Runway (znak wodny i/lub brak praw komercyjnych); Seedance (spór o prawa autorskie, ograniczenia w UE); Gemini API / AI Studio free — w EOG darmowy poziom ma osobne zasady danych, a udostępnianie klientów API tylko przez płatne usługi **[W]**; lokalnie na laptopie — brak GPU.
**Rekomendacja AGENT 01:** baza = D-020 (nagrania Wojtka + stock z licencją + zasłony w kodzie). Darmowe AI tylko tam, gdzie modele są mocne, a ryzyko małe: **akt 01 (las we mgle)** i ewentualnie 05–06 (zieleń/park) — Wan 2.2 5B na Colab/Kaggle w 720p, wolny ruch kamery, krótkie klipy. Akty 02–03 (pilarka, koparka) — REAL. Najpierw **test: 1 klip 4 s aktu 01** (przez użytkownika na jego koncie Google; AGENT 02 przygotuje gotowy notatnik i instrukcję). Rozdzielczość: 720p wystarcza dla wariantu mobile (720×1280); desktop 1600×900 wymaga lekkiego skalowania ×1,25 (ffmpeg lanczos, bez AI-upscalingu klatka po klatce → flicker).

## 2026-12-01 · AGENT 02 · D-022: test darmowego AI dla aktu 01 — weryfikacja u źródła i notatnik Colab
Pliki: `assets-src/_tools/act01_free_ai_test.ipynb` (notatnik, 22 komórki; JSON i składnia Pythona sprawdzone lokalnie `json` + `ast.parse`, kontrola niezdefiniowanych nazw — **modeli nie uruchamiano**), `assets-src/_tools/build_act01_notebook.py` (skrypt, który generuje notatnik — źródło do kolejnych wersji), `docs/TEST_DARMOWE_AI.md` (instrukcja), karta adaptera `AI_GENERATION_PROMPTS.md` §6.4.
**Weryfikacja (1.12.2026):**
- **Wan 2.2 TI2V-5B** — https://huggingface.co/Wan-AI/Wan2.2-TI2V-5B-Diffusers : licencja **Apache 2.0**; autorzy „nie roszczą praw” do wygenerowanych treści, użytkownik w pełni odpowiada za użycie. Natywne 720p: **1280×704 lub 704×1280**, **24 fps**, przykład `num_frames=121` (~5 s), 50 kroków, guidance 5.0, VAE w float32, model w bf16. Repozytorium **nie jest gated**. `model_index.json`: `WanPipeline`, `expand_timesteps: true`, brak image_encoder (https://huggingface.co/Wan-AI/Wan2.2-TI2V-5B-Diffusers/raw/main/model_index.json). Karta modelu: skrypt `generate.py` na 1 GPU wymaga ≥ 24 GB VRAM (z offloadem) — T4 ma 15 GB, więc w notatniku: fp16 + osobne liczenie promptów i zwolnienie kodera tekstu.
- **Image-to-video w diffusers** — https://huggingface.co/docs/diffusers/main/en/api/pipelines/wan oraz kod `pipeline_wan_i2v.py` z tagu v0.43.0: klasa **`WanImageToVideoPipeline`** (image_encoder opcjonalny; dla 5B obraz idzie jako warunek pierwszej klatki latentnej przez `expand_timesteps`), parametr `last_image` istnieje; rozmiar wejścia liczony jako wielokrotność `vae_scale_factor_spatial × patch_size` (= 32 → 1280×704 OK). `output_type="latent"` zwraca latenty już po zmieszaniu z klatką warunkową — notatnik zapisuje je na dysk i dekoduje osobno (odporność na OOM/rozłączenie). Docs: VAE w fp32 dla jakości; `num_frames = 4k+1`. `enable_tiling` dla `AutoencoderKLWan` **niepotwierdzone** — notatnik włącza je tylko, jeśli metoda istnieje.
- **FLUX.1 schnell** — https://huggingface.co/black-forest-labs/FLUX.1-schnell : licencja **Apache 2.0**, „personal, scientific, and commercial purposes”; repozytorium **gated** (trzeba zalogować się na HF i zaakceptować warunki, potem token Read — robi to użytkownik). Przykład: `FluxPipeline`, guidance 0.0, 4 kroki, `max_sequence_length=256`, `enable_model_cpu_offload()`. Brak osobnego zapisu o prawach do wyników (Apache 2.0 obejmuje model).
- **Wersje pakietów** (`pip index versions`, PyPI, 1.12.2026 — najnowsze wydania): diffusers **0.43.0** (wymaga Python ≥ 3.11), transformers **5.25.0**, accelerate **1.16.0**, bitsandbytes **0.50.2**, ftfy **6.3.1**, sentencepiece **0.2.3**. PyTorch i huggingface_hub — te z Colab (wersje zapisywane w `run_v001.json`). Uwaga: karta Wan z 2025 r. kazała instalować diffusers z gałęzi main; 0.43.0 zawiera już `WanImageToVideoPipeline` z obsługą `expand_timesteps` (potwierdzone w kodzie tagu).
- **Kaggle** — limit GPU zwykle podawany ~30 h/tydzień, sesja 12 h, T4 ×2 — **tylko źródła wtórne** (np. https://gpuperhour.com/blog/free-cloud-gpus-and-credits, https://aimultiple.com/free-cloud-gpu); oficjalnej liczby nie znalazłem → [W] sprawdzić w ustawieniach konta.
**Decyzje techniczne notatnika:**
1. T4 nie ma sprzętowego bf16 → transformer Wan **fp16**, VAE fp32; koder tekstu UMT5 najpierw bf16 (emulacja, jedno przejście), awaryjnie fp16; NaN sprawdzane.
2. Kolejność oszczędzająca pamięć (darmowy Colab ~12 GB RAM): UMT5 → embeddingi na dysk → usunięcie → transformer + VAE → latenty na dysk → dekodowanie (przy OOM: zwolnienie transformera i ponowna próba). Tryb `WAN_MEMORY_MODE="offload"` jako zapas.
3. FLUX (12 mld parametrów) nie mieści się w T4 w 16 bitach → **NF4 (bitsandbytes)** dla transformera i T5; po kroku A cache FLUX (~33 GB) jest kasowany przed pobraniem Wan. Alternatywa bez konta HF: `KEYFRAME_SOURCE="upload"` (własny obraz z licencją komercyjną, źródło zapisywane w metadanych).
4. Presety: `proba` 49 kl./20 kroków, **`standard` 97 kl. (~4 s)/30 kroków (domyślny)**, `pelny` 121 kl./50 kroków (ustawienia z karty). Seedy: K0 = 48213 (+1, +2 warianty), V1 = 24601. Wersja `v001`.
5. Klatki kluczowe testu w 1280×704 / 704×1280 (natywne Wan), nie ≥ 2560×1440 ze `SCENE_SPECIFICATIONS` §0.2 — to test, nie produkcja.
6. Segment testowy = tylko las (MOTION bez polany i operatora; S12 poza testem). Test nie sprawdza last frame.
7. Nowy podkatalog `assets-src/01-forest/preview/` (klatki JPG, arkusz kontaktowy, pingpong) i `assets-src/01-forest/_log/` (metadane przebiegu; wiersze przenoszę do `assets-src/_log/generations.csv` po ocenie). Nie są w README — dopiszę, jeśli test zostanie z nami.
**Ryzyka:** czasy na T4 tylko szacowane (~15–30 min na format w `standard`); fp16 może dać NaN/czarne klatki w Wan lub FLUX; darmowy limit Colab niepublikowany; jakość 5B < modele komercyjne; skalowanie do 1600×900 (×1,28).

## 2026-12-02 · AGENT 01 · D-023: test aktu 01 uruchamiany automatycznie na Kaggle (Wan 2.2 TI2V-5B) — WYNIK
Powód: użytkownik poprosił o pełną autonomię („z poziomu code”). Zamiast Colab (ręczne klikanie) — **Kaggle CLI** (`python -m kaggle`, logowanie OAuth przez użytkownika, weryfikacja telefonu wymagana do GPU). FLUX porzucony (gated, wymaga tokenu HF) → klatki K0 z **Wan 2.2 TI2V-5B w trybie tekst→obraz** (1 klatka), licencja Apache 2.0.
Pliki: `assets-src/_tools/build_act01_notebook.py` (flagi `--kaggle`, `--keyframes-dataset`, `--short`), `assets-src/_tools/kaggle_act01/push.py`, `kaggle_act01/kf_dataset/` (prywatny dataset `wm-act01-keyframes`), wyniki `kaggle_act01/run1…run10/`.
**Fakty Kaggle (z konta, 2026-12):** 2× T4 (14,6 GB VRAM), 31,3 GB RAM, limit GPU **21 600 s = 6 h/tydzień** (nie 30 h jak w źródłach wtórnych), odnowienie w sobotę 00:00 UTC; wyniki tylko z `/kaggle/working`; CLI 2.2.5 **nie ma polecenia stop** — przerwać sesję można tylko w przeglądarce (Active Events). Obraz Kaggle ma zainstalowany pakiet `google.colab`.
**Przebiegi i poprawki:** v1–v2 CPU (brak weryfikacji telefonu) · v3 brak importu PIL · v4 brak RAM + zapis do `/content` → `/kaggle/working` · v5 RAM 28 GB → koder tekstu na `cuda:1` · v6 OOM transformer+VAE → `enable_model_cpu_offload` · **v7/v8: klatki K0 169 i 916 OK (~75 s każda)** · v7 OOM wideo → group offloading `leaf_level` · v8 RAM przy wideo po klatkach → klatki jako dataset, osobny przebieg · **v9: zawieszenie 3,5 h+** — gałąź upload sprawdzała `import google.colab` i czekała na okno wgrywania; nie dało się jej zatrzymać z CLI, przez noc zużyła cały limit (41 287 s „used”) · poprawka: najpierw `/kaggle/input` · **v10 (`--short`): wideo 16:9, 33 klatki, 20 kroków — OK**.
**Wynik v10:** dyfuzja 4,6 min + dekodowanie VAE ~6,5 min (z offloadem), cały kernel ~18 min. Ruch: spokojny najazd kamery w prawo/w głąb, bez skoków (różnica między kolejnymi klatkami śr. 0,79, max 1,19 /255; pierwsza↔ostatnia 12,2), światło i mgła stabilne, brak artefaktów widocznych na arkuszu. Pliki: `assets-src/01-forest/masters/raw/01-forest_V1_169_v001_s24601.mp4`, `preview/…_contact.jpg`, `…_pingpong.mp4`, `…_first_last.jpg`.
**Wnioski:** darmowa ścieżka Wan 2.2 5B na Kaggle **działa** i daje jakość nadającą się na tło aktu leśnego. Budżet: ~20 min GPU na 1,4 s 16:9 → przy 6 h/tydz. realnie kilka klipów tygodniowo; 9:16 i dłuższe ujęcia (97 kl.) jeszcze nie testowane. Zasada na przyszłość: przed każdym pushem kontrola, że żaden poprzedni przebieg nie działa (`kernels status`), a kernel ma twardy limit czasu.

## 2026-12-02 · AGENT 01 · D-030: ankieta wskazuje markę REDMAR
Ankieta (`docs/ANKIETA_WYNIKI.md`) wskazuje REDMAR Marcin Myśliwiec, a dokumenty i strona używają „Wojtek Myśliwiec”. Kodu i treści strony jeszcze nie zmieniono: czekają na potwierdzenie. Odpowiedź o OC: jest, ale nie wspominać o niej na stronie.
