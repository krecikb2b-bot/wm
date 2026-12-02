# PERFORMANCE_PLAN — wyniki testów bramki prototypu (E4.4)

Autor: AGENT 03 (frontend-motion) · data pomiarów: 2026-12-01 · dotyczy: `/lab` (silnik sekwencji E4.1–E4.3).
Bramka: `EXECUTION_MASTER_PROMPT.md` §5. Decyzja narzędziowa: `INTEGRATION_LOG.md` **D-013**.

Legenda: ✅ spełnione (zmierzone automatycznie) · 🟡 spełnione z zastrzeżeniem / ryzyko · ❌ niespełnione · ⬜ wymaga testu ręcznego na urządzeniu.

## 1. Wynik bramki §5 — punkt po punkcie

| § | Kryterium | Wynik | Dowód (liczby z pomiarów, sekcje 3–6) |
|---|---|---|---|
| 5.1 | Scroll w przód i w tył płynnie zmienia klatki; brak restartu przy zmianie aktu | ✅ | 106 próbek kółkiem (120 px / 40 ms): **0** cofnięć klatki przy scrollu w dół i **0** przeskoków w przód przy scrollu w górę; akty `test-a → test-b` bez restartu; koniec sceny = `test-b#89`, powrót na górę = `test-a#0`; p75 czasu klatki w trakcie scrolla 17,2 ms (60 Hz). |
| 5.2 | Bardzo szybki scroll — brak zawieszeń, brak pustego canvasu | ✅ (🟡 na wolnej sieci) | Rzuty kółkiem ±4000 px + skoki `scrollTo`: **0/36** pustych próbek, po zatrzymaniu dokładnie klatka docelowa, maks. odstęp narysowanej od celu 22 klatki (sieć lokalna). Slow 4G / 3G: nadal **0** pustych, ale odstęp do 75 klatek i w 4/11 próbek widać jeszcze klatkę poprzedniego aktu (FIX-5). |
| 5.3 | Resize i obrót — poprawny cover-fit, bez przeskoków strony | 🟡 | 1440×900 → 430×932 → 1280×720: canvas zawsze = viewport, przełączenie wariantu desktop ↔ mobile, klatka przerysowana, silnik po odświeżeniu = klatka wynikająca z pozycji scrolla (±0). **Przeskok historii:** przy zmianie wysokości okna przeglądarka trzyma `scrollY` w px, a sekcje mają wysokość w `svh` → 932 → 720 px przesuwa widza z 47% na 71% aktu (≈ 21 klatek). FIX-1. Obrót telefonu — ⬜ ręcznie. |
| 5.4 | iPhone Safari: brak przeładowania karty po 3× przewinięciu; pasek adresu bez skoków | ⬜ | Nie da się zautomatyzować na Windows. Checklista w sekcji 9. Ryzyko z pkt 5.5 (pamięć GPU) dotyczy właśnie tego punktu. |
| 5.5 | Pamięć L2 w budżecie | 🟡 | Licznik silnika: **131,84 / 140 MiB** desktop, **59,77 / 60 MiB** mobile (3× pełne przewinięcie w obie strony). Proces renderera rośnie o +148 MiB desktop / +77 MiB mobile — zgodnie z licznikiem (L2 + L1 + bufor canvasu). **Ale** proces GPU Chrome rośnie dodatkowo o +257…+561 MiB (desktop) i +224…+802 MiB (emulacja telefonu) przy akcelerowanym canvasie 2D, z dużym rozrzutem między przebiegami; bez akceleracji tylko +63 / +32 MiB. To pamięć tekstur poza kontrolą silnika — FIX-2, weryfikacja na prawdziwym telefonie. |
| 5.6 | Tier C działa (reduced-motion) i wygląda dobrze | ✅ działa · ⬜ wygląd | `?tier=C` i emulacja `prefers-reduced-motion: reduce`: brak canvasu, `tier=C`, poster aktu 2 widoczny i załadowany po przewinięciu, 0 błędów. Zrzuty: `test-results/lab/chrome-tierC-*.png`. Ocena „wygląda dobrze” — ręcznie (sekcja 9). |
| 5.7 | Lighthouse mobile: Performance ≥ 85, CLS ≤ 0,05, LCP ≤ 2,5 s | ✅ | Mediana z 3 przebiegów: **Performance 100**, **LCP 913 ms**, **CLS 0**, TBT 46 ms, FCP 913 ms, SI 1263 ms. (SEO 60 = celowy `noindex` na `/lab`.) |
| 5.8 | Brak błędów w konsoli; utrata klatki nie psuje animacji | ✅ | Wszystkie scenariusze: 0 błędów konsoli, 0 wyjątków, 0 odpowiedzi 4xx/5xx. `?fail=0.2`: 35 × 404 (celowe), 0/32 pustych próbek, akt nie oznaczony jako uszkodzony, w połowie aktu narysowana = docelowa (`#67`), 99 rysowań. |

**Podsumowanie:** 5 z 8 punktów zielonych automatycznie (5.1, 5.2, 5.6-działanie, 5.7, 5.8), 2 z zastrzeżeniem (5.3, 5.5), 1 wyłącznie ręczny (5.4). Żaden punkt nie jest czerwony. **Rekomendacja dla AGENT 01:** bramkę można zamknąć po (a) teście ręcznym z sekcji 9 na iPhonie i Androidzie oraz (b) FIX-1; FIX-2, FIX-3 i FIX-6 są warunkiem przed E6 (prawdziwe klatki), nie przed E5.2.

## 2. Warunki pomiaru

- Sprzęt: laptop Windows 11, Intel i5-1335U, grafika Intel UHD, 7,7 GB RAM (ten sam, na którym powstaje projekt).
- Przeglądarka: Google Chrome **157.0.8103.79**, tryb headless (new), sterowany przez `playwright-core` **1.65.1** (Node 24.22.1). Firefox: pominięty — patrz sekcja 7.
- Build: `out/` z 2026-12-01 19:21 (żadne źródło nie było nowsze; nie przebudowywano, żeby nie przeszkadzać serwerowi sesji głównej na :4173).
- Serwer: `scripts/serve-out.mjs` na `127.0.0.1:4180–4183` (nie `localhost` — inna aplikacja trzyma `[::1]:4182`, a `localhost` rozwiązuje się najpierw do IPv6).
- Sekwencja testowa: 2 akty × 90 klatek WebP, desktop 1600×900 (~25 KB/kl.), mobile 720×1280 (~21 KB/kl.). Prawdziwe klatki będą cięższe — transfer (sekcja 4) trzeba powtórzyć na akcie 01.
- Desktop = viewport 1440×900, DPR 1. Mobile = 390×844, DPR 3, `isMobile`, `hasTouch` (emulacja, nie prawdziwy telefon).
- Każdy scenariusz w nowym kontekście przeglądarki (pusta pamięć podręczna).

## 3. Scenariusze funkcjonalne (`npm run test:lab`)

Wynik ostatniego przebiegu: **34/35 PASS, 1 KNOWN (FIX-1), 0 FAIL** → kod wyjścia 0. Raport: `test-results/lab/test-lab.json`, zrzuty `test-results/lab/*.png`.

| Scenariusz | Wynik |
|---|---|
| Pierwsza klatka (desktop) | tier A, wariant desktop, canvas 1440×900 |
| Wolny scroll w dół/górę | 0 / 0 regresji, oba akty, `test-b#89` → `test-a#0` |
| Rzuty + skoki | 0/36 pustych, maxGap 22, `maxStaleDistance` 61 (chwilowo, przy skoku `scrollTo` z końca na początek), osiada na celu |
| Resize 1440×900 → 430×932 | wariant mobile, canvas 430×932, klatka #42 = pozycja scrolla, dryf pozycji 50% → 47% aktu (w normie ≤ 3%) |
| Resize 430×932 → 1280×720 | wariant desktop, klatka #63 = pozycja scrolla, **dryf 47% → 71% aktu** → KNOWN FIX-1 |
| Emulacja telefonu (DPR 3) | wariant mobile, canvas 591×1280 (DPR ograniczony do rozdzielczości źródła), L2 maks. 59,77 MiB, L1 maks. 3,64 MiB |
| Tier C (`?tier=C`, reduced-motion) | bez canvasu, postery `test-a` i `test-b` widoczne i załadowane |
| `?fail=0.2` | 35 × 404, 0 pustych, 0 aktów uszkodzonych, `drawn = target` |
| Błędy | 0 błędów konsoli / wyjątków / 4xx-5xx poza celowymi 404 w `?fail` |

## 4. Wolne sieci (`npm run perf:lab`, CDP `Network.emulateNetworkConditions`)

Profile: **Slow 4G** = throttling Lighthouse mobile (RTT 150 ms, 1,6 Mbit/s ↓, 750 kbit/s ↑); **Fast 3G** = preset DevTools „3G” (562,5 ms, 1,44 Mbit/s, 675 kbit/s). Throttling obejmuje też `fetch` z workera (liczba odpowiedzi spada z 180 do ~18 w 5 s).

| Profil · wariant | Tier (powód) | LCP postera | 1. klatka canvas | Klatek pobranych w 5 s / L1 | Szybki scroll: puste · maks. odstęp · klatka innego aktu | Dojście do celu po scrollu |
|---|---|---|---|---|---|---|
| bez limitu · desktop | A | 308 ms | **321 ms** | 180 / 90 | 0 · 18 · 1/11 | 115 ms |
| bez limitu · mobile | A | 112 ms | **324 ms** | 180 / 90 | 0 · 12 · 0/10 | 120 ms |
| Slow 4G · desktop | A (`4g`) | 776 ms | **5031 ms** | 18 / 6 | 0 · 75 · 4/11 | 1016 ms |
| Slow 4G · mobile | A (`4g`) | 804 ms | **4893 ms** | 26 / 6 | 0 · 60 · 4/10 | 1373 ms |
| Fast 3G · desktop | **B** (`net=3g`) | 1608 ms | **7955 ms** | 17 / 4 | 0 · 75 · 4/11 | 1274 ms |
| Fast 3G · mobile | **B** (`net=3g`) | 1668 ms | **7756 ms** | 18 / 6 | 0 · 61 · 4/10 | 1691 ms |

Wnioski:
- **Nigdy pusty canvas** — do pierwszej klatki widać poster (HTML `<img>`, LCP < 1,7 s), a potem `nearestLoaded` zawsze ma co narysować.
- **Pierwsza klatka canvasu jest późno (5–8 s)**, mimo że jedna klatka to ~25 KB: od razu startuje 6 pobrań progresywnych + 3 dekodowania, które dzielą łącze z klatką docelową (FIX-4). Przy prawdziwych klatkach (~80–150 KB) czas urośnie kilkukrotnie.
- Wykrywanie słabej sieci działa: 3G → tier B. Slow 4G (RTT 150 ms) przeglądarka klasyfikuje jako `4g` → tier A.
- Przy rzucie przez całą scenę na wolnej sieci canvas przez ~1 s pokazuje ostatnią klatkę poprzedniego aktu (FIX-5) — nie jest to puste tło, ale „zamrożony” obraz.

## 5. Wydajność CPU (CDP `Emulation.setCPUThrottlingRate`)

Scroll kółkiem 60 px co 16 ms przez całą scenę w dół i w górę, start po 3,5 s (po rozgrzewce silnika `perfWarmupMs = 3000`). Wartości p75 pochodzą z `__seqStats()` (okno 2 s), próbkowane co 400 ms.

| Wariant · URL · CPU | p75 klatki — mediana / maks. | p75 dekodowania — mediana / maks. | p75 rysowania maks. | Dekodowanie „na zimno” | Obniżenia tieru |
|---|---|---|---|---|---|
| desktop · `/lab/` · ×1 | 17,2 / 17,7 ms | 28,2 / 34,3 ms | 0,1 ms | 17,1 ms | 0 |
| desktop · `/lab/` · ×4 | 26,2 / 29,9 ms | 19,3 / 27,2 ms | 0,8 ms | 11,9 ms | 0 |
| desktop · `?debug=0` · ×4 | 26,8 / 28,3 ms | 13,6 / 19,7 ms | 1,9 ms | 12,3 ms | 0 |
| mobile · `/lab/` · ×4 | 20,2 / 24,8 ms | 9,8 / 11,5 ms | 0,6 ms | 8,6 ms | 0 |
| mobile · `?debug=0` · ×4 | 19,4 / 20,2 ms | 9,8 / 11,6 ms | 0,5 ms | 10,6 ms | 0 |

Progi silnika: obniżenie A → B, gdy p75 klatki > 33 ms lub p75 dekodowania > 40 ms (min. 30 próbek). Przy CPU ×4 silnik zostaje w tierze A z zapasem ~4–13 ms. Panel diagnostyczny kosztuje niewiele (różnica w granicach szumu).

Ograniczenie metody: throttling CDP spowalnia wątek główny renderera, **nie dekodowanie w workerze** (dekodowanie przy ×4 nie rośnie, a nawet maleje, bo mniej dekodowań nakłada się w czasie). Koszt dekodowania na telefonie trzeba odczytać z panelu na prawdziwym urządzeniu (sekcja 9).

### Czy 50 ms p75 z panelu aplikacji to realny problem? — **Nie, to artefakt środowiska pomiaru.**
Powtórzyłem pomiar w panelu przeglądarki aplikacji Claude: panel był **ukryty / bez fokusu**, a w takim stanie Chromium dławi `requestAnimationFrame` do ~15 Hz. Zmierzone tam: p75 klatki **66,8 ms**, stałe przez cały scroll (= 4 × 16,7 ms), mimo że ten sam build w widocznej karcie daje 17,2 ms. Metryka silnika to odstęp między tickami rAF podczas scrolla, więc mierzy częstotliwość odświeżania, a nie koszt pracy. Dekodowanie 30–40 ms w tym samym panelu mieści się w rozrzucie desktopu bez throttlingu (17–34 ms, wyższe przy 3 równoległych dekodowaniach — czas liczony w workerze obejmuje czekanie w kolejce).

**Ale z tego wynika realne ryzyko (FIX-3):** iPhone w trybie niskiego zasilania (i część Androidów w oszczędzaniu energii) ogranicza rAF do 30 Hz → odstęp 33,3 ms > próg 33 ms → **fałszywe obniżenie do tieru B** u każdego takiego użytkownika. Dodatkowo raz zaobserwowałem jedno obniżenie A → B na desktopie podczas pomiaru pamięci przy obciążonym systemie — obniżenie jest jednokierunkowe do końca sesji.

## 6. Pamięć (3× pełne przewinięcie w dół i w górę, potem GC)

`performance.measureUserAgentSpecificMemory()` jest **niedostępne** (wymaga `crossOriginIsolated`, czyli nagłówków COOP/COEP, których statyczny hosting nie wysyła). Zamiast tego: licznik silnika + CDP (`Performance.getMetrics`, `HeapProfiler.collectGarbage`) + pamięć prywatna procesów Chrome z systemu (Win32_Process).

| Wariant | L2 silnika (maks.) | L1 (maks.) | Sterta JS | Renderer: pusta → po scrollu → po 15 s | GPU: pusta → po scrollu → po 15 s | Razem wszystkie procesy |
|---|---|---|---|---|---|---|
| desktop | **131,84 / 140 MiB** | 4,53 MiB | 3,2 MiB | 32 → 123…184 → 182 MiB | 100 → 357…661 → 313 MiB | 220 → 668…908 MiB |
| mobile (emul.) | **59,77 / 60 MiB** | 3,64 MiB | 3,3 MiB | 32 → 108…112 → 110 MiB | 98 → 322…900 → 305 MiB | 220 → 558…1137 MiB |
| desktop, canvas bez akceleracji | 131,84 MiB | 4,53 MiB | 3,2 MiB | 31 → 189 MiB | 100 → 163 MiB | 218 → 477 MiB |
| mobile, canvas bez akceleracji | 59,77 MiB | 3,64 MiB | 3,3 MiB | 32 → 118 MiB | 98 → 130 MiB | 218 → 373 MiB |

(6 przebiegów z akceleracją — zakresy min…maks., „po 15 s” z jednego przebiegu; 1 przebieg bez akceleracji — `--mem-args disable-accelerated-2d-canvas`. W jednym przebiegu desktop silnik obniżył się do tieru B (L2 = 14 klatek), stąd dolna wartość renderera 123 MiB. Węzłów DOM 127, sterta JS stała → brak wycieku po stronie JS.)

Wnioski:
- Licznik L2 silnika jest **prawdziwy**: przyrost renderera ≈ L2 + L1 + bufor canvasu (desktop 132 + 4,5 + 5 ≈ 142 MiB vs zmierzone +148).
- Budżet mobile jest wykorzystany w 99,6% — zero zapasu, ale rozmiar bitmapy zależy od wymiarów, nie od treści, więc prawdziwe klatki 720×1280 dadzą tę samą liczbę.
- **Ryzyko:** przy akcelerowanym canvasie Chrome trzyma dodatkowo kopie tekstur w procesie GPU (+224…+802 MiB, z dużym rozrzutem, częściowo zwalniane po bezczynności). W headless to SwiftShader (RAM); na telefonie to pamięć współdzielona z GPU. iOS Safari liczy ją do limitu karty — stąd test przeładowania w 5.4 jest krytyczny (FIX-2).

## 7. Lighthouse 13.6.0 mobile (`npm run lighthouse:lab`)

URL `http://127.0.0.1:4183/lab/?debug=0`, domyślna konfiguracja mobile (emulacja Moto G Power, Slow 4G, CPU ×4), 3 przebiegi. Raporty: `.lighthouse/lab-mobile-{1,2,3}.json`, podsumowanie `.lighthouse/lab-mobile-summary.json`.

| Przebieg | Perf | A11y | BP | SEO | FCP | LCP | TBT | CLS | SI |
|---|---|---|---|---|---|---|---|---|---|
| 1 | 100 | 100 | 100 | 60 | 917 ms | 917 ms | 62 ms | 0 | 1245 ms |
| 2 | 100 | 100 | 100 | 60 | 913 ms | 913 ms | 43 ms | 0 | 1263 ms |
| 3 | 100 | 100 | 100 | 60 | 913 ms | 913 ms | 46 ms | 0 | 1281 ms |
| **mediana** | **100** | 100 | 100 | 60 | 913 ms | **913 ms** | 46 ms | **0** | 1263 ms |

Uwagi: elementem LCP jest tekst nagłówka (poster nie jest LCP). Podczas ładowania pobiera się już 91 klatek = 1,9 MiB z 2,5 MiB całości — przy prawdziwych klatkach to będzie kilka–kilkanaście MiB na starcie (FIX-4). SEO 60 wynika wyłącznie z celowego `noindex, nofollow` na `/lab`.

Inne przeglądarki: **Firefox** (Playwright 159.0, rewizja 1572) pobrał się, ale Windows blokuje uruchomienie jego niepodpisanego `firefox.exe` (`spawn UNKNOWN` / „Permission denied”, także poza sandboksem; prawdopodobnie Smart App Control). `test-lab` pomija go z ostrzeżeniem. Firefox i Safari desktop → test ręczny w E7.

## 8. Lista poprawek dla silnika (do wykonania przez AGENT 03 w kolejnym kroku — w E4.4 kod nie był zmieniany)

| ID | Priorytet | Problem (dowód) | Proponowana poprawka | Jak sprawdzić |
|---|---|---|---|---|
| FIX-1 | **P1** (przed zamknięciem bramki) | Zmiana wysokości okna / obrót przesuwa widza w historii (47% → 71% aktu przy 932 → 720 px), bo `scrollY` zostaje w px, a sekcje mają `svh`. | W `Stage`: przed odświeżeniem ScrollTrigger (`refreshInit`) zapamiętać `{akt, progress}`, po `refresh` przewinąć bez animacji do tej samej pozycji (`scrollTo(start + progress × długość)`). Uważać na pasek adresu iOS (`ignoreMobileResize` już włączone — nie przywracać przy samej zmianie paska). | `npm run test:lab -- --strict` → check „story position kept” PASS; usunąć znacznik `FIX-1` w `scripts/test-lab.mjs`. |
| FIX-2 | **P1** (przed E6, wymaga telefonu) | Akcelerowany canvas: proces GPU +224…+802 MiB ponad L2 (sekcja 6). | Najpierw pomiar na iPhonie/Androidzie (sekcja 9). Jeśli potwierdzone: (a) wliczyć kopię GPU do budżetu — mniejsze `l2Count` / `l2BudgetMiB` dla mobile, (b) porównać `getContext("2d", { willReadFrequently: true })` (canvas w RAM, bez kopii tekstur) — koszt `draw` p75 musi zostać < 4 ms, (c) rozważyć `drawImage` do bufora wielkości canvasu i zamykanie bitmapy po narysowaniu dla klatek spoza okna ±N. | `node scripts/perf-lab.mjs --only mem` (± `--mem-args disable-accelerated-2d-canvas`) + Safari Web Inspector / `chrome://inspect`. |
| FIX-3 | **P1** | Próg 33 ms jest wrażliwy na częstotliwość ekranu: rAF 30 Hz (iOS Low Power Mode) = 33,3 ms → fałszywe A → B; ukryta karta (15 Hz) to samo. Obniżenie jest nieodwracalne. | (a) Mierzyć bazowy odstęp rAF w bezczynności i uznawać klatkę za złą przy > 1,9 × bazowy (zamiast stałych 33 ms); (b) pomijać pomiar, gdy `document.visibilityState !== "visible"`; (c) wymagać 2 kolejnych złych okien 2 s; (d) opcjonalnie powrót B → A po 10 s dobrych pomiarów. | Test z `requestAnimationFrame` dławionym do 30 Hz w `test-lab` (wstrzyknięty wrapper) → oczekiwane 0 obniżeń. |
| FIX-4 | P2 | Pierwsza klatka canvasu po 5,0 s (Slow 4G) / 7,9 s (3G), choć klatka ma 25 KB; Lighthouse: 1,9 MiB klatek pobranych w trakcie ładowania. | Do pierwszego rysowania wysyłać tylko klatkę docelową (+ ewentualnie 1–2 sąsiednie); progresywny prefetch startować po pierwszym rysowaniu i po `load`; przy `saveData` / tier B ograniczyć prefetch do aktywnego aktu. | `perf:lab --only net`: 1. klatka Slow 4G < 1,5 s; Lighthouse „total byte weight” spada. |
| FIX-5 | P2 | Szybki rzut przez granicę aktu na wolnej sieci: ~1 s widać ostatnią klatkę poprzedniego aktu (4/11 próbek). | Gdy aktywny akt nie ma w L2 żadnej klatki dłużej niż ~300 ms, pokazać jego poster (mechanizm z `failedActs` już istnieje) i chować go po pierwszym rysowaniu. | `perf:lab --only net`: `wrongAct` = 0 albo widoczny poster. |
| FIX-6 | **P2** (przed E5.3 aktu 07) | Akt jednoklatkowy (akt 07): jeśli jego jedyna klatka nie dotrze (404 / błąd sieci), akt **nigdy** nie zostanie uznany za uszkodzony, bo próg to `max(3, frameCount × 0,5)` = 3 nieudane klatki, a akt ma tylko 1. Canvas zostaje wtedy na ostatniej klatce aktu 06, zamiast pokazać poster aktu 07. Szczegóły w sekcji 8a. | W `markFailed`: próg `min(frameCount, max(3, ceil(frameCount × actFailShare)))`. Dodatkowo dodać do labu akt `test-c` z 1 klatką i sprawdzić go w `test-lab` (także z `?fail=1`). | `npm run test:lab` z aktem `test-c`. |
| FIX-7 | P3 | Po resize, do odświeżenia ScrollTrigger (~0,2–1 s), silnik trzyma klatkę ze starego układu. | Przy FIX-1 wywołać `setTarget` od razu po `refresh`. | check „engine frame matches scroll position” bez 1 s oczekiwania. |

### 8a. Ocena: akt z `frameCount = 1` (propozycja AGENT 02 dla aktu 07) — tylko odczyt kodu, bez zmian

**Werdykt: obsługiwany — z jednym wyjątkiem przy błędzie ładowania (FIX-6).**

`scripts/build-manifest.mjs` — ✅
- Jedna klatka `07_0000.webp` w każdym wariancie spełnia wszystkie reguły: numeracja od 0 bez luk, `frames.length = 1 ≠ 0`, jednakowe wymiary, równa liczba klatek desktop = mobile (1 = 1), poster wymagany jak w każdym akcie.
- Nic nie dzieli przez `frameCount − 1`.

`lib/sequence/engine.ts` — ✅ w normalnej pracy:
- `targetFrame = round(p × (1 − 1)) = 0` dla każdego `p` → brak dzielenia przez zero i brak NaN.
- `nearestLoaded` sprawdza `d = 0` (klatka 0), potem pętla się kończy.
- Prefetch progresywny bierze klatkę 0 (`f % step === 0`, a także `f === frameCount − 1`).
- Okno L2 (`windowFrames`) i `refAt` liczą pozycje globalne poprawnie (akt zajmuje 1 pozycję).
- Wcześniejsze ładowanie od `nextActAt = 0,5` aktu 06 pobierze ją z wyprzedzeniem.
- Skutek dla widza: na całej długości sekcji aktu 07 canvas pokazuje jedną nieruchomą klatkę, a tekst HTML przewija się normalnie. To jest zamierzone zachowanie.

⚠️ **Przy błędzie:** `markFailed` uznaje akt za uszkodzony dopiero po `max(3, 1 × 0,5) = 3` nieudanych klatkach. Akt jednoklatkowy nie może tego osiągnąć, więc po 404 jego poster się nie pokaże, a `nearestLoaded` zwróci −1 → canvas zostanie na klatce aktu 06. Dotyczy każdego aktu z < 3 klatkami. Poprawka: FIX-6.

Alternatywa bez silnika: akt 07 jako zwykły `<img>`/poster poza canvasem. Nie jest jednak potrzebna, jeśli FIX-6 zostanie wdrożony; jedna klatka w L2 kosztuje tyle co każda inna (desktop ~5,5 MiB, mobile ~3,5 MiB bitmapy).

Narzędzia (nie silnik): `scripts/serve-out.mjs` nie przechodzi `prettier --check` (drobne formatowanie, plik sesji głównej).

## 9. Checklista testu ręcznego — iPhone (Safari) i Android (Chrome)

### Przygotowanie (laptop)
1. Na laptopie w folderze projektu: `npm run preview` (serwer `out/` na porcie 4173, nasłuchuje na wszystkich interfejsach).
2. Telefon w **tej samej sieci Wi-Fi** co laptop. Na telefonie otwórz: **http://192.168.1.11:4173/lab/**
3. Jeśli strona się nie otwiera: Windows zapyta o zaporę dla Node.js — zezwól dla sieci **prywatnej**. Jeśli nie zapytał: Zabezpieczenia Windows → Zapora → Zezwalaj aplikacji → Node.js → zaznacz „Prywatna”.
4. W prawym dolnym rogu ma być **panel diagnostyczny** (tier, wariant, klatki, p75…). Jeśli go nie widać, usuń z adresu `?debug=0`.

### Co klikać i co obserwować (oba telefony)
Zapisuj wyniki w tabeli na dole. „Panel” = wartości z panelu diagnostycznego.

| # | Krok | Oczekiwane | Problem, jeśli… |
|---|---|---|---|
| 1 | Otwórz stronę, odczekaj 5 s, przewiń do „Akt testowy 1”. | Obraz z numerem klatki; panel: tier **A**, wariant **mobile**. | Czarny ekran > 2 s; tier B bez powodu (zanotuj „reasons”). |
| 2 | Przewijaj **powoli** palcem w dół przez oba akty, potem w górę. | Numer na obrazie rośnie w dół, maleje w górę; akt 2 zaczyna się bez „mrugnięcia” i bez powrotu do klatki 0. | Skoki numeru, cofanie się, zacięcia. |
| 3 | 5 × **szybki rzut** palcem w dół do końca i z powrotem na górę. | Obraz nadąża lub chwilę stoi na bliskiej klatce; nigdy czarny / pusty prostokąt. Zanotuj z panelu `max Δ`. | Pusty/czarny canvas, zawieszenie > 0,5 s. |
| 4 | Przewijaj **wolno przy samej górze**, aż pasek adresu schowa się i pojawi kilka razy. | Tekst i obraz nie podskakują. | Wyraźny skok strony lub klatki przy chowaniu paska. |
| 5 | W połowie aktu 1 (napis „Tekst jest w HTML” na ekranie) **obróć telefon** poziomo, potem pionowo. | Obraz wypełnia ekran (bez czarnych pasów), po obrocie nadal widać ten sam fragment historii (± kilka klatek). Zanotuj numer klatki przed i po. | Czarne pasy, rozciągnięty obraz, przeskok do innego aktu (= potwierdzenie FIX-1). |
| 6 | **3 × pełne przewinięcie** w dół i w górę (całość), odczekaj 10 s, przełącz się na inną aplikację na 30 s i wróć. | Strona jest w tym samym miejscu. | **iPhone:** komunikat „Ta strona została ponownie załadowana, ponieważ wystąpił problem” albo powrót na górę = **przeładowanie karty (5.4 ❌)**. |
| 7 | Zapisz z panelu: `tier`, `p75 frame`, `p75 decode`, `l2` (MiB), `draws · stale (max Δ)`. | p75 frame ≤ 33 ms (ekrany 120 Hz pokażą ~8 ms), p75 decode ≤ 40 ms, l2 ≤ 60 MiB, tier bez `↓`. | `tier B (↓1)` = silnik sam obniżył jakość — zapisz, kiedy. |
| 8 | **Tryb niskiego zasilania** (iPhone: Ustawienia → Bateria → Tryb niskiego zasilania; Android: Oszczędzanie baterii) → odśwież stronę → przewijaj 10 s. | Tier zostaje A. | `B (↓1)` = potwierdzenie FIX-3. Po teście wyłącz tryb. |
| 9 | **Ogranicz ruch** — patrz niżej — odśwież stronę, przewiń całość. | Panel: tier **C**; zamiast animacji statyczne obrazy aktów, które płynnie się podmieniają; tekst czytelny. Oceń: „wygląda dobrze?” | Pusty ekran, migotanie, nieczytelny tekst. Po teście wyłącz ograniczenie ruchu. |

### Jak włączyć ograniczenie ruchu (krok 9)
- **iPhone (iOS):** Ustawienia → Dostępność → Ruch → **Ogranicz ruch** (włącz).
- **Android (czysty / Pixel):** Ustawienia → Ułatwienia dostępu → Kolor i ruch → **Usuń animacje** (włącz). Na starszych wersjach: Ułatwienia dostępu → „Usuń animacje”.
- **Samsung (One UI):** Ustawienia → Ułatwienia dostępu → Ulepszenia widoczności → **Ogranicz animacje** / „Usuń animacje”.
- Po zmianie ustawienia odśwież stronę (wykrywanie odbywa się przy wejściu).

### Pomiar pamięci — iPhone (Safari Web Inspector, wymaga Maca)
1. iPhone: Ustawienia → Safari → Zaawansowane → **Web Inspector** (włącz).
2. Podłącz iPhone kablem do Maca, na Macu Safari → Ustawienia → Zaawansowane → zaznacz „Pokaż funkcje dla twórców stron” (menu **Programowanie**).
3. Na iPhonie otwórz `/lab/`. Na Macu: Programowanie → [nazwa iPhone’a] → `Lab — silnik sekwencji`.
4. W Web Inspectorze zakładka **Timelines (Osie czasu)** → ikona ustawień → zaznacz **Memory** → nagrywanie (●).
5. Na iPhonie zrób krok 6 (3 × pełne przewinięcie), zatrzymaj nagrywanie.
6. Odczytaj w Memory: **maksimum całkowite** oraz kategorie *Images* i *Layers* (tu będą bitmapy i tekstury canvasu), *JavaScript* (powinno być małe, ~kilka MiB). Budżet silnika: obrazy ≈ 60 MiB; zanotuj, ile razem pokazuje *Images + Layers* (ryzyko FIX-2: jeśli > ~200 MiB).
7. **Bez Maca:** pomiń pomiar — najważniejszy jest krok 6 (czy karta się nie przeładowała) i wartość `l2` z panelu.

### Pomiar pamięci — Android (Chrome, z laptopa)
1. Telefon: Ustawienia → Informacje o telefonie → 7 × „Numer kompilacji” (tryb dewelopera) → Opcje programisty → **Debugowanie USB** (włącz).
2. Podłącz kablem do laptopa, na laptopie w Chrome otwórz `chrome://inspect/#devices`, zaakceptuj na telefonie.
3. Przy karcie `/lab/` kliknij **inspect** → w DevTools: menu ⋮ → More tools → **Performance monitor** (zaznacz *JS heap size*, *DOM Nodes*) oraz zakładka **Memory** → „Heap snapshot” po kroku 6.
4. Pamięć całego procesu: na telefonie Opcje programisty → **Uruchomione usługi** (lub Ustawienia → Pamięć) → Chrome — zanotuj przed wejściem na stronę i po kroku 6.

### Tabela wyników (do odesłania sesji głównej)

| Urządzenie / system / przeglądarka | 1 | 2 | 3 (max Δ) | 4 | 5 (klatka przed/po) | 6 przeładowanie? | 7 (tier · p75 frame · p75 decode · l2) | 8 Low Power | 9 tier C wygląd | Pamięć (Images+Layers / proces) |
|---|---|---|---|---|---|---|---|---|---|---|
| iPhone … / iOS … / Safari | | | | | | | | | | |
| Android … / … / Chrome | | | | | | | | | | |

## 10. Jak powtórzyć pomiary

```powershell
npm run build            # tylko gdy zmieniły się źródła; nie w trakcie, gdy coś czyta out/
npm run test:lab         # bramka funkcjonalna (exit 1 przy FAIL; --strict traktuje KNOWN jako FAIL)
npm run perf:lab         # sieć + CPU + pamięć → test-results/lab/perf-lab.json (~6 min)
npm run lighthouse:lab   # 3 × Lighthouse mobile → .lighthouse/lab-mobile-summary.json
```
Opcje: `--port N` (domyślnie 4180 / 4181 / 4183 — nigdy 4173), `--browsers chrome,firefox`, `--only net,cpu,mem`, `--mem-args disable-accelerated-2d-canvas`, `--runs 5`. `test-results/` i `.lighthouse/` są w `.gitignore`.
