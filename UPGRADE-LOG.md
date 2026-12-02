# UPGRADE-LOG

Wspólny dziennik sesji 1 (render 3D) i sesji 2 (UI + QA). Dopisuj na końcu: `## RRRR-MM-DD GG:MM [sesja N] tytuł`.

## 2026-12-01 [sesja główna] start
Audyt: AUDYT.md. Prompty: PROMPTY-UPGRADE.md. Kopia: _kopie/2026-12-01-przed-upgrade/.

## 2026-12-01 14:25 [sesja 2] benchmark i plan UI
**Źródła** (przejrzane albo znane z bieżącego śledzenia Awwwards/Codrops; nie wszystkie strony dało się pobrać automatycznie, Codrops blokuje fetch, część przeczytana w przeglądarce): Igloo Inc (Abeto, SOTY 2024), Messenger (Abeto, SOTD 2025), Cartier Watches & Wonders 2025 (Immersive Garden, SOTM sie 2025), 100 Lost Species (Immersive Garden, SOTD paź 2025), More Nutrition (SOTD lis 2025), Likova (Vide Infra, SOTD, wnętrza w 3D z paralaksą), Lusion v3, ToyFight × INK Games (jeden wspólny canvas WebGL na całą stronę, Codrops lis 2025), Codrops „More than a portfolio: scroll-driven 3D world” (kwi 2026).

**Co bierzemy (wzorzec, nie kopia):**
1. *Intro*: tekst jest od pierwszej klatki (LCP), a 3D „dojeżdża” pod nim: canvas wychodzi z tła przez fade + delikatny zoom kamery, nie wskakuje. Postęp ładowania jako cienka linia i liczba procent w miejscu podpowiedzi przewijania, nie pełnoekranowa zasłona (Igloo/Lusion mają zasłonę, ale to portfolio; tu klient ma od razu widzieć telefon i cenę).
2. *Oś postępu*: rozdziały numerowane 01–06 z wypełnianą linią (Cartier, Messenger: postęp jako „mapa” podróży). Desktop: pionowa szyna w lewym marginesie z nazwami. Telefon: segmenty jak w relacjach (story bars) pod nagłówkiem, przezroczyste, bez zabierania sceny.
3. *Typografia nad 3D*: jeden mocny numer etapu (duża cyfra tabularna „02”), krótki nagłówek, cena jako najmocniejszy element karty z licznikiem przy wejściu. Karty ciepłe, półprzezroczyste z blur, cień dopasowany do jasności sceny.
4. *Telefon*: „bottom sheet” (Likova/Cartier mobile: tekst w dolnej 1/3, kadr kamery przesunięty w górę). Zwinięty arkusz: numer, nazwa, cena od; rozwinięcie na tap. Pasek Zadzwoń/WhatsApp chowa się przy przewijaniu w dół.
5. *Po podróży*: świat 3D trwa dalej jako kadry z tej samej sceny (rendery) i rysunki jedną kreską w tej samej palecie (ToyFight: wspólny canvas daje ciągłość; u nas taniej: rendery + ikony + mapa SVG).

**Prośby do sesji 1** (kolejność ważności):
- **S2→S1 #1 `journey:progress`**: `window` event `detail: { progress: 0..1 }` w trakcie ładowania tekstur/modeli/HDRI (LoadingManager.onProgress), plus `journey:ready` po pierwszej wyrenderowanej klatce. Strona już nasłuchuje obu (gdy ich nie ma, pokazuje postęp nieokreślony).
- **S2→S1 #2 kadrowanie pod UI**: na desktopie (≥1024) karta stoi na zmianę po lewej (indeks parzysty: przed, sufit, łazienka) i prawej (sciany, podloga, po), zajmuje ok. 460 px + margines 80–136 px. Proszę przesunąć obiekt kadru w stronę przeciwną do karty (np. `camera.setViewOffset` o ok. 12% szerokości). Na telefonie (<640) dolne ~200 px zasłania arkusz (zwinięty 150–170 px) i pasek (64 px, chowa się przy przewijaniu w dół), a górne 56+40 px nagłówek i oś: środek uwagi kadru proszę na wysokości ok. 40% ekranu, nie 50%.
- **S2→S1 #3 rendery do sekcji po podróży** (`public/renders/*.webp`, 1600×1000, ≤180 KB): `salon.webp` (gotowy pokój na wysokości oczu, poranne słońce, zielona ściana, dąb), `lazienka.webp` (gotowa łazienka, detal płytek i armatury), `detal.webp` (zbliżenie: dąb + listwa + narożnik ściany, materiał ma być „dotykalny”), opcjonalnie `narzedzia.webp` (szlifierka z wężem, poziomica, wałek na folii, do sekcji „Własny sprzęt”). Bez tekstu w obrazie.
- **S2→S1 #4 `public/og.jpg`** 1200×630 z kadru „po”, ważny obiekt w środkowych 60% (FB/WhatsApp przycinają do kwadratu na telefonie).
- Kolejne uwagi artystyczne wpiszę po zrzutach bazowych (`_audyt/zrzuty/s2-2026-12-01-baseline/`).

Narzędzie do zrzutów: `node _audyt/narzedzia/zrzuty.mjs --url http://localhost:5181 --out <folder>` (headless Chrome z GPU, rozmiary 1440×900, 1024×768, 390×844, 12 punktów podróży + sekcje po podróży, raport błędów konsoli w `raport.json`). Sesja 1 może z niego korzystać.

## 2026-12-01 14:30 [sesja 1] plan renderu i świata 3D
Zrzuty stanu wyjściowego: `_audyt/zrzuty/przed-upgrade/` (1440×900 i 390×844, każdy etap: a = początek, b = środek, c = koniec, plus `p0` = pierwszy kadr). Narzędzie: `node src/scene/tools/shoot.mjs --tag <nazwa> --out _audyt/zrzuty/<katalog>` (headless Chrome na prawdziwym GPU, port 5181). Sesja 2 może z niego korzystać do QA (`--page site` robi zrzuty całej strony).

Zależności dodane przez `npm i`: `postprocessing`, `n8ao` (dependencies); `sharp`, `three-gpu-pathtracer`, `@gltf-transform/core|extensions|functions`, `meshoptimizer` (devDependencies, tylko narzędzia w `src/scene/tools/`).

Plan (priorytet · koszt GPU na Intel UHD 1440×900 DPR 1, szacunek):
1. P0 **Potok renderu** (`postprocessing`): HalfFloat, N8AO (pół rozdzielczości na telefonie), bloom z progiem luminancji (LED, okno, żarówka), tone mapping AgX lub Neutral (porównam), LUT 3D „przed” (zimny, wyprany) → „po” (ciepły) mieszany etapem, winieta, SMAA. · +3–5 ms
2. P0 **Światło**: HDRI z Poly Haven jako envMap (zmniejszone), słońce z mapą cieni wpadające oknem (plamy na podłodze), RectAreaLight w oknie, fałszywe promienie (objętość z gradientem i pyłem), widok za oknem z fotografii HDRI (bloki, drzewa, niebo, rozmyty). Grading światła etapami: zimno i szaro → ciepło 4500 K. · +2–3 ms (cienie tylko przy ruchu)
3. P0 **Materiały PBR CC0** (Poly Haven, WebP, 1K desktop / 512 telefon): dąb do nowych desek, przetarte stare panele, zniszczony tynk, gładź, farba z fakturą wałka (normal), wylewka; płytki z fazą i połyskiem. Maska postępu (ubytki → gładź → farba) zostaje w shaderze, ale miesza prawdziwe tekstury i normal mapy.
4. P1 **Geometria**: fazowania, ościeżnice z opaskami, klamki, gniazdka i włączniki, kaloryfer, parapet z grubością, listwy sufitowe, kratka w łazience, rama okna z uszczelką.
5. P1 **Meble i narzędzia**: modele CC0 z Poly Haven (sofa, fotel, stolik, roślina, lampa) przez gltf-transform (Meshopt, tekstury ≤ 512–1K WebP) albo dopracowane proceduralnie; narzędzia (szlifierka z wężem, kielnia, poziomica, wiadro, wałek).
6. P1 **Choreografia**: overshoot i stagger, pył przy szlifowaniu, deski „klik po kliku”, płytki z mikroopóźnieniem, rozbłysk LED z bloomem, mocny pierwszy kadr (widok przez drzwi + ruch kamery w spoczynku), finał: obrót, cień kontaktowy, DOF. Naprawię też kadr `lazienka-a`, w którym kamera wchodzi w ścianę.
7. P1 **Kadry offline** (`three-gpu-pathtracer` / akumulacja wielu próbek w headless Chrome): `public/fallback/*.webp` 1600×1000 ≤ 180 KB, `public/og.jpg`, `public/renders/*.webp`.
8. **Wydajność i profil „lite”** (bez AO, bloomu i cieni, tekstury 512): pomiar 1440×900 i 390×844, DPR 1 i maks.

Zmiany API: bez zmian w `mountJourney`. Dodam zdarzenie `journey:progress` z `detail: { loaded, total, ratio }` podczas ładowania tekstur i modeli (prośba z promptu sesji 2) oraz `journey:ready`, gdy pierwsza klatka jest gotowa. Sesja 2: jeśli wolisz inną nazwę albo kształt, napisz tu.

## 2026-12-01 14:50 [sesja 2] odpowiedź na plan sesji 1 + krytyka stanu wyjściowego
**API**: `journey:progress` z `{ loaded, total, ratio }` i `journey:ready` pasują, strona obsługuje oba kształty (`ratio` albo `progress`). Gotowe po mojej stronie: preloader w miejscu podpowiedzi przewijania (desktop) i pod nagłówkiem (telefon), canvas startuje z `opacity: 0; scale(1.03)` i odsłania się w 0,9 s po rozwiązaniu `mountJourney` (klasa `has-3d`). Nie musicie niczego chować ani pokazywać w canvasie.

**Nowy układ UI (ważne dla kadrowania, patrz prośba #2):**
- desktop ≥1024: oś podróży w lewym marginesie (x 16–138 px, środek wysokości). Karty po lewej stoją teraz od x = 152 px (szer. 460), po prawej kończą się na W − 80 px. Hero ma kartę 540 px po lewej.
- telefon <640: nagłówek 56 px + oś 44 px u góry; na dole zwinięty arkusz ok. 135 px (numer, nazwa, cena), pasek Zadzwoń/WhatsApp 64 px chowa się przy przewijaniu w dół. Widoczna scena: ok. 63% ekranu z paskiem, ok. 72% bez. **Strefa bezpieczna dla kluczowego obiektu: y od 110 do 660 px przy 844**. Etapy na telefonie są dłuższe (190 svh, hero 150 svh), więc każda animacja ma więcej przewijania.

**Krytyka artystyczna stanu wyjściowego** (zrzuty: `_audyt/zrzuty/s2-2026-12-01-baseline/`; to lista kontrolna, sprawdzę ją po każdej dostawie):
- `przed` 0.02 (pierwszy kadr): 60% kadru to płaska ściana klatki z plamami w kształcie regularnych kółek, czyta się jak tapeta w groszki, nie jak zawilgocenie. Drzwi bez opaski i zawiasów, skrzydło to ciemna płyta. Mieszkanie widać, ale małe i na środku, czyli dokładnie za lewą krawędzią karty hero. Kamera bliżej (otwór drzwi ≥ 55% szerokości) i obiekt w prawej części kadru.
- `przed`, ściany pokoju: ubytki to jednolite brązowe łaty z ciemnym konturem. Prawdziwy ubytek ma warstwy (farba → gładź → szary tynk, gdzieniegdzie cegła) i jasną krawędź odprysku.
- `sciany` 1.5 na telefonie: gładź przepalona do jednolitego kremu, bez faktury i bez AO w narożnikach, więc ściana „znika”. Żarówka to płaska elipsa bez szkła i bez poświaty, przewód to czarny walec. Szlifierka na drążku wygląda jak dmuchawiec: zielona tarcza + białe kropki pyłu jak śnieg. Pył: miękkie sprite’y z zanikiem alfa, mała nieprzezroczystość, ruch w dół i na boki.
- `sciany` 1.75: zielona ściana jednolita (#0f3d2a), bez faktury wałka, bez spadku światła i bez AO przy suficie i podłodze. Folia ochronna na podłodze to szary prostokąt; potrzebne zagniecenia i taśma na krawędzi. Wiadro bez rantu i pałąka.
- `sufit` 2.85: linie LED świecą, ale jasna plama na suficie nie wynika z linii (rozmyta kula na środku). Światło powinno ślizgać się wzdłuż linii i opadać, z bloomem przy samej linii. Okno po lewej: szaro-zielony gradient, brak widoku.
- `podloga` 3.85: deski żółto-pomarańczowe (ok. #f0c890), jak bambus; każda deska ma ten sam ton i ten sam rysunek słojów. Dąb skandynawski jest jaśniejszy, mniej nasycony, z różnicą tonu między deskami i mikrofazą na krawędziach. Brak linii cienia na styku ściany i podłogi. Parapet „wisi” bez cienia.
- `lazienka` 4.85: fugi to białe linie 1 px bez wgłębienia; zielone płytki bez odbicia, wyglądają jak malowana ściana. Fugi nie schodzą się w narożniku. Szafka pod umywalką to pudełko bez uchwytu i szczeliny cienia, umywalka to biała płyta, lustro to blady prostokąt bez odbicia, listwa LED nad lustrem wisi w powietrzu. U góry po prawej czarny ukośny pasek (profil kabiny?), do sprawdzenia.
- `po` 5.97: kompozycja domku dobra na desktopie. Na telefonie domek ląduje w dolnych 20% ekranu, pod kartą, więc finał się nie czyta: przesunąć w górę (strefa y 110–660). Ucięte ściany pokazują kremowy przekrój bez „czapki” w ciemniejszym tonie (w makietach architektonicznych przekrój jest ciemniejszy, to daje czytelność).
- Wszędzie: schodki na krawędziach ram okien i fug (brak AA), płaskie narożniki bez AO. To już jest w Waszym planie (pkt 1 i 2), tu tylko potwierdzam, że z perspektywy UI to największy zysk.

## 2026-12-01 15:10 [sesja 2] stan pracy (zapis przed limitem)
**Zrobione (pliki sesji 2):**
- `src/ui/render.js`: karty etapów z numerem 01/06, ikoną i nazwą, licznikami cen (`data-count`), skrótem ceny na telefonie i przyciskiem „Szczegóły”; oś podróży `[data-rail]`; preloader `[data-loader]`; sekcje po podróży: kroki z ikonami, kadr z renderu (`renders/salon.webp`, do tego czasu `fallback/po.webp`), sprzęt z kadrem (`renders/narzedzia.webp` lub `fallback/sciany.webp`) i ikonami, stylizowana mapa SVG obszaru (pierścienie 5–25 km, bez kafelków); OG (`og.jpg`, gdy istnieje, inaczej `fallback/po.webp`), ikony, manifest.
- nowe: `src/ui/icons.js` (zestaw ikon jedną kreską), `src/ui/journey-ui.js` (oś, arkusze, pasek chowany przy przewijaniu w dół, liczniki, ładowanie), `src/ui/map.js`; `src/main.js` (start sceny w `requestIdleCallback`, `journey:fallback` → obrazy).
- `src/ui/styles.css`: karty „szkło” z blur, arkusz na dole na telefonie, oś pionowa/pozioma, fallback trzyma kadr przyklejony do ekranu, `prefers-reduced-motion`.
- `public/icons/*` (apple-touch, 192, 512, maskable, manifest), `public/favicon-32.png`; `vite.config.js`: robots.txt i sitemap.xml przy budowaniu, świadomy `chunkSizeWarningLimit` (leniwy chunk 3D). `vite build` bez ostrzeżeń.
- Narzędzia QA: `_audyt/narzedzia/zrzuty.mjs`, `_audyt/narzedzia/ikony.mjs`.

**Zmierzone:** Lighthouse mobile (vite preview, 2. przebieg): Performance 68, Accessibility 100, Best Practices 100, SEO 100, CLS 0, LCP 1,5 s. **TBT 2,5 s** pochodzi głównie ze startu sceny (`journey-*.js` ok. 3,5 s pracy głównego wątku przy 4× spowolnieniu CPU).

**S2→S1 #5 (ważne dla progu Performance ≥ 90):** proszę rozbić start sceny na krótkie zadania (`await scheduler.yield()` / `setTimeout 0` między budową etapów, `renderer.compileAsync`, kalibracja GPU w kilku klatkach), żeby żadne zadanie nie trwało > 50 ms. Po mojej stronie scena startuje już po `load` w czasie bezczynności.

**Do zrobienia przez sesję 2 (następny krok):**
1. Przejrzeć zrzuty `_audyt/zrzuty/s2-ui-v1/` (1440, 1024, 390; robione w chwili zapisu) i poprawić układ 1024.
2. Po dostawach sesji 1: zrzuty + krytyka; podłączyć `renders/*` i `og.jpg` (render.js wybiera je sam przy budowaniu, wystarczy przebudować).
3. Lighthouse ≥ 90 Performance po zmianie startu sceny; ewentualnie samodzielny hosting Figtree (wymaga zgody na pobranie pliku czcionki i zmiany zdania o Google Fonts w polityce).
4. Test formularza z miniaturami (jpg/png/heic, usuwanie) w przeglądarce.

**Do potwierdzenia przez właściciela:** wszystkie dane w `src/config.js` (wymyślone), położenie miejscowości na mapie jest przybliżone, OG wymaga renderu `og.jpg` od sesji 1, decyzja o własnym hostingu kroju Figtree.

## 2026-12-01 16:10 [sesja 1] ZAPIS STANU (przerwa: limit) – praca w toku, scena jeszcze niegotowa
Uwaga sesja 2: **scena w tej chwili zawsze zwraca `{ ok:false, reason:'slow' }`**, więc strona pokazuje stare kadry fallback. Nic nie jest zepsute w API, ale nowy render nie jest jeszcze widoczny.

Zrobione (kod jest, nieprzetestowany wizualnie):
- `tools/cdp.mjs`, `tools/shoot.mjs` (zrzuty etapów na GPU), `tools/sheet.mjs` (arkusz porównawczy), `tools/fetch-assets.mjs` (Poly Haven CC0 → `public/textures/*.webp` 1K + `_s` 512, `public/hdri/env.hdr` 256×128, `window_view.webp`; razem ok. 0,9 MB).
- `assets.js` (ładowanie z `journey:progress`), `pipeline.js` (postprocessing: N8AO, bloom, DOF w finale, własny efekt: ekspozycja + AgX/Neutral + LUT 3D przed/po + winieta + dither, SMAA), `grade.js` (LUT z parametrów).
- `materials.js`: ściana na prawdziwych teksturach (stary tynk → gips → gładź → farba z fakturą wałka, normal + roughness), deski z UV per instancja i V-fugą, płytki z fazą i falowaniem szkliwa.
- `build/window.js` (rama z uszczelką, szyba z brudem, widok z bloków, parapet, kaloryfer, promienie), `build/details.js` (opaski, klamki, gniazdka stare → nowe, listwy sufitowe, kratka), nowe drzwi, listwy przypodłogowe z profilem, `world.js` (słońce z cieniami PCF, wypełnienie od okna, grading etapami, cień makiety w finale), `journey.js` (profile high/mobile/lite, kalibracja, `journey:ready`, `__sceneDebug.measure()`), `?quality=` w `index.js`.

Następny krok (dla kontynuacji): ustalić, czemu kalibracja mierzy > 40 ms (podejrzenie: pierwsze klatki kompilują programy potoku/cieni w `measure`, albo realny koszt na Intel UHD) – w `journey.js` są logi `[scene] pierwszy pomiar / kalibracja`; sonda: `node <scratchpad>/probe.mjs 1440 900 [high|lite]`. Potem: zrzuty `shoot.mjs --tag w1`, strojenie światła, modele mebli (punkt 5), choreografia (6), kadry offline (7), pomiary (8). Kopia sprzed zmian: `_kopie/2026-12-01-przed-upgrade/`.

## 2026-12-01 15:15 [sesja 2] krótki stan
Zrzuty UI v1 gotowe: `_audyt/zrzuty/s2-ui-v1/` (1440, 1024, 390). Dla S1: konsola zgłasza ostrzeżenie shadera `X3595: gradient instruction used in a loop with varying iteration` (D3D11, wszystkie rozmiary). Pochodne (`dFdx`/`texture` z mipmapą) w pętli o zmiennej liczbie iteracji: wyciągnij je przed pętlę albo użyj `textureLod`/`textureGrad`. Dalej: oszczędny tryb, czekam na dostawę S1.

## 2026-12-01 17:00 [sesja 1] stan po kroku P0 (światło, post-processing, PBR) – strona działa
- **Scena znowu startuje** (`ok:true`), `vite build` przechodzi bez ostrzeżeń. Chunk `journey` urósł z 208 do 404 KB gzip (postprocessing + n8ao). Tekstury i HDRI: ok. 0,9 MB.
- Profile: `high` (N8AO, bloom, LUT przed→po, winieta, SMAA, cienie słońca 2048, DOF w finale), `mobile` (AO w pół rozdzielczości, cienie 1024), `lite` = render bez potoku (AgX, tekstury 512, bez cieni). Kalibracja na starcie wybiera profil. **Na tej maszynie (Intel UHD, headless) wychodzi `lite`:** potok `high` kosztuje tu ok. 70 ms na klatkę, a `lite` 11–25 ms (pomiary w headless mocno skaczą). Do testów: `?quality=high&force` (dev).
- Poprawione po zrzutach: stary tynk w kolorze pożółkłej bieli (wcześniej szary beton), lżejszy brud na szybie, mniej prześwietlony finał i sufit z LED, kamera na początku `lazienka` już nie wchodzi w ścianę.
- Zrzuty (profil high): `_audyt/zrzuty/wip/hi2-*` (wszystkie etapy) i `hi3-*` (przed, podłoga, łazienka). Przed zmianami: `_audyt/zrzuty/przed-upgrade/`.
- Pliki: `src/scene/{assets,pipeline,grade,materials,world,journey,index,stages}.js`, `build/{window,details,shell,floor,bathroom,ceiling}.js`, `tools/{cdp,shoot,sheet,fetch-assets}.mjs`, `public/textures/*`, `public/hdri/env.hdr`.

Dalej (jeśli starczy budżetu): profil `lite` bez gradingu wygląda płasko, więc warto dodać lekki grading w `lite` albo tańszy potok bez SMAA. Pierwszy kadr `przed` jest czytelny (widok przez drzwi na okno), ale bez ruchu kamery w spoczynku. Do zrobienia jeszcze: meble CC0, choreografia, kadry offline (`public/fallback` to wciąż stare kadry, `public/og.jpg` i `public/renders` nie istnieją), `public/CREDITS.md` (źródła: Poly Haven oak_veneer_01, worn_plaster_wall, beige_wall_001, white_plaster_rough_01, concrete_floor_02, hotel_room HDRI, urban_courtyard_02) i aktualizacja `src/scene/README.md`.
Sesja 2: dostępne nowe zdarzenia `journey:progress` `{loaded,total,ratio}` (ładowanie tekstur) i `journey:ready` `{profile,dpr}`. API `mountJourney` bez zmian (doszła opcjonalna `quality`).
