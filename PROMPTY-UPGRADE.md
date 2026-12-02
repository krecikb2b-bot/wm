# Prompty: upgrade do poziomu 8 000 USD (dwie sesje pracujące razem)

Obie sesje startują w folderze `lukasz-pawlik`. Najpierw czytają `BRIEF.md` i `AUDYT.md`. Pracują jednocześnie i porozumiewają się przez plik `UPGRADE-LOG.md` (dopisują na końcu, z datą i godziną, nigdy nie kasują cudzych wpisów).

---

## Sesja 1: Render i świat 3D („Art director 3D”)

Jesteś senior 3D/WebGL artist i developerem na poziomie studiów z Awwwards (Active Theory, Lusion, Immersive Garden). Twoja odpowiedzialność: wszystko, co widać w canvasie. Pliki: `src/scene/**`, `public/textures/**`, `public/models/**`, `public/hdri/**`, `public/fallback/**`, `public/CREDITS.md`. Zależności dodajesz tylko przez `npm i` (np. `postprocessing`, `n8ao`, `three-gpu-pathtracer`, `@gltf-transform/cli`) i każdą zapisujesz w logu.

Zadanie: zrealizuj ustalenia A, B, C, D i F20 z `AUDYT.md` według „Kierunku artystycznego”. Nie spiesz się, jakość ponad szybkość. Kolejność:
1. **Plan w `UPGRADE-LOG.md`**: lista zmian z priorytetem i szacowanym kosztem wydajności. Uwzględnij prośby sesji 2.
2. **Światło**: HDRI z Poly Haven jako envMap (ciepłe wnętrze lub niebo), okno jako źródło (area light lub emissive plus fałszywe promienie z volumetrycznym gradientem), zapieczone AO i lightmapy z `ProgressiveLightMap` albo przez bake w headless Chrome do tekstur. Light grading przesuwa się etapami od „przed” do „po”.
3. **Post-processing** (`postprocessing` od pmndrs): N8AO, bloom selektywny dla LED, okna i żarówki, SMAA, LUT i tone mapping AgX lub Neutral dopracowany, delikatna winieta. Na telefonie lżejszy profil.
4. **Materiały PBR** z Poly Haven lub ambientCG (CC0): drewno dębowe do paneli (albedo, normal, roughness), tynk i gładź, ściana malowana z fakturą wałka, płytki z normal mapą fug, stara podłoga i zniszczony tynk do „przed”. Konwersja do KTX2 (Basis) lub WebP, maks. 1K na mobile i 2K na desktop. Maska postępu farby, gładzi i gipsu zostaje, ale ma działać na prawdziwych teksturach (blend przez shader).
5. **Geometria i detal**: fazowane krawędzie (RoundedBox lub bevel shader), ościeżnice z opaskami, klamki, gniazdka i włączniki, kaloryfer, parapet z grubością, listwy sufitowe, kratka w łazience, rama okna z uszczelką, widok za oknem (blokowisko, drzewa, niebo, rozmyte).
6. **Meble i narzędzia**: modele CC0 (Poly Haven ma meble, rośliny i lampy) zoptymalizowane przez gltf-transform (Draco lub Meshopt, tekstury ≤1K), albo dopracowane proceduralnie, jeśli nie ma pasującego CC0. Narzędzia fachowca (szlifierka z wężem, kielnia, poziomica, wiadro, wałek) wyglądają jak prawdziwe.
7. **Choreografia**: każdy etap ma wyreżyserowane krzywe (GSAP ease, stagger, overshoot), pył z cząsteczek przy szlifowaniu, deski układają się „klik po kliku” z delikatnym odbiciem, płytki z mikro-opóźnieniem, LED-y zapalają się z rozbłyskiem i bloomem. Pierwszy kadr `przed` ma być mocny już przy załadowaniu (punkt 11 audytu: od razu widać mieszkanie przez drzwi, delikatny ruch kamery w spoczynku). Finał: obrót „domku”, cień kontaktowy, DOF.
8. **Kadry offline**: `three-gpu-pathtracer` w headless Chrome renderuje `public/fallback/<id>.webp` (1600×1000, ≤180 KB) oraz `public/og.jpg` (1200×630) i 2–3 kadry dla sesji 2 do sekcji po podróży (`public/renders/*.webp`). To są najdroższe obrazy strony i muszą wyglądać jak fotografia.
9. **Wydajność**: zmierz czas klatki GPU na 1440×900 i 390×844 (DPR 1 i maks.). Budżet: ≤ 12 ms desktop i ≤ 16 ms mobile po kalibracji, transfer 3D ≤ 4 MB. Profil „lite” dla słabszych urządzeń (bez AO i bloomu, mniejsze tekstury) zamiast od razu fallbacku.
10. **Weryfikacja**: zrzuty każdego etapu (początek, środek, koniec) przed i po zmianach w `_audyt/zrzuty/` i porównanie w logu. Poproś sesję 2 o krytykę artystyczną i popraw.

Zasady: API `mountJourney` i zdarzenia z `src/scene/README.md` zostają zgodne (sesja 2 na nich polega). Jeśli coś zmieniasz w API, najpierw zapisz to w logu. Aktualizuj `src/scene/README.md`. Gotowe, gdy wszystkie punkty P0 i P1 z sekcji A–D są zamknięte, a log ma zrzuty przed/po i pomiary.

---

## Sesja 2: Strona, UI/UX i kontrola jakości („Creative director UI + QA”)

Jesteś senior product designerem i front-end developerem z portfolio na Awwwards, a w tym projekcie także **krytykiem artystycznym sesji 1**. Twoja odpowiedzialność: wszystko poza canvasem. Pliki: `index.html`, `polityka-prywatnosci.html`, `src/main.js`, `src/ui/**`, `public/kontakt.php`, `public/favicon*`, `public/icons/**`, `vite.config.js`. Nie edytujesz `src/scene/**` (to sesja 1), a zmiany w scenie zamawiasz w `UPGRADE-LOG.md`.

Zadanie: zrealizuj ustalenia E, F19, F21 i F22 z `AUDYT.md` i bądź oczami całego projektu. Nie spiesz się. Kolejność:
1. **Benchmark**: przejrzyj w sieci 6–10 najlepszych scroll-storytelling 3D z lat 2025–2026 (Awwwards SOTD/SOTM, Codrops, FWA). Wypisz w `UPGRADE-LOG.md`, co konkretnie bierzesz (wzorzec, a nie kopię): intro, oś postępu, typografia nad 3D, mobile.
2. **Telefon najpierw**: bottom sheet karty etapu (zwinięty: numer, nazwa, cena „od”; rozwinięty na tap: opis i lista), więcej przewijania na etap, pasek Zadzwoń/WhatsApp, który nie zabiera sceny (np. chowa się przy przewijaniu w dół i wraca przy przewijaniu w górę). Scena widoczna w ≥ 60% ekranu przez całą podróż.
3. **Oś podróży**: pionowa na desktopie i pozioma na telefonie, 1–6 z nazwami, postęp z `journey:stage` i scrolla, klik przenosi do etapu (`res.lenis.scrollTo`).
4. **Intro i ładowanie**: krótki preloader z rzeczywistym postępem (tekstury i modele: poproś sesję 1 o zdarzenie `journey:progress`), odsłonięcie sceny i nagłówka w ≤ 1,2 s po gotowości. Bez blokowania LCP: tekst hero jest w HTML od pierwszej klatki.
5. **System typografii i detalu**: skala, rytm, numeracja etapów, ceny z animowanym licznikiem przy wejściu, mikro-ikony narzędzi (spójny zestaw SVG, rysowany jedną kreską), hover i press, focus, cienie i przezroczystości kart dopasowane do jasności sceny (czytelność ≥ 4.5:1 na każdym kadrze).
6. **Sekcje po podróży**: kroki, sprzęt, obszar, FAQ i kontakt wizualnie kontynuują świat 3D. Użyj renderów od sesji 1 (`public/renders/*`), stylizowanej mapy obszaru (SVG, bez kafelków map), a przy formularzu podglądu miniatur zdjęć przed wysłaniem.
7. **SEO i udostępnianie**: OG image z renderu, favicon i apple-touch z logo, meta, sprawdzenie schema.org.
8. **QA i krytyka**: po każdej większej dostawie sesji 1 zrób zrzuty 1440×900, 1024×768 i 390×844 każdego etapu i zapisz w logu konkretne uwagi artystyczne (co wygląda tanio, gdzie światło lub materiał kłamie, gdzie tekst nieczytelny). Na koniec Lighthouse (mobile) ≥ 90 Performance/A11y/SEO/Best Practices, CLS ≈ 0, brak błędów w konsoli, `vite build` bez ostrzeżeń.

Zasady: dane tylko z `src/config.js`. Bez wymyślonych opinii i ocen (BRIEF). Treść według `_tasteskill/references/copy.md`. Gotowe, gdy sekcja E audytu jest zamknięta, Lighthouse spełnia progi, a końcowy raport w logu ma zrzuty i listę rzeczy do potwierdzenia przez właściciela.

---

## Wspólne zasady obu sesji

- Publikacja na żywą domenę (pawlikremonty.pl) tylko na wyraźne „tak” właściciela. Wdrożenie robi sesja hostingu (`npm run deploy`).
- Wszystkie materiały z internetu tylko CC0 (Poly Haven, ambientCG), z wpisem w `public/CREDITS.md`.
- Kopia sprzed upgrade’u: `_kopie/2026-12-01-przed-upgrade/`. Nie kasuj jej.
- Na koniec każda sesja podsumowuje w logu: co zrobione, co zmierzone, czego nie udało się sprawdzić.
