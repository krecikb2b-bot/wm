# DEEP RESEARCH — technologia filmowej strony scrollytelling

Data opracowania: 1 grudnia 2026
Zakres: stack, silnik sekwencji klatek sterowany scrollem, wydajność (mobile, iOS Safari), fallbacki, a11y, SEO, Core Web Vitals.

Oznaczenia używane w dokumencie:
- **[FAKT]** — potwierdzone w źródle (link w sekcji Źródła, numer w nawiasie kwadratowym, np. [S3]).
- **[SZACUNEK]** — moje wyliczenia lub oszacowania, do sprawdzenia w prototypie.
- **[ZAŁOŻENIE]** — przyjęte bez bezpośredniego źródła (wiedza ogólna / praktyka), do zweryfikowania.
- **[REKOMENDACJA]** — decyzja proponowana dla projektu.

Uwaga metodyczna: część stron (m.in. strony wydań TypeScript, Vite 8, three.js, @gsap/react) zweryfikowałem tylko na podstawie tytułów i dat w wynikach wyszukiwania, bez pobrania treści — są oznaczone „(tylko wynik wyszukiwania)”. Wersje mogły się zmienić po dacie źródła; przed `npm install` sprawdzić `npm view <pakiet> version`.

---

## 1. Stan technologii na koniec 2026 (wersje)

| Technologia | Stan / wersja | Status weryfikacji |
|---|---|---|
| Next.js | Najnowszy minor: **16.4** (6.10.2026), regularne wydania bezpieczeństwa (ostatnie: 3.11.2026) | [FAKT] [S1] |
| React | **19.3** (9.09.2026): stabilne `<ViewTransition>`, Fragment Refs, `use(browser())` do wyłączenia SSR komponentu | [FAKT] [S2] |
| Astro | **6.0** (10.03.2026), Vite 7, Node 22+, Fonts API, CSP API | [FAKT] [S3] |
| Vite | **8** z bundlerem Rolldown (marzec 2026), istnieje też 8.1 | (tylko wynik wyszukiwania) [S4] |
| TypeScript | 6.0 (23.03.2026), **7.0** natywny (8.07.2026) | (tylko wynik wyszukiwania) [S5] |
| Tailwind CSS | **4.3** (8.05.2026): utility scrollbarów, `@container-size`, `zoom-*` | [FAKT] [S6] |
| GSAP | **3.15** (13.04.2026): `easeReverse` (osobny ease przy odtwarzaniu wstecz), `yoyoEase` zdeprecjonowany | [FAKT] [S7] |
| Licencja GSAP | Webflow: GSAP „100% free for all users”, także komercyjnie, **wszystkie dawne pluginy Club** (np. SplitText) za darmo | [FAKT] [S8] — pełnych warunków licencji (gsap.com/pricing) nie pobrałem |
| @gsap/react | `useGSAP` — automatyczny cleanup przez `gsap.context()` | [FAKT] [S9], wersja 2.1.x (tylko wynik wyszukiwania) |
| Lenis | **1.3.27** w README | [FAKT] [S10] |
| WebCodecs | Chrome/Edge 94+, Firefox 130+, Safari/iOS **pełne od 26.0** (częściowe 16.4–18.7); globalnie ~96% (z częściowym) | [FAKT] [S11] |
| OffscreenCanvas | Safari/iOS pełne od 17.0; globalnie ~97% | [FAKT] [S12] |
| createImageBitmap | Safari/iOS pełne od 17.0 (częściowe 15–16.x); globalnie ~97% | [FAKT] [S13] |
| ImageBitmap.close() | Baseline „widely available” od 09.2021 | [FAKT] [S14] |
| svh/lvh/dvh | Chrome 108, Firefox 101, Safari 15.4 | [FAKT] [S15] |
| navigator.deviceMemory | Niestandardowe, „Limited availability”, tylko HTTPS, wartości zaokrąglane do potęgi 2 (np. 2–32) | [FAKT] [S16]; brak w Safari/Firefox — [ZAŁOŻENIE], tabela MDN się nie wczytała |
| three.js | Nie weryfikowałem bieżącej wersji (niepotrzebny w rekomendowanej architekturze) | — |

---

## 2. Porównanie frameworków

### 2.1 Czy SSR/SSG jest potrzebne?
Strona jest w praktyce statyczna (treść firmy, oferta, kontakt). Potrzebny jest **pre-render HTML w czasie buildu (SSG)** — dla SEO i LCP — ale **nie** SSR na żądanie. Formularz kontaktowy można obsłużyć zewnętrznym endpointem (np. funkcja serverless / usługa formularzy) [ZAŁOŻENIE].

| Kryterium | Next.js 16 (`output: 'export'`) | Astro 6 | Vite 8 + React (SPA) |
|---|---|---|---|
| HTML w buildzie (SEO) | Tak — Server Components renderowane w buildzie, plik HTML na trasę [S17] | Tak (domyślnie statyczny) | Nie bez dodatkowego pre-renderu |
| Ilość JS na kliencie | Runtime React + Next | Minimalny (wyspy) [ZAŁOŻENIE: model wysp — nie opisany w [S3]] | Runtime React |
| Hosting | Dowolny serwer statyczny [S17] | Dowolny statyczny | Dowolny statyczny |
| Ograniczenia | Brak domyślnego optymalizatora `next/image`, brak Server Actions, rewrites, headers itd. w eksporcie [S17] | Inny model komponentów (.astro + wyspy React) | SEO/LCP słabsze |
| Zgodność z briefem | Brief wymienia Next.js | — | — |
| Ekosystem GSAP/React | `useGSAP` działa (isomorphic layout effect) [S9] | Działa w wyspie React | Działa |

**[REKOMENDACJA]** Next.js 16.x z `output: 'export'` (statyczny eksport) + React 19.3 + TypeScript. Powody: zgodność z briefem, pełny HTML w buildzie, możliwość późniejszego „upgrade'u” do funkcji serwerowych [S17], dojrzała integracja z GSAP. Silnik sekwencji to jeden komponent kliencki (`'use client'`), reszta strony jako Server Components renderowane w buildzie.
**Alternatywa równorzędna:** Astro 6 + jedna wyspa React dla silnika — mniej JS, ale nowy model dla zespołu. Wybór Next.js nie jest krytyczny dla wydajności, bo koszt runtime’u jest mały w porównaniu z wagą klatek (ok. 10–30 MB) [SZACUNEK].
**Odrzucone:** Vite + React SPA — bez pre-renderu treść biznesowa nie trafia do HTML.

Konsekwencja statycznego eksportu: obrazy (klatki, postery) generujemy **skryptem w buildzie** (np. sharp/ffmpeg), a w HTML używamy zwykłych `<img>`/`<picture>` z `fetchpriority`, nie domyślnego loadera `next/image` [S17].

### 2.2 Tailwind CSS 4.3
**[REKOMENDACJA]** Tak, do warstwy HTML (sekcje, typografia, layout, formularz). Silnik canvas nie korzysta z Tailwinda. Przydatne: `h-svh` / `h-dvh` do sceny (zob. §6), utility scrollbarów z 4.3 [S6].

### 2.3 GSAP + ScrollTrigger + useGSAP
- **[FAKT]** `scrub: true` wiąże postęp animacji bezpośrednio z postępem ScrollTriggera; `scrub: <liczba>` dodaje wygładzanie: liczba = czas w sekundach „doganiania” [S18].
- **[FAKT]** `pin` + uwaga: nie animować samego przypiętego elementu, tylko dzieci [S18].
- **[FAKT]** `fastScrollEnd` (domyślnie próg 2500 px/s), `preventOverlaps`, `anticipatePin: 1`, `invalidateOnRefresh`, `self.direction` (1/−1), `self.getVelocity()` [S18].
- **[FAKT]** Przy numerycznym `scrub` animacja „dojeżdża” jeszcze chwilę po zatrzymaniu scrolla — logikę zależną od animacji umieszczać w `onUpdate` animacji, nie triggera [S18].
- **[FAKT]** `ScrollTrigger.matchMedia()` jest zdeprecjonowane — używać `gsap.matchMedia()` [S18].
- **[FAKT]** `useGSAP`: zakres `scope`, automatyczny revert przy odmontowaniu, `contextSafe()` dla callbacków po zakończeniu hooka, w przeglądarce `useLayoutEffect`, na serwerze `useEffect` [S9].
- **[FAKT]** GSAP 3.15 dodał `easeReverse` — osobny ease przy odtwarzaniu wstecz (przydatny w animacjach tekstu przy scrollu w górę) [S7].

**[REKOMENDACJA]** GSAP 3.15+ (ScrollTrigger + opcjonalnie SplitText do nagłówków). Klatki: **`scrub: 0.3–0.6`** (wygładza skoki kółka myszy, nie „pływa” za bardzo — [SZACUNEK], do strojenia w prototypie).

### 2.4 Lenis (smooth scroll)
- **[FAKT]** `syncTouch` domyślnie `false` (na dotyku zostaje natywny scroll); przy iOS < 16 bywa niestabilny [S10].
- **[FAKT]** `respectReducedMotion: true` domyślnie — przy `prefers-reduced-motion: reduce` wygładzanie jest wyłączone (`lerp = 1`) [S10].
- **[FAKT]** Ograniczenia: 60 fps max na Safari, **30 fps w trybie oszczędzania energii**, brak natywnego scroll-snap, problemy nad iframe [S10].
- **[FAKT]** Integracja: `lenis.on('scroll', ScrollTrigger.update)`, `gsap.ticker.add(t => lenis.raf(t*1000))`, `gsap.ticker.lagSmoothing(0)` [S10].

**[REKOMENDACJA]** **Nie w MVP.** `scrub` z liczbą daje już wygładzenie samej sekwencji; Lenis dokłada ryzyko (iOS, power mode, a11y, iframe z mapą Google w kontakcie). Ewentualnie później: tylko desktop (wheel), `syncTouch: false`, test A/B odczucia.

### 2.5 `ScrollTrigger.normalizeScroll()` i `ignoreMobileResize`
- **[FAKT]** `normalizeScroll(true)` przenosi scroll do wątku JS, zmniejsza skoki paska adresu i błędy pozycji w iOS Safari; jest **eksperymentalny**, może nie pokazywać natywnego scrollbara; oddaje kontrolę przy multi-touch/zoomie [S19].
- **[FAKT]** Na najnowszym iOS w orientacji pionowej pasek adresu i tak się chowa/pokazuje; `ScrollTrigger.config({ ignoreMobileResize: true })` pomija refresh przy tych resize’ach (kosztem mniejszej dokładności pozycji) [S19].

**[REKOMENDACJA]** `ignoreMobileResize: true` — tak. `normalizeScroll` — **nie** domyślnie (scroll-jacking, eksperymentalny); włączyć tylko, jeśli testy na iPhonie pokażą skoki, których nie da się usunąć inaczej.

---

## 3. Technika renderowania klatek — porównanie

| Technika | Plusy | Minusy | Ocena |
|---|---|---|---|
| **Sekwencja obrazów → Canvas 2D** (`drawImage`) | Klatkowo dokładna, identyczna przód/tył, pełna kontrola ładowania i priorytetów, wsparcie ~100% | Duża łączna waga plików; pamięć zdekodowanych bitmap | **Rdzeń rekomendacji** |
| **`<video>` + `currentTime`** | Mała waga przy normalnym kodowaniu (ok. 1–2 MB przy ~1280 px) [S20] | `currentTime = x` daje **najbliższą klatkę możliwą do seeka**, przy keyframe co 2–10 s scrub skacze [S20]; naprawa all-intra (`-g 1`) zwiększa wagę: ~8 MB MP4 / ~13 MB WebM (przykład ~1280 px, 30 fps), 1080p all-intra może przekroczyć 100 MB [S20] | Fallback „krótkie wideo” (autoplay, nie scrub), ewentualnie scrub dla tier średniego |
| **WebCodecs `VideoDecoder`** | Mała waga (inter-frame), dekodowanie sprzętowe, `VideoFrame` → `drawImage` | Potrzebny demuxer MP4/WebM (biblioteka zewnętrzna), seek wstecz = dekodowanie od poprzedniego keyframe, Safari pełne dopiero od 26.0 [S11], większa złożoność | **Faza 2 / eksperyment** — nie w MVP |
| **WebGL / Three.js** | Shadery (przejścia, mgła, paralaksa głębi), tekstury | Limit pamięci GPU podobny, upload tekstur kosztuje; dla płaskich klatek nic nie daje [ZAŁOŻENIE] | Tylko jeśli dojdą efekty 3D; nie w MVP |
| **Sprite sheets / atlasy** | Mniej requestów | Duże atlasy = duże bitmapy po dekodowaniu (limit wielkości canvasa na iOS: 4096×4096 to 64 MB [S21]); nie da się zdekodować tylko jednej klatki | **Nie** dla pełnoekranowych klatek; OK dla małych ikon/animacji UI |

### Formaty
- **WebP** — **[REKOMENDACJA]** format bazowy klatek (szybkie dekodowanie, dobra kompresja, pełne wsparcie) [ZAŁOŻENIE co do szybkości dekodowania względem AVIF].
- **AVIF** — mniejsze pliki, ale wolniejsze dekodowanie, co przy kilkudziesięciu dekodowaniach na sekundę podczas szybkiego scrolla może być wąskim gardłem [ZAŁOŻENIE]. Używać dla **posterów/statycznych kadrów** (LCP, fallback). W prototypie zmierzyć czas `createImageBitmap` WebP vs AVIF na iPhonie i średnim Androidzie.

### ImageBitmap / OffscreenCanvas
- **[FAKT]** `createImageBitmap` jest asynchroniczne i dostępne w Workerach; `close()` zwalnia zasoby graficzne natychmiast [S13][S14].
- **[ZAŁOŻENIE]** Rysowanie `<img>`, który nie jest zdekodowany, wymusza synchroniczne dekodowanie w `drawImage` (jank). Dlatego: `fetch → blob → createImageBitmap` (async) i dopiero gotową bitmapę rysujemy.
- **OffscreenCanvas** (Safari 17+ [S12]): przeniesienie renderu do Workera (`transferControlToOffscreen`) daje odporność na zablokowany main thread, ale komplikuje synchronizację z HTML i ScrollTriggerem. **[REKOMENDACJA]** MVP: render na main thread (to jeden `drawImage` na klatkę), **dekodowanie** (`fetch` + `createImageBitmap`) w Web Workerze z transferem `ImageBitmap` (transferable). OffscreenCanvas jako opcja, jeśli pomiary pokażą long tasks.

---

## 4. Budżet pamięci (dekodowane bitmapy)

Wzór: szerokość × wysokość × 4 B (RGBA). Pliki na dysku są ~50–150× mniejsze, ale w pamięci każda zdekodowana klatka zajmuje pełny rozmiar.

| Rozdzielczość | 1 klatka | 100 klatek | 300 klatek | 600 klatek |
|---|---|---|---|---|
| 1920×1080 (poziom) | 8 294 400 B ≈ 7,9 MiB | ≈ 791 MiB | ≈ 2,32 GiB | ≈ 4,63 GiB |
| 1080×1920 (pion) | identycznie: ≈ 7,9 MiB | ≈ 791 MiB | ≈ 2,32 GiB | ≈ 4,63 GiB |
| 1600×900 | ≈ 5,5 MiB | ≈ 549 MiB | ≈ 1,61 GiB | ≈ 3,22 GiB |
| 1280×720 / 720×1280 | ≈ 3,5 MiB | ≈ 352 MiB | ≈ 1,03 GiB | ≈ 2,06 GiB |

(obliczenia własne, arytmetyka — [FAKT] matematyczny)

Kontekst iOS: **[FAKT]** łączna pamięć canvasów w Safari (iOS 15) ograniczona do **384 MB**, niżej w starszych wersjach i prawdopodobnie zależnie od urządzenia; zalecane zwalnianie canvasów (ustawienie 1×1) [S21]. Bitmapy to nie to samo co canvasy, ale ogólna presja pamięci na iPhonie kończy się przeładowaniem karty [ZAŁOŻENIE].

**Wniosek:** trzymanie wszystkich klatek zdekodowanych jest niemożliwe na mobile i ryzykowne na desktopie. **[REKOMENDACJA] dwa poziomy cache:**
1. **Cache zakodowany** (Blob/ArrayBuffer, WebP): cała bieżąca scena + sąsiednie — tani (np. 60 klatek × 70 KB ≈ 4 MB) [SZACUNEK].
2. **Okno zdekodowane** (`ImageBitmap`): pierścień wokół bieżącej klatki, w kierunku ruchu więcej:
   - desktop 1600×900: maks. **24 bitmapy ≈ 132 MiB** [SZACUNEK],
   - mobile 720×1280: maks. **16 bitmap ≈ 56 MiB** [SZACUNEK],
   - słabe urządzenia: 8 bitmap.
   Wyrzucane bitmapy → `bitmap.close()` [S14]. Sceny oddalone o ≥2 akty → zwolnienie także cache zakodowanego (pliki i tak są w cache HTTP).

---

## 5. Architektura wielosceneowej narracji

| Wariant | Ocena |
|---|---|
| Jedna długa sekwencja (cały film) | Prosta synchronizacja, ale nie da się ładować per akt, trudna wymiana pojedynczej sceny, ogromny manifest; przejścia między aktami „wypalone” w materiale. **Nie.** |
| Kilka sekwencji, każda z **własnym canvasem** | Naturalny lazy-load, ale N canvasów = N buforów (iOS limit [S21]), problemy z przejściami i z-index, wiele pinów. **Nie.** |
| **Jeden canvas, wiele sekwencji (scen)** | Jeden bufor canvasa, ładowanie per scena, przejścia (crossfade 2 klatek przez `globalAlpha`) w kodzie, jedna mapa postępu. **Tak — rdzeń.** |
| **Hybryda: jeden canvas + HTML-owe warstwy treści + statyczne/wideo fallbacki** | Jak wyżej + treść w normalnym DOM (SEO, a11y), tiering urządzeń. **[REKOMENDACJA]** |

### 5.1 Układ DOM (hybryda)
```
<main>
  <section id="story" aria-label="Historia realizacji">   ← wysoki wrapper (suma długości aktów)
    <div class="stage sticky top-0 h-svh">                  ← position: sticky (lub pin GSAP)
      <img class="poster" fetchpriority="high">             ← kadr 1 = LCP, potem zakryty canvasem
      <canvas aria-hidden="true">                            ← dekoracja, czytniki ekranu pomijają
    </div>
    <article data-act="1"> h2 + tekst (normalny HTML) </article>
    ... akty 2–6 ...
  </section>
  <section id="kontakt"> formularz (akt 7, bez sekwencji lub z jedną klatką tła) </section>
</main>
```
Każdy `<article>` to zwykła sekcja w przepływie dokumentu, przewijana nad przyklejoną sceną. Treść jest w HTML od buildu.

### 5.2 Moduły silnika
1. **Manifest** (JSON z buildu): na scenę: `id`, `frameCount`, warianty (`desktop`, `mobile`) z szablonem URL, wymiarami, `poster`, `keyframeStride`, kolor tła (na czas ładowania).
2. **CapabilityProbe** — tier (A/B/C) na podstawie: `prefers-reduced-motion`, `navigator.connection?.saveData`, `navigator.deviceMemory` (gdy dostępne [S16]), `hardwareConcurrency`, orientacji/proporcji ekranu, później pomiaru FPS.
3. **ScrollMapper** — ScrollTrigger na każdy akt (`trigger: article`, `start/end`, `scrub`), zamienia postęp na `{sceneId, framePosition (float)}`; kierunek (`self.direction`) i prędkość (`getVelocity()`) [S18] przekazywane do loadera.
4. **FrameLoader / Scheduler** — kolejka priorytetowa (Worker: `fetch` → `createImageBitmap`), limit równoległości (np. 4–6 requestów), anulowanie przez `AbortController` przy szybkim przeskoku.
5. **FrameCache** — dwa poziomy (zakodowany / zdekodowany), polityka wyrzucania względem odległości od kursora i kierunku, `close()` przy wyrzuceniu.
6. **Renderer** — jeden `<canvas>`; rysuje tylko gdy zmieniła się docelowa klatka („dirty flag”) w `gsap.ticker` (rAF); cover-fit; crossfade między scenami.
7. **FallbackController** — tier C: zamiast canvasa statyczne kadry per akt (`<img>` lub `<picture>`, lazy poza pierwszym) i lekkie przejścia CSS opacity; opcjonalnie krótkie wideo autoplay (muted, loop, bez scrubu) dla tieru B-minus.
8. **PerfMonitor** — próbkowanie czasów klatek przez pierwsze ~2 s interakcji, licznik pominiętych klatek, czasy dekodowania; degradacja tieru w locie.

### 5.3 Przepływ danych
```
scroll → ScrollTrigger(onUpdate: progress, direction, velocity)
       → ScrollMapper → target {scene, frame}
       → FrameScheduler.reprioritize(target, direction, velocity)
       → Renderer (na ticku): frame = nearestLoaded(target) → drawImage(cover) jeśli zmiana
Worker: fetch(url) → blob → createImageBitmap(blob[, resize]) → postMessage(bitmap, [bitmap])
```

### 5.4 Synchronizacja, szybki scroll, cofanie
- **Mapowanie:** `frame = round(progress × (frameCount − 1))` dla każdej sceny osobno; `scrub: ~0.5` interpoluje postęp, więc klatki zmieniają się płynnie nawet przy skokowych zdarzeniach kółka [FAKT co do działania scrub [S18]; wartość — SZACUNEK].
- **Brak interpolacji obrazu między klatkami** (blendowanie dwóch klatek daje „duchy”) — [REKOMENDACJA]; wyjątek: crossfade na granicy scen.
- **Szybki scroll:** renderer nigdy nie czeka. Rysuje `nearestLoaded(target)`: szuka najbliższej zdekodowanej klatki, preferując stronę, z której użytkownik nadjeżdża; jeśli brak — najbliższej z gęstej siatki keyframe’ów (co 8.); w ostateczności poster sceny. Pominięte klatki nie są dekodowane (kolejka jest czyszczona przy dużej prędkości, priorytet ma cel).
- **Cofanie:** identyczny algorytm (indeks maleje); okno zdekodowane jest asymetryczne zgodnie z `direction` — po zmianie kierunku przestawia się automatycznie. Żadnych restartów: stan to wyłącznie funkcja pozycji scrolla.
- **Zero blokowania scrolla:** brak `preventDefault`, brak scroll-snap, brak normalizeScroll w MVP; jedyne praca na main thread to `drawImage` + lekka logika.

### 5.5 Strategia ładowania (progresywna)
1. **HTML + poster aktu 1** (`<img fetchpriority="high">`, AVIF/WebP) — LCP [S22].
2. Po `load`/idle: scena 1 **co 8. klatka** → co 4. → co 2. → wszystkie („progressive stride”) — po pierwszej fazie cały akt już „działa”, tylko mniej płynnie.
3. Ciągle: klatki wokół bieżącej pozycji (±N w kierunku ruchu) mają najwyższy priorytet.
4. **Lazy następnej sceny:** gdy postęp bieżącej > ~50% (lub gdy sekcja następnego aktu jest w odległości 1 viewportu — IntersectionObserver), startuje faza „co 8.” następnej sceny.
5. Przy `saveData` lub wolnym łączu: zostajemy przy co 2./co 4. klatce (stride jako tryb jakości).
6. Wyrzucanie: zdekodowane spoza okna → `close()`; zakodowane scen odległych o ≥2 → zwolnienie referencji.

### 5.6 Rozdzielczość, DPR, cover, proporcje
- Rozmiar bufora canvasa = rozmiar CSS × `min(devicePixelRatio, capDPR)`, **ograniczony rozdzielczością źródła** (powyżej nic nie zyskujemy). `capDPR`: 1,5 desktop, 2 mobile [SZACUNEK].
- **Cover na canvasie:** `scale = max(cw/iw, ch/ih)`; `dw = iw·scale`, `dh = ih·scale`; `dx = (cw−dw)·fx`, `dy = (ch−dh)·fy`, gdzie `fx, fy` = punkt ogniskowy z manifestu (np. 0,5/0,6 — piła w kadrze nie może wypaść poza ekran).
- **Osobne sekwencje pionowe dla mobile** (renderowane z tej samej sceny w kadrze 9:16 lub kadrowane z szerszego materiału): wybór wariantu wg proporcji ekranu (`aspect < 0.8` → pion), nie wg user-agenta. Przy zmianie orientacji: przeładowanie wariantu bez utraty pozycji (frame index jest wspólny, jeśli obie wersje mają tę samą liczbę klatek — **wymóg dla produkcji materiału**).
- Resize: `ResizeObserver` na `.stage` → przeliczenie bufora + jeden redraw (debounce ~100 ms); na iOS z `ignoreMobileResize` [S19] i wysokość sceny w `svh` [S15] — pasek adresu nie powoduje przeskalowania bufora.

### 5.7 Budżety [SZACUNEK — do potwierdzenia w prototypie]
| Parametr | Desktop | Mobile (pion) | Tier C |
|---|---|---|---|
| Klatki na akt (akty 1–6) | 60–90 (cel 72) | 40–60 (cel 48) | 1 kadr / akt |
| Rozdzielczość źródła | 1600×900 (opcj. 1920×1080 dla DPR≥2 i szybkich łączy) | 720×1280 | 1080 px szer. (AVIF) |
| Rozmiar 1 klatki WebP (q≈70) | 60–100 KB | 35–60 KB | 80–150 KB / kadr |
| Łącznie sekwencje | 6×72×80 KB ≈ **35 MB** (ładowane leniwie przez całą wizytę) | 6×48×45 KB ≈ **13 MB** | ≈ 1 MB |
| Waga „pierwszego wrażenia” (do interakcji aktem 1) | ≤ 1,5 MB (poster + 9 keyframe’ów) | ≤ 0,8 MB | ≤ 0,3 MB |
| Okno zdekodowane | 24 bitmapy ≈ 132 MiB | 16 ≈ 56 MiB | — |
| JS (gzip) | cel ≤ 120 KB całość: React+Next ~ (zmierzyć), GSAP+ScrollTrigger, silnik ~10 KB | jw. | jw. |
| Długość scrolla na akt | ~150–250 vh | ~150–200 vh | naturalna |

Czas na klatkę: przy 60 fps budżet 16,7 ms; `drawImage` gotowej bitmapy powinien zajmować ułamek tego [ZAŁOŻENIE — zmierzyć].

### 5.8 Słabe urządzenia i fallback
- Tier C natychmiast, gdy: `prefers-reduced-motion: reduce`, `saveData === true`, `deviceMemory ≤ 2` (tam gdzie dostępne).
- Tier B (mobile pion, stride 2, okno 8–12), gdy `deviceMemory ≤ 4` lub `hardwareConcurrency ≤ 4` lub wolne łącze.
- **Detekcja w locie:** jeśli przez pierwsze ~2 s scrolla p75 czasu klatki > 33 ms lub średni czas dekodowania > 40 ms → obniżenie tieru (A→B→C) bez przeładowania strony [SZACUNEK progów].
- Tier C nie jest „gorszą stroną”: te same teksty, statyczne kadry wysokiej jakości, delikatne przejścia CSS (opacity) — zgodne z reduced-motion.

### 5.9 Dostępność, SEO, Core Web Vitals
- Canvas `aria-hidden="true"`; cała narracja w nagłówkach i akapitach HTML; kolejność czytania = kolejność aktów; linki/CTA osiągalne klawiaturą; brak przechwytywania scrolla.
- `prefers-reduced-motion` → tier C (statyczne kadry). Lenis, gdyby użyty, sam respektuje reduced motion [S10].
- Kluczowe kadry jako `<img alt="…">` (opis sceny) — także dla SEO obrazów.
- **LCP:** lista elementów LCP obejmuje `<img>`, `<image>` w SVG, `<video>`, tła `url()` i bloki tekstu; **canvas nie jest wymieniony** [S23]. Dlatego poster aktu 1 jako `<img fetchpriority="high">`, nie lazy [S22]; „Never lazy-load your LCP image” [S22]. Cel LCP ≤ 2,5 s dla p75 [S22].
- **CLS:** scena o stałej wysokości (`svh`), poster i canvas absolutnie w niej; fonty z fallbackami; żadnych elementów wstrzykiwanych nad treścią.
- **INP:** dekodowanie poza main threadem, brak długich zadań przy scrollu, ScrollTrigger refresh tylko przy realnym resize.

---

## 6. iOS Safari — lista kontrolna
- Pamięć canvasów: limit 384 MB (iOS 15), niżej starsze [S21] → **jeden canvas**, rozmiar bufora ograniczony DPR, bitmapy zamykane `close()`.
- Pasek adresu: scena `h-svh` (stała) [S15]; `ScrollTrigger.config({ ignoreMobileResize: true })` [S19]; nie używać `dvh` dla sceny (aktualizuje się z throttlingiem w trakcie animacji paska [S15]).
- `normalizeScroll` — tylko awaryjnie (eksperymentalny) [S19].
- Tryb niskiego zasilania: rAF/scroll mogą działać w 30 fps (tak dokumentuje Lenis dla Safari [S10]) — silnik musi wyglądać dobrze także przy 30 fps (dlatego bez interpolacji obrazu i z `scrub`).
- `createImageBitmap`/OffscreenCanvas pełne od Safari 17 [S12][S13]; dla iOS 15–16 ścieżka awaryjna: `img.decode()` + `drawImage(img)` [ZAŁOŻENIE] lub od razu tier C.
- WebCodecs pełne dopiero od Safari 26 [S11] — kolejny powód, by nie opierać MVP na WebCodecs.

---

## 7. Szkic API komponentu (pseudo-TypeScript)

```ts
type Variant = { urlPattern: string; width: number; height: number; frameCount: number; poster: string };
type SceneManifest = {
  id: 'forest' | 'felling' | 'excavators' | 'construction' | 'planting' | 'park';
  desktop: Variant; mobile: Variant;          // ten sam frameCount w obu wariantach
  focal?: { x: number; y: number };           // punkt ogniskowy dla cover
  transitionIn?: { type: 'crossfade'; frames: number };
};
type Tier = 'A' | 'B' | 'C';

interface SequenceEngineOptions {
  scenes: SceneManifest[];
  canvas: HTMLCanvasElement;
  tier?: Tier;                                 // wymuszenie (debug)
  dprCap?: { desktop: number; mobile: number };
  decodedWindow?: { A: number; B: number };    // liczba bitmap
  onTierChange?(t: Tier): void;
  onMetrics?(m: { fps: number; decodeMs: number; missedFrames: number }): void;
}

interface SequenceEngine {
  setTarget(sceneId: string, position: number /*0..1*/, dir: 1 | -1, velocity: number): void;
  resize(): void;
  destroy(): void;                             // close() wszystkich bitmap, terminate Workera
}

// React:
<ScrollStory manifest={manifest}>             // 'use client'; useGSAP + gsap.matchMedia
  <Act id="forest"><h2>…</h2><p>…</p></Act>
  …
</ScrollStory>
```

---

## 8. Plan prototypu (etap 4: jedna sekwencja)

**Materiał testowy:** 1 scena (np. „wycinka”), 72 klatki 1600×900 + 48 klatek 720×1280 (WebP q70), plus warianty AVIF do porównania dekodowania.

1. **Szkielet:** Next.js static export, jedna strona, sekcja `story` (200 vh) ze sticky `.stage`, poster `<img fetchpriority="high">`, canvas, dwa bloki tekstu HTML.
2. **Silnik v0:** manifest, Worker (fetch+createImageBitmap), stride 8→4→2→1, okno zdekodowane z `close()`, `nearestLoaded`, cover z focal point, dirty-flag render w `gsap.ticker`.
3. **Testy funkcjonalne (checklista):**
   - przód/tył powoli, szybko, flick na telefonie, przeciągnięcie scrollbara z końca na początek, klawisz End/Home, odświeżenie w połowie (przywrócenie pozycji → poprawna klatka bez restartu);
   - resize okna, obrót telefonu (zmiana wariantu bez utraty pozycji), pojawianie/chowanie paska adresu iOS;
   - reduced-motion i saveData → tier C;
   - throttling sieci (Fast 3G / „Slow 4G”) — czy zawsze widać sensowną klatkę.
4. **Urządzenia:** iPhone (Safari, także tryb niskiego zasilania), średni Android (Chrome), słaby Android (≤ 4 GB RAM), desktop Chrome/Firefox/Safari.
5. **Pomiary:** Performance panel (long tasks, czas `drawImage`), czas dekodowania WebP vs AVIF, zużycie pamięci (Chrome Task Manager / Safari Web Inspector → Timelines/Memory), LCP/CLS/INP (Lighthouse + web-vitals w RUM), procent „missed frames” przy szybkim scrollu, łączna waga przesłana.
6. **Kryteria akceptacji [SZACUNEK]:** ≥ 55 fps p75 na desktopie, ≥ 30 fps na średnim telefonie bez długich zadań > 50 ms podczas scrolla, LCP ≤ 2,5 s (4G), CLS < 0,1, pamięć zdekodowana ≤ budżetu z §4, brak crasha karty na iPhonie po 10× przewinięciu tam i z powrotem.
7. **Decyzje po prototypie:** wartość `scrub`, liczba klatek/akt, WebP vs AVIF, DPR cap, czy potrzebny OffscreenCanvas, czy Lenis na desktopie ma sens.

---

## 9. Ryzyka

| # | Ryzyko | Wpływ | Mitygacja |
|---|---|---|---|
| 1 | **Pamięć na iOS Safari** (limit canvasów 384 MB, presja pamięci → przeładowanie karty) [S21] | Krytyczny | Jeden canvas, małe okno zdekodowane + `close()`, warianty mobile 720p, testy na fizycznym iPhonie |
| 2 | **Łączna waga i jakość materiału AI** (spójność klatek między aktami, artefakty; 13–35 MB [SZACUNEK]) | Wysoki | Budżety per akt, progresywny stride, lazy scen, ten sam frameCount desktop/mobile, pipeline build (ffmpeg/sharp) z kontrolą rozmiaru |
| 3 | **Płynność przy szybkim scrollu / słabe telefony** (dekodowanie nie nadąża, 30 fps w trybie oszczędzania) [S10] | Wysoki | `nearestLoaded`, keyframe’y co 8., anulowanie zbędnych requestów, tiering w locie, fallback statyczny |
| 4 | Pasek adresu iOS / resize i skoki ScrollTriggera | Średni | `svh`, `ignoreMobileResize` [S19], normalizeScroll tylko awaryjnie |
| 5 | LCP — canvas nie jest kandydatem LCP [S23] | Średni | Poster jako `<img fetchpriority="high">` [S22] |
| 6 | Zmiany wersji (Next.js częste wydania bezpieczeństwa [S1]) | Niski–średni | Statyczny eksport (mała powierzchnia ataku), aktualizacje patchy |
| 7 | WebCodecs kuszące, ale złożone i pełne w Safari dopiero od 26 [S11] | Niski (jeśli odłożone) | Faza 2, za flagą |

---

## 10. Podsumowanie rekomendacji

**Stack:** Next.js 16.x (static export) · React 19.3 · TypeScript · Tailwind CSS 4.3 · GSAP 3.15 + ScrollTrigger + @gsap/react (`useGSAP`, `gsap.matchMedia`) · bez Lenisa w MVP · bez Three.js/WebGL w MVP · pipeline obrazów w buildzie (ffmpeg + sharp → WebP klatki, AVIF postery).

**Silnik:** jeden sticky canvas + wiele sekwencji (po jednej na akt, warianty desktop/mobile) + treść w HTML; ScrollTrigger per akt (`scrub` ~0,5) → mapper → scheduler (Worker: fetch + createImageBitmap) → cache dwupoziomowy (zakodowany / okno zdekodowane z `close()`) → renderer z `nearestLoaded` i cover; tiery A/B/C z fallbackiem statycznym.

---

## Źródła

- [S1] Next.js Blog — lista wydań (16.4, wydania bezpieczeństwa 2026): https://nextjs.org/blog
- [S2] React 19.3: https://react.dev/blog/2026/09/09/react-19-3
- [S3] Astro 6: https://astro.build/blog/astro-6
- [S4] Vite 8 (tylko wynik wyszukiwania): https://vite.dev/blog/announcing-vite8 ; https://theregister.com/2026/03/16/vite_8_rolldown
- [S5] TypeScript 6.0 / 7.0 (tylko wynik wyszukiwania): https://devblogs.microsoft.com/typescript/announcing-typescript-6-0/ ; https://devblogs.microsoft.com/typescript/announcing-typescript-7-0/
- [S6] Tailwind CSS v4.3: https://tailwindcss.com/blog/tailwindcss-v4-3
- [S7] GSAP 3.15: https://gsap.com/blog/3-15/
- [S8] Webflow — GSAP 100% free: https://webflow.com/blog/gsap-becomes-free (warunki: https://www.gsap.com/pricing/ — niepobrane)
- [S9] useGSAP: https://gsap.com/docs/v3/React/tools/useGSAP
- [S10] Lenis README: https://raw.githubusercontent.com/darkroomengineering/lenis/main/README.md
- [S11] caniuse — WebCodecs: https://caniuse.com/webcodecs
- [S12] caniuse — OffscreenCanvas: https://caniuse.com/offscreencanvas
- [S13] caniuse — createImageBitmap: https://caniuse.com/createimagebitmap
- [S14] MDN — ImageBitmap.close(): https://developer.mozilla.org/docs/Web/API/ImageBitmap/close
- [S15] web.dev — jednostki viewportu (svh/lvh/dvh): https://web.dev/blog/viewport-units
- [S16] MDN — Navigator.deviceMemory: https://developer.mozilla.org/en-US/docs/Web/API/Navigator/deviceMemory
- [S17] Next.js — Static Exports: https://nextjs.org/docs/app/guides/static-exports
- [S18] GSAP — ScrollTrigger docs: https://gsap.com/docs/v3/Plugins/ScrollTrigger/
- [S19] GSAP — ScrollTrigger.normalizeScroll(): https://gsap.com/docs/v3/Plugins/ScrollTrigger/static.normalizeScroll()
- [S20] Scroll-scrubbed video stutters (keyframe interval, all-intra): https://www.hontran.dev/blog/scroll-scrubbed-video-stutters-fix
- [S21] PQINA — Total canvas memory use exceeds the maximum limit: https://www.pqina.nl/blog/total-canvas-memory-use-exceeds-the-maximum-limit/
- [S22] web.dev — Optimize LCP: https://web.dev/articles/optimize-lcp
- [S23] web.dev — LCP (elementy uwzględniane): https://web.dev/articles/lcp
- Dodatkowe (kontekst, niepobrane): technika sekwencji Apple AirPods — https://css-tricks.com/?p=308477 ; forum GSAP (image sequence) — https://gsap.com/community/forums/topic/25188-airpods-image-sequence-animation-using-scrolltrigger/ ; WebKit bug (canvas GC na iOS) — https://bugs.webkit.org/show_bug.cgi?id=195325
