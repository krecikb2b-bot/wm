# IMAGE_SEQUENCE_ENGINE

Status: v1.1 (prototyp E4.3 + import filmów) · 2026-12-02 · Właściciel: AGENT 03
Kod: `lib/sequence/*`, `components/story/Stage.tsx`, `components/lab/DebugPanel.tsx`, strona `app/lab/page.tsx`.
Decyzje nadrzędne: `TECHNICAL_ARCHITECTURE.md` §3–§6, `SCROLL_TIMELINE.md`.

## 1. Kontrakt z AGENT 02 (pliki)
```
public/seq/{act}/{desktop|mobile}/{act}_{0000}.webp   klatki, numeracja od 0000, ciągła, 4 cyfry
public/seq/{act}/{desktop|mobile}/poster.webp         kadr statyczny (tier C, LCP, awaria aktu)
public/seq/{act}/act.json                             meta reżyserska (opcjonalna)
public/seq/manifest.json                              GENEROWANY: npm run build:manifest (też w prebuild)
```
`act.json`:
```json
{ "fallbackColor": "#0B110D", "isAI": true,
  "focal": { "desktop": { "x": 0.5, "y": 0.5 }, "mobile": { "x": 0.5, "y": 0.45 } } }
```
`scripts/build-manifest.mjs` przerywa build (exit 1), gdy: liczba klatek desktop ≠ mobile, w numeracji jest luka lub obca nazwa pliku, klatki jednego wariantu mają różne wymiary, brakuje wariantu lub posteru. Wymiary i `bytesTotal` czyta z plików (sharp).

Uwaga kadrowania mobile: źródło 720×1280 (9:16) na telefonie ~19,5:9 traci ok. 18% szerokości (cover). Ważna treść w środkowych ~80% szerokości lub ustawić `focal`.

## 2. Moduły
| Plik | Rola |
|---|---|
| `types.ts` | typy manifestu, `Tier`, `Variant`, `EngineStats` |
| `manifest.ts` | `frameUrl()`, `pickActs()`, walidacja |
| `capability.ts` | `detectTier(override)` → A/B/C + powody; `detectVariant()` (pion → mobile) |
| `loader.worker.ts` | fetch → Blob (L1, LRU po bajtach) → `createImageBitmap` → transfer; retry; deduplikacja żądań |
| `protocol.ts` | typy wiadomości main ↔ worker |
| `cache.ts` | L2: okno `ImageBitmap`, eviction „najdalej od bieżącej pozycji”, zawsze `bitmap.close()` |
| `renderer.ts` | canvas 2D `alpha:false`, bufor = CSS × min(DPR, cap), ograniczony rozdzielczością źródła; cover + focal |
| `perf.ts` | rolling p75 (okno 2 s) |
| `engine.ts` | scheduler (okno dekodowania + prefetch progresywny), `nearestLoaded`, rysowanie na `gsap.ticker`, zmiana wariantu, obniżanie tieru |

## 3. API
```ts
const engine = createSequenceEngine({ canvas, acts, tier: "A" | "B", variant?, failRate?, onFirstDraw?, onActFailed? });
engine.setTarget(actId, progress);     // 0..1, wygładzony scrub z ScrollTriggera
engine.setActiveAct(actId);            // z onToggle; zwalnia z L2 akty dalej niż ±1
engine.preloadAct(actId, { priority }); // "high" = prefetch niezależnie od pozycji
engine.releaseAct(actId);
engine.onTierChange(cb);               // A → B w locie
engine.getStats();                     // panel debug, window.__seqStats()
engine.destroy();                      // ticker, worker, close() wszystkich bitmap
```
Tier C nie tworzy silnika ani workera — `Stage` pokazuje `<picture>` z posterami (portrait → wariant mobile).

## 4. Algorytm
- **Pozycja globalna** = offset aktu + klatka. Okno L2 i eviction liczone w tej przestrzeni, więc okno naturalnie przechodzi przez granicę aktów (pierwsze klatki aktu N+1 są gotowe przed wejściem).
- **Okno dekodowania**: klatka docelowa, potem na przemian 65% w kierunku scrolla / 35% wstecz. Max w locie: 3 dekodowania (A), 2 (B).
- **Prefetch L1** (tylko blob, bez dekodowania): co 8. → co 4. → co 2. → wszystkie (+ ostatnia klatka w 1. przejściu), w każdym przejściu sortowane po odległości od bieżącej klatki (kierunek scrolla tańszy ×1,5). Akty: aktywny; N+1 od 50% aktu N; N−1 przy scrollu w górę w pierwszej połowie aktu. Max 6 (A) / 4 (B) w locie.
- **Rysowanie**: tylko przy zmianie celu / nowej bitmapie / resize. `nearestLoaded(target)` szuka najbliższej zdekodowanej klatki aktywnego aktu; gdy nic nie ma — canvas zostaje z poprzednim obrazem (nigdy nie jest czyszczony poza resize, po którym od razu rysujemy ostatnią bitmapę). Narysowana bitmapa jest chroniona przed eviction.
- **Resize / obrót**: `ResizeObserver` na canvasie. Zmiana proporcji pion/poziom → `setVariant`: czyszczenie L1/L2 (poza narysowaną klatką, która zostaje na ekranie do pierwszej nowej), nowe URL-e.
- **Błędy**: fetch powtarzany 2× (back-off 250 ms, 1 s) przy błędzie sieci / 5xx; 404/410 bez powtórzeń (patrz INTEGRATION_LOG D-005). Klatka nieudana → pomijana przez `nearestLoaded`. ≥ 50% klatek aktu (min. 3) nieudanych → `onActFailed` → poster tego aktu nad canvasem.
- **Perf (FIX-3, INTEGRATION_LOG D-025)**: bazowy odstęp rAF = p25 odstępów ticków **bez scrolla** z ostatnich 5 s, przycięty do [16,7; 50] ms (podłoga 60 Hz — ekran 120 Hz spadający do równych 60 Hz nie jest powodem do obniżenia). Po 3 s rozgrzewki ocenia się rozłączne okna ~2 s scrollowania (≥ 30 próbek): okno złe, gdy p75 interwału klatki > **1,9 × bazowy** albo p75 dekodowania > 40 ms (≥ 10 dekodowań). **2 kolejne złe okna** → tier A → B (mniejsze okno L2, mniejszy budżet L1, mniej równoległości). Nic nie jest mierzone, gdy `document.visibilityState !== "visible"`; po powrocie na kartę próbki są zerowane. **Powrót B → A** po 5 kolejnych wyraźnie dobrych oknach (≈ 10 s scrolla: p75 klatki ≤ 0,75 × limit, p75 dekodowania ≤ 34 ms), maks. 1 raz na sesję i tylko gdy obniżenie nastąpiło w locie (tier B z detekcji urządzenia zostaje). B → C w locie nie jest robione (zmiana trybu byłaby skokowa).
- **Resize a pozycja w historii (FIX-1, FIX-7, D-024)**: `Stage` na `refreshInit` ScrollTrigger zapamiętuje `{akt, progress}` (ze starych `start/end` i bieżącego `scrollY`), a na `refresh` przewija `scrollTo({ behavior: "instant" })` do tej samej pozycji w nowym układzie (tylko gdy różnica > 1 px i tylko wewnątrz sceny), kończy tween `scrub` (`getTween().progress(1)`) i od razu woła `engine.setTarget` / `setActiveAct`. Pasek adresu na dotyku nie wywołuje refresh (`ignoreMobileResize`) i nie zmienia `svh`, więc nie przywraca.
- **Start**: `Stage` uruchamia detekcję i silnik w `requestIdleCallback` (timeout 1,5 s; Safari: `setTimeout` 200 ms), żeby nie dokładać do długiego zadania hydracji (TBT).

## 5. Parametry (`ENGINE_CONFIG` w `engine.ts`)
| Parametr | Wartość |
|---|---|
| L2 (liczba) | A 24, B 14 — dodatkowo ograniczone budżetem MiB |
| L2 budżet | desktop 140 MiB, mobile 60 MiB (1600×900 = 5,49 MiB/klatkę → 24; 720×1280 = 3,52 MiB → 17) |
| L1 budżet | A: 64 / 32 MiB, B: 32 / 20 MiB (desktop / mobile) |
| DPR cap | desktop 1,5, mobile 2 |
| ScrollTrigger | `scrub: 0.5`, `ease: "none"`, start `top top`, koniec `bottom top` (ostatni akt `bottom bottom`) — zakresy aktów stykają się bez martwej strefy |
| Scena | `sticky top-0 h-svh`, `ScrollTrigger.config({ ignoreMobileResize: true })`, bez pin/snap/preventDefault/normalizeScroll |

## 6. /lab
`npm run dev` → http://localhost:3000/lab/ albo `npm run build && npm run preview` → http://localhost:4173/lab/
Parametry: `?tier=A|B|C` (wymuszenie), `?fail=0.2` (20% klatek → 404, deterministycznie), `?debug=0` (bez panelu).
Panel debug: tier (+ liczba obniżeń ↓ i powrotów ↑), wariant, akt, klatka docelowa/narysowana, L1 (liczba, MiB), L2 (liczba/max, MiB), w locie, nieudane, liczba rysowań i „nieaktualnych” rysowań (max Δ), p75 interwału klatki (z limitem i bazowym odstępem rAF) / rysowania / dekodowania, rozmiar bufora canvasu. `window.__seqStats()` zwraca to samo dla testów automatycznych.

## 7. Znane ograniczenia
- Turbopack emituje dodatkowo surowe źródło `loader.worker.ts` w `out/_next/static/media/` (worker działa z poprawnego chunka `turbopack-worker-*.js`); nieszkodliwe, do sprawdzenia przy aktualizacji Next.
- Brak dekodowania z `resizeWidth` (bitmapy w pełnej rozdzielczości źródła) — do rozważenia, jeśli pamięć na iPhonie okaże się za duża.
- AVIF nie testowany (brak prawdziwych klatek).

## 8. Import filmów (MP4 → klatki)
Skrypt `scripts/import-video.mjs` zamienia filmy z generatora (prompty: `docs/PROMPTY_FILMOW.md`) na klatki zgodne z kontraktem z §1. ffmpeg nie musi być zainstalowany w systemie — używany jest pakiet npm `ffmpeg-static` 5.3.0 (devDependency, ffmpeg 6.1.1; licencja GPL-3.0-or-later — narzędzie tylko do budowania, binarka nie trafia na stronę).

**Polecenie (jeden akt):**
```
npm run import:video -- --act 01-forest --desktop film16x9.mp4 [--mobile film9x16.mp4] [--fps 24] [--frames 72]
```
- Kilka filmów na akt — po przecinku, w kolejności odtwarzania (bez spacji): `--desktop a.mp4,b.mp4,c.mp4` (tak samo `--mobile`).
- Bez `--mobile`: wersja telefonu jest wycinana ze środka filmu 16:9 (okno 9:16; przesunięcie `--focal-x 0..1`, domyślnie 0.5). Przy prawdziwym filmie 9:16 jakość będzie lepsza.
- `--fps` — ile klatek na sekundę filmu pobrać (domyślnie 24). `--frames N` — docelowa liczba klatek aktu (równomierne próbkowanie); wartości startowe z `SCROLL_TIMELINE.md` (np. akt 01: 72). Bez `--frames` liczba = mniejsza z desktop/mobile.
- Desktop i mobile zawsze dostają **tę samą** liczbę klatek (warunek `build-manifest`).
- Rozmiary i jakość: desktop 1600×900, mobile 720×1280 (cover, lanczos), WebP q 76 (`--quality`), poster = klatka 0 w q 81.
- Jeśli akt ma już klatki, skrypt przerywa — nadpisanie tylko z `--replace`. `act.json` jest tworzony tylko, gdy go brak (`isAI: true`, kolor tła z obrazu — do przejrzenia).
- Na końcu uruchamia `build-manifest` dla katalogu docelowego (wyłączenie: `--no-manifest`). Próbny import poza stroną: `--out <katalog>` (np. folder tymczasowy) — `public/seq` nie jest wtedy ruszane.
- Ostrzeżenia: film o niższej rozdzielczości niż docelowa (powiększanie), różna długość desktop/mobile (>15%), `--frames` większe niż liczba klatek w filmie (powtórzone klatki).

Test 2026-12-02 na `assets-src/01-forest/masters/raw/01-forest_V1_169_v001_s24601.mp4` (1280×704, 1,38 s, 24 fps) do katalogu tymczasowego: 33 + 33 klatki w 4,9 s; desktop 44 KB/klatkę, mobile 18 KB/klatkę; `build-manifest` OK. Sklejanie 2 filmów + osobny 9:16, wyrównanie 66/24 → 24, `--frames 72`, blokada bez `--replace` — sprawdzone. Uwaga: ten plik ma 1280×704 → powiększenie ×1,28 (desktop) / ×1,82 (mobile z kadru 16:9) — eksportować w 1080p lub wyżej.
