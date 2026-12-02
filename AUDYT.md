# Master audyt: strona Łukasz Pawlik, wykończenia wnętrz (stan na 2026-12-01)

Cel: podnieść jakość do poziomu realizacji studia za ok. **8 000 USD (~32 000 zł)**. Koncepcja zostaje bez zmian (podróż 3D przed → po, jasny i ciepły styl). Zmieniamy wykonanie.
Kopia stanu sprzed poprawek: `_kopie/2026-12-01-przed-upgrade/`.

## Wycena stanu obecnego

**ok. 6–9 tys. zł (1,5–2,3 tys. USD)** na polskim rynku freelance. Za co klient płaci już teraz:
- autorska scena 3D z 6 etapami, odwracalna przy przewijaniu w tył, bez plików modeli;
- dobra inżynieria: wykrywanie słabych urządzeń, kalibracja DPR, render tylko przy ruchu, statyczne kadry zastępcze, jedna instancja Lenis;
- kompletna treść, ceny z jednego configu, formularz PHP ze zdjęciami, schema.org, RODO, wdrożenie na home.pl.

Czego brakuje do 8 000 USD: **grafika wygląda jak wczesna wizualizacja SketchUp albo gra z 2010 r.**, a nie jak wnętrze, które chce się mieć. Na stronie remontowej jakość obrazu *jest* dowodem jakości pracy. Dziś obraz mówi „tanio”, a karty na telefonie zasłaniają efekt, za który się płaci.

## Ustalenia (P0 = blokuje poziom premium, P1 = wyraźnie obniża, P2 = szlif)

### A. Światło i render (P0)
1. **Płaskie, równe oświetlenie bez GI.** Narożniki ścian i sufitu mają ten sam ton, nie ma odbić światła, „brudu” w kątach ani miękkich cieni pod meblami (poza zapieczonymi plamami). Etap `sufit`: LED-y świecą, ale nie oświetlają sufitu realistycznie i nie ma bloomu.
2. **Brak post-processingu.** Brakuje AO w przestrzeni ekranu, bloomu dla LED i okna, korekcji koloru (LUT), lekkiej winiety i porządnego antyaliasingu (schodki na krawędziach paneli i fug).
3. **Okno to szara plansza.** Nie ma widoku za oknem, światła wpadającego do środka ani promieni słońca. To okno powinno być głównym źródłem nastroju „po”.

### B. Materiały i tekstury (P0)
4. **Tekstury rysowane w canvasie wyglądają syntetycznie.** Deski mają powtarzalny wzór bez porów i bez normal mapy, płytki są płaskie, a fugi to linie bez głębi. Odpryski w etapie `przed` to „łaty”, a nie zniszczony tynk.
5. **Brak PBR**: jedna chropowatość, brak normal i roughness map, brak mikro-połysku na farbie satynowej, płytkach i armaturze.
6. **Zielona ściana jest jednolita i matowa jak plastik.** Brakuje faktury wałka i subtelnej zmiany tonu przy świetle.

### C. Geometria i detale (P1)
7. **Ostre krawędzie bez fazowania.** Ściany, ościeżnice, parapet i blaty mają zero bevelu, więc wyglądają „low-poly”.
8. **Puste wnętrza bez skali.** Brakuje gniazdek, włączników, listew przy suficie, kaloryfera pod oknem, klamek, ościeżnic z opaskami, progu i kratki wentylacyjnej w łazience. Bez nich mózg nie wierzy, że to mieszkanie.
9. **Meble w widoku „po” to prymitywy** (kanapa z prostopadłościanów, lampa z walców). Potrzebne są modele z detalem: szwy, nóżki, poduszki z miękkimi krawędziami, roślina z liśćmi.
10. **Narzędzia w etapach** (drabina, wiadro, szlifierka) są umowne. Fachowiec ocenia stronę fachowca po narzędziach.

### D. Ruch i choreografia (P1)
11. **Etap `przed` na pierwszym ekranie nie działa.** Za kartą hero jest prawie puste tło, mieszkanie widać dopiero po przewinięciu. Pierwsze 3 sekundy decydują.
12. **Animacje etapów są poprawne, ale nie mają wyrazu.** Deski „odlatują” jak w grze fizycznej, chaotycznie. Do poziomu premium potrzeba wyreżyserowanych krzywych (ease, opóźnienia, overshoot), pyłu z cząsteczek i światła, które zmienia się z każdym etapem (zimno i ponuro → ciepło i słonecznie).
13. **Finał „domek dla lalek” jest dobry, ale za ciasny i za płaski.** Brakuje cienia kontaktowego na tle, głębi ostrości, powolnego obrotu i jasnego „to jest efekt”.

### E. UI nad sceną (P0 telefon, P1 desktop)
14. **Telefon: karta zajmuje ~70% ekranu,** a pasek Zadzwoń/WhatsApp kolejne 15%. Scena jest w szczelinie. Potrzebny jest układ „bottom sheet” (skrót: nazwa usługi + cena, rozwinięcie na tap) i więcej przewijania na etap.
15. **Brak wskaźnika podróży.** Nie ma osi 1–6 (Przed, Ściany, Sufit, Podłoga, Łazienka, Gotowe) z postępem i skrótem do etapu.
16. **Brak ekranu ładowania i wejścia.** Scena „wskakuje”, a premium ma krótkie intro z postępem ładowania i płynnym odsłonięciem.
17. **Karty są poprawne, ale generyczne.** Wszystkie mają ten sam kształt, ten sam cień i ten sam rytm. Brakuje detalu typograficznego (numer etapu, licznik ceny, mikro-ikony narzędzi), a hover i stany są ubogie.
18. **Sekcje po podróży (kroki, obszar, FAQ, kontakt) są czysto tekstowe.** Brakuje wizualnej kontynuacji świata 3D (np. kadry z renderu, ilustracje izometryczne z tej samej sceny, mapa obszaru jako rysunek).

### F. Technika i jakość (P1–P2)
19. Brak obrazu OG i ikon w wysokiej jakości z renderu sceny.
20. Kadry zastępcze (`public/fallback`) mają tę samą niską jakość co realtime. Powinny być **renderami offline wysokiej jakości** (path tracing w przeglądarce) i wtedy zawsze wyglądają drogo.
21. Brak pomiaru Lighthouse i Web Vitals, brak testu na prawdziwym telefonie (fps nie był zmierzony).
22. Brak sprawdzenia dostępności: kontrast kart na jasnych scenach, focus, czytniki ekranu przy canvasie.

## Kierunek artystyczny (art bible, obowiązuje obie sesje)

- **Odniesienia nastroju:** fotografia wnętrz skandynawskich i polskich nowych mieszkań w porannym słońcu. Miękkie cienie, ciepłe białe, jasny dąb, zieleń butelkowa jako jedyny mocny kolor. Prawdziwe materiały: mat, satyna, ceramika z lekkim połyskiem.
- **„Przed”:** zimne, szarawe światło dzienne przez brudne okno, goła żarówka 2700 K, tynk z prawdziwymi ubytkami, zacieki, przetarte panele. Ma być prawdziwe i bez karykatury.
- **„Po”:** słońce ok. 4500 K wpadające oknem z miękkimi plamami na podłodze, LED 3000 K, jasne i czyste powierzchnie, delikatny bloom.
- Każdy etap stopniowo przesuwa światło z „przed” do „po”, więc widz czuje postęp nawet bez czytania.
- Kolory UI z `src/config.js` i obecnego CSS (beż, krem, `#2f5d4a`). Bez fioletu, neonów i ciemnego motywu.
- Wydajność dalej obowiązuje (BRIEF): telefon średniej klasy 50+ fps, łączny transfer 3D ≤ 4 MB (tekstury KTX2/WebP, modele Draco lub Meshopt), pierwszy ekran czytelny przed 3D.

## Materiały z internetu: tylko CC0

Poly Haven (tekstury, HDRI, modele) i ambientCG (tekstury). Oba są CC0, bez wymogu atrybucji, ale źródła zapisujemy w `public/CREDITS.md`. Bez Sketchfab i bez modeli z niejasną licencją.
