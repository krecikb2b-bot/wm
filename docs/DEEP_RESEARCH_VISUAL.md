# Deep Research: wizualny i techniczny (cinematic scrollytelling)

Projekt: strona Wojtka Myśliwca (wycinka, pielęgnacja zieleni, roboty ziemne, niwelacja, parki, nasadzenia, przetargi)
Data researchu: 1 grudnia 2026
Metoda: WebSearch + WebFetch (shell bez internetu). Część wywołań WebFetch nie powiodła się (limit / błędy serwera: Codrops, ArchDaily), więc dla tych pozycji podaję tylko to, co dało się potwierdzić.

## Legenda wiarygodności

- **[FAKT]**: potwierdzone w pobranej treści źródła (Awwwards, case study, dokumentacja, strona firmy).
- **[LINK]**: adres istnieje w wynikach wyszukiwania, ale treść strony nie była pobrana lub pobrała się tylko częściowo.
- **[ZAŁOŻENIE]**: moja interpretacja lub wiedza ogólna, niezweryfikowana w tym researchu.
- **[REKOMENDACJA]**: propozycja dla naszego projektu.

Teksty stron są sparafrazowane; cytaty mają najwyżej kilka słów.

---

## A. Technika: scroll-controlled image sequence (referencje warsztatowe)

### 1. Apple AirPods Pro: technika opisana przez CSS-Tricks
- **Link:** https://css-tricks.com/?p=308477 (artykuł "Let's Make One of Those Fancy Scrolling Animations Used on Apple Product Pages")
- **Co wyjątkowe [FAKT, wg artykułu]:** to wzorzec gatunku. Produkt obraca się lub rozkłada płynnie w rytm scrolla, jak klatki filmu.
- **Interakcja [FAKT]:** kadry rysowane są na `<canvas>` przez `drawImage`. Postęp scrolla × liczba klatek daje indeks klatki. Canvas jest `position: fixed`, a body ma ok. 500vh wysokości. Klatki ładowane są z góry do pamięci. Przykład ma 148 klatek JPG i autor sam przyznaje, że to ciężka strona. Według artykułu Apple przy wolnym łączu pokazuje jeden obraz zastępczy zamiast sekwencji.
- **Technologie:** vanilla JS + Canvas 2D [FAKT, wg artykułu]. Wewnętrzny stack Apple: nieznany.
- **Do wykorzystania:** sam mechanizm (canvas + mapowanie scroll→klatka) i obraz zastępczy dla słabych łączy.
- **Czego nie kopiować:** preloadu wszystkich klatek naraz ani formatu JPG przy dużej liczbie klatek. Produktowej, „białej” estetyki Apple.

### 2. GSAP: helper `imageSequenceScrub` (oficjalna dokumentacja)
- **Link:** https://gsap.com/docs/v3/HelperFunctions/helpers/imageSequenceScrub
- **Co wyjątkowe [FAKT]:** to gotowy, oficjalny wzorzec GSAP do „scrubowania” sekwencji na canvasie.
- **Interakcja [FAKT]:** tween animuje `playhead.frame` od 0 do ostatniej klatki z `ease: "none"`. Przy każdej aktualizacji rysowana jest zaokrąglona klatka. Dokumentacja zaleca `scrub: true`, `end: "max"` albo stały dystans (np. `"+=1000"`), preload klatek i zgodność wymiarów canvasu z obrazami.
- **Technologie:** GSAP + ScrollTrigger + Canvas 2D [FAKT].
- **Do wykorzystania:** jako baza silnika tła. Jeden tween na całą narrację albo osobne tweeny na sceny.
- **Czego nie kopiować:** helper ładuje wszystko naraz, a przy setkach klatek trzeba dopisać własną kolejkę ładowania (patrz OPTIKKA).

### 3. OPTIKKA: Zajno (case study na Awwwards + artykuł Codrops)
- **Linki:** https://www.awwwards.com/balancing-scale-and-humanity-behind-the-scenes-of-optikkas-website.html, https://tympanus.net/codrops/2025/10/16/creating-smooth-scroll-synchronized-animation-for-optikka-from-html5-video-to-frame-sequences/ [LINK, nie pobrał się]
- **Co wyjątkowe [FAKT]:** udokumentowane przejście z wideo sterowanego scrollem na sekwencję klatek. To najlepsze dostępne źródło wiedzy dla naszego „ciągłego tła”.
- **Interakcja [FAKT]:** animacja „tunelu” z ponad 1000 klatek sterowana scrollem. Wideo z GSAP ScrollTrigger dawało szarpanie na mobile, niespójność przeglądarek, problemy z autoplay i straty kompresji. Klatki rozwiązały te problemy kosztem większej liczby requestów.
- **Technologie [FAKT]:** Astro, ReScript, Lottie, Lenis, animacje SVG. FFmpeg do konwersji wideo → WebP, ParallelQueue. Osobne sekwencje dla desktopu, tabletu i mobile. Najpierw ładuje się 10 klatek i od razu pokazuje pierwszą, reszta dochodzi w tle. Preload podąża za kierunkiem scrolla: 5 klatek do przodu przy scrollu w dół, 5 wstecz przy scrollu w górę.
- **Do wykorzystania:** całą strategię 1:1 koncepcyjnie (WebP, 3 zestawy rozdzielczości, progresywne ładowanie, preload kierunkowy, FFmpeg w pipeline).
- **Czego nie kopiować:** skali ponad 1000 klatek. U nas 6–7 scen po ok. 60–120 klatek wystarczy [REKOMENDACJA]. Ciepłej, piaskowo-koralowej palety.

---

## B. Nagradzane realizacje immersyjne / natura / storytelling

### 4. Igloo Inc: Awwwards Site of the Year 2024
- **Linki:** https://www.awwwards.com/annual-awards-2024/site-of-the-year, case study: https://awwwards.com/igloo-inc-case-study.html
- **Co wyjątkowe [FAKT]:** zwycięzca SOTY 2024. Trzy sekcje ze scrollowaną nawigacją. Przejścia scen łączą aberrację chromatyczną, „techniczną” dyspersję i efekt szronu. Dźwięk zsynchronizowano z ruchem cząsteczek.
- **Technologie [FAKT]:** Three.js, three-mesh-bvh, Svelte, GSAP, Vite, WebGL, własne shadery. Houdini i Blender do 3D. Własny eksporter danych wolumetrycznych do przeglądarki. Tekst UI renderowany w WebGL. Tekstury i shadery ładowane w tle.
- **Do wykorzystania:** zasadę, że każda scena ma *własny* wyraz (w case study identyczne bloki lodu okazały się monotonne), ciągłe testowanie wydajności na słabych urządzeniach i iterowanie bezpośrednio w przeglądarce.
- **Czego nie kopiować:** pełnego WebGL/3D w czasie rzeczywistym, bo to nieproporcjonalny koszt dla firmy usługowej. Efektów „tech/glitch”, które kłócą się z naturą.

### 5. Rainforest: Immersive Garden
- **Link (case):** https://immersive-g.com/projects/rain-forest-food, **live:** https://rainforest.imm-g-prod.com/#!/slide-rain
- **Co wyjątkowe [FAKT]:** immersyjna podróż przez las deszczowy, a do tego nagrody Awwwards SOTM i SOTD, FWA SOTD oraz CSSDA SOTD.
- **Interakcja [FAKT]:** dynamiczne ruchy kamery, dystorsja obrazu, paralaksa. Przycisk „explore” odsłania detale, którym towarzyszą dźwięki natury (deszcz).
- **Technologie:** WebGL [FAKT]. Reszta stacku: nieznana.
- **Do wykorzystania:** warstwę dźwięku natury (wyłącznie opt-in), myśl o „odsłanianiu detalu” (u nas zbliżenie pilarki i trociny) i budowanie atmosfery ruchem kamery.
- **Czego nie kopiować:** nawigacji slajdowej z hashami w URL, mało czytelnej dla SEO i usług. Ozdobnej, „bajkowej” postaci (kameleon).

### 6. Hollow (Katie Paterson): Hello Monday
- **Link:** https://hellomonday.com/work/hollow
- **Co wyjątkowe [FAKT]:** cyfrowa wersja instalacji z 10 000 kawałków drewna z całego świata. Platforma wiedzy o drzewach. Awwwards SOTD i FWA SOTD.
- **Interakcja [FAKT]:** przewijanie w bok wygasza obrazy od czerni do bieli, co symuluje przejście z nocy w dzień.
- **Technologie:** nieznane (wymieniono tylko development, UX, modelowanie 3D).
- **Do wykorzystania:** **ze scrollem zmienia się światło, a nie tylko obraz.** U nas: mgła o świcie, potem pełne światło w gotowym parku. To bardzo mocna metafora transformacji terenu.
- **Czego nie kopiować:** scrolla poziomego, bo na mobile i dla użytkowników usługowych jest nienaturalny.

### 7. Hollow: interaktywny dokument (Elaine McMillion, 2014)
- **Linki:** https://opendoclab.mit.edu/?p=4957 (wywiad), https://docubase.mit.edu/project/hollow [LINK]
- **Co wyjątkowe [FAKT, wg wywiadu]:** klasyk scrollytellingu. Paralaksa pozwala odbiorcy samemu sterować tempem w przód i w tył. Główna narracja ma opcjonalne mini-wątki. Dźwięk sygnalizuje kolejne wątki. Interaktywność pojawia się tylko tam, gdzie wzmacnia historię.
- **Technologie:** paralaksa scrolla [FAKT]. Reszta: nieznana. Ze względu na wiek (2014) trzeba sprawdzić, czy wersja live jeszcze działa.
- **Do wykorzystania:** zasady redakcyjne: interakcja tylko tam, gdzie służy narracji, i jedna główna oś z opcjonalnymi pogłębieniami (u nas: „szczegóły usługi” rozwijane przy scenie).
- **Czego nie kopiować:** wolnego, dokumentalnego tempa. Klient B2B / gmina musi szybko dotrzeć do oferty.

### 8. treebytree: Awwwards SOTD (30.11.2023)
- **Link:** https://awwwards.com/sites/treebytree
- **Co wyjątkowe [FAKT]:** SOTD z oceną 7.42 i Dev Award (7.72). Przedsiębiorstwo społeczne: firmy podarowują drzewa sadzone w Afryce.
- **Interakcja / technologie:** nieznane (strona Awwwards ich nie wymienia).
- **Do wykorzystania [ZAŁOŻENIE]:** tematyka nasadzeń jako opowieść o wpływie. Na stronie warto zweryfikować, jak pokazują liczby (drzewa, hektary).
- **Czego nie kopiować:** charytatywnego tonu. My sprzedajemy wykonawstwo.

### 9. A Light in the Woods: Awwwards SOTD
- **Link:** https://www.awwwards.com/sites/a-light-in-the-woods
- **Co wyjątkowe [FAKT]:** SOTD (7.35) i Dev Award (7.49). Eksploracja baśniowego krajobrazu „Hidden Hollow” (projekt RadicalFace): lore, postacie, sekrety.
- **Interakcja [FAKT]:** odbiorca porusza się przez krajobraz. Szczegóły i technologie: nieznane.
- **Do wykorzystania:** las jako przestrzeń, w którą się „wchodzi”. Inspiracja dla sceny otwarcia.
- **Czego nie kopiować:** baśniowej ilustracyjności. My potrzebujemy fotorealizmu i wiarygodności wykonawcy.

### 10. Ark Shelter: Awwwards SOTD
- **Linki:** https://www.awwwards.com/sites/ark-shelter, https://commarts.com/webpicks/ark-shelter [LINK]
- **Co wyjątkowe [FAKT]:** SOTD (7.61) i Dev Award (7.1). Prefabrykowane moduły stawiane w lesie, nad jeziorem czy na dachu.
- **Interakcja / technologie:** nieznane.
- **Do wykorzystania [ZAŁOŻENIE]:** połączenie architektury z naturą w spokojnej, minimalistycznej, fotograficznej estetyce, bliskiej naszemu „premium dark forest”.
- **Czego nie kopiować:** lifestyle'owego tonu produktu konsumenckiego.

### 11. The National Forest: Awwwards Honorable Mention (2018)
- **Link:** https://awwwards.com/sites/the-national-forest
- **Co wyjątkowe [FAKT]:** las tworzony w Anglii na dużą skalę, przedstawiony jako przemiana krajobrazu „z czarnego w zielony”.
- **Interakcja / technologie:** nieznane.
- **Do wykorzystania:** narrację **przed/po** dla terenu, czyli dokładnie nasz łuk fabularny (teren zdegradowany → park).
- **Czego nie kopiować:** starszej (2018) estetyki. Warto ją sprawdzić przed użyciem jako referencji.

### 12. Nature Beyond Technology (Codrops, grudzień 2025)
- **Linki:** https://tympanus.net/codrops/2025/12/04/crafting-nature-beyond-technology-a-project-from-roots-to-leaves/ [LINK, nie pobrał się], https://www.designrush.com/best-designs/websites/nature-beyond-technology-website-design [LINK]
- **Co wyjątkowe:** wg tytułu artykułu projekt opowiada naturę „od korzeni po liście”. Treści nie zweryfikowano.
- **Technologie:** niepotwierdzone, prawdopodobnie WebGL/GSAP (Codrops publikuje głównie takie case studies).
- **Do wykorzystania:** do przeczytania przy kolejnym podejściu. Motyw „od korzeni” pasuje do sceny robót ziemnych.

---

## C. Branża: architektura krajobrazu, arborystyka, roboty ziemne

### 13. SLA (Kopenhaga): nature-based design studio
- **Link:** https://sla.dk
- **Co wyjątkowe [FAKT]:** hero to zapętlone wideo tła z obrazem zastępczym i jednym zdaniem misji. Teksty bardzo krótkie, dłuższe treści przeniesione na podstrony. Projekty podane jako listy tekstowe (nazwa, miasto, typ) oraz wyróżnione case'y z jednozdaniowym opisem kursywą. Sekcja „Fundamentals” to siatka obrazów i esejów, a przy jednym jest opcja audio „Listen”. Strona to jeden długi scroll: misja → usługi → projekty → wartości → badania → newsy → kariera → stopka z kontaktem.
- **Technologie:** nieznane.
- **Do wykorzystania:** dyscyplinę tekstu (nagłówek + 1–2 zdania + link), projekty jako „indeks” tekstowy z lokalizacją i typem (świetne dla przetargów i referencji gminnych) oraz jedno mocne zdanie misji w hero.
- **Czego nie kopiować:** rozbudowanej sekcji badań i esejów, bo to język biura projektowego, a nie wykonawcy.

### 14. West 8 (Rotterdam): urban design & landscape architecture
- **Link:** https://www.west8.com
- **Co wyjątkowe [FAKT]:** duży obraz wyróżnionego projektu w hero i rotujące wyróżnienia. Menu: Projects / Approach / People / Studio / News / Contact. Projekty na kartach (zdjęcie, tytuł, lokalizacja). Minimum tekstu, krótkie etykiety kategorii nad tytułami.
- **Technologie:** nieznane.
- **Do wykorzystania:** etykietę kategorii nad tytułem projektu (np. „NIWELACJA · GMINA X · 2025”) i przewagę obrazu nad tekstem.
- **Czego nie kopiować:** klasycznej siatki kart jako głównej narracji. U nas karty dopiero w sekcji realizacji, po filmowym intro.

### 15. Snøhetta: transdyscyplinarna praktyka architektoniczna
- **Link:** https://snohetta.com
- **Co wyjątkowe [FAKT]:** hero to sama duża typografia z jednym zdaniem o pracowni, bez zdjęcia. Projekty jako pary „tytuł + krótkie hasło”. Menu z trzema głównymi linkami i pełnym menu pogrupowanym tematycznie. Opcja „Low-res” (lżejsza wersja obrazów).
- **Technologie:** nieznane.
- **Do wykorzystania:** formułę „tytuł + jednozdaniowe hasło” przy realizacjach, przełącznik lżejszej wersji (u nas: wyłączenie sekwencji / tryb oszczędny) i tylko 3 główne linki w nawigacji.
- **Czego nie kopiować:** abstrakcyjnego, „galeryjnego” tonu bez wyraźnego CTA.

### 16. Bartlett Tree Experts (USA): arborystyka, wzorzec biznesowy
- **Link:** https://www.bartlett.com
- **Co wyjątkowe [FAKT]:** hero z hasłem o „waszych drzewach”, przyciskiem umówienia wizyty i numerem telefonu. CTA „Make an appointment” powtórzone wielokrotnie, do tego click-to-call i „Ask an expert”. Elementy zaufania: rok założenia 1907, ponad 3000 pracowników, certyfikowani arboryści ISA, ponad 15 nagród BHP, własne laboratorium. Usługi w 3 kartach (prywatni / komercyjni / doradztwo). Wybór lokalnego oddziału po kodzie pocztowym.
- **Technologie:** nieznane (strona korporacyjna, brak efektów filmowych).
- **Do wykorzystania:** **warstwę biznesową:** liczby zaufania, certyfikaty (u nas np. uprawnienia, sprzęt, polisa OC, realizacje dla JST), podział na segmenty klientów i powtarzalne CTA z telefonem.
- **Czego nie kopiować:** wizualnego designu: generycznego, bez klimatu premium.

### 17. Ironclad Earthworks: roboty ziemne (Made in Webflow)
- **Linki:** https://webflow.com/made-in-webflow/website/ironcladearthworks, live: https://www.ironcladearthworks.com
- **Co wyjątkowe [FAKT]:** strona firmy budowlano-ziemnej skoncentrowana na kompetencjach i case studies. Autor: David Minelli.
- **Interakcja / technologie:** Webflow [FAKT]. Animacje i GSAP: niepotwierdzone.
- **Do wykorzystania [ZAŁOŻENIE]:** case studies robót ziemnych jako dowód kompetencji (zakres, kubatury, sprzęt). Warto przejrzeć na żywo przed decyzją.
- **Czego nie kopiować:** szablonowości typowej dla stron „construction”.

### 18. RS+ Robert Skitek: polska pracownia (Śląsk), architektura krajobrazu i przestrzeni publicznych
- **Linki:** https://www.architekturaibiznes.pl/en/architecture/category/landscape-parks/studios/rs_robert_skitek, https://www.archdaily.com/office/rs-robert-skitek [LINK], projekt: https://architizer.com/projects/jaworznickie-planty-with-water-playground [LINK]
- **Co wyjątkowe [FAKT]:** pracownia założona w 2001 r. przez Roberta Skitka, z realizacjami w kategorii krajobraz/parki i przestrzeń publiczna. Na Architizerze jest m.in. projekt Jaworznickich Plant [LINK].
- **Strona WWW pracowni:** nie znaleziono potwierdzonego adresu, więc oceny designu brak.
- **Do wykorzystania:** jako **lokalny kontekst rynkowy.** To przykład skali i typu zamówień publicznych (parki miejskie, planty) na Śląsku, przy których wykonawca robót zielonych może być partnerem pracowni. Przydatne do tekstów o przetargach [REKOMENDACJA].
- **Uwaga:** w tym researchu nie znalazłem polskiej strony z branży (wycinka / zieleń / roboty ziemne) na poziomie „cinematic”. Na tle rynku to raczej szansa na wyróżnienie niż luka w researchu [ZAŁOŻENIE, na podstawie ograniczonego wyszukiwania].

### Dodatkowe źródła warsztatowe (bez pełnej analizy)
- GSAP Showcase: https://www.gsap.com/showcase/ [FAKT, lista]: m.in. FORMAT (format.obys.agency), Obys, OFF+BRAND, ToyFight. Brak tematyki natury. Przydatne jako wzorzec jakości typografii i przejść, nie motywu.
- Codrops, „The Architecture Behind Trionn: Coordinating GSAP, Three.js, Lenis, and Web Audio”: https://tympanus.net/codrops/?p=117096 [LINK]. Tytuł potwierdza połączenie GSAP + Lenis + Web Audio.

---

## Wnioski dla projektu

### Fakty (z researchu)
1. Tło sterowane scrollem najstabilniej działa jako **sekwencja klatek na canvasie**, nie jako `<video>`. OPTIKKA porzuciła wideo przez szarpanie na mobile, autoplay i niespójność przeglądarek.
2. Sprawdzony pipeline to FFmpeg → WebP, osobne zestawy klatek dla desktopu, tabletu i mobile, progresywne ładowanie (pierwsze klatki od razu) i preload zależny od kierunku scrolla.
3. Oficjalny helper GSAP (`imageSequenceScrub`) wymaga `scrub: true`, `ease: "none"`, preloadu i zgodności wymiarów canvasu z klatkami.
4. Najlepsze realizacje „naturalne” (Rainforest, Hollow) budują emocję **światłem, dźwiękiem i ruchem kamery**, a nie ilością tekstu.
5. Biura krajobrazowe (SLA, West 8, Snøhetta) mają bardzo mało tekstu, dużo obrazu i projekty w formie indeksu: nazwa, lokalizacja, typ, jedno zdanie.
6. Lider arborystyki (Bartlett) sprzedaje zaufaniem (rok założenia, certyfikaty, liczby) i powtarzalnym CTA z telefonem.

### Rekomendacje: wzorce do połączenia
- **Przejścia scen:** jedna ciągła sekwencja albo sceny ze sobą zszyte (las we mgle → pilarka → koparka → niwelacja → nasadzenia → park). Główną osią emocji jest **światło**: od chłodnego, mglistego świtu do ciepłego, pełnego dnia w gotowym parku (inspiracja: Hollow / Hello Monday). Na styku scen dać krótki crossfade lub „zasłonę” (mgła, trociny, pył). Każda scena ma własny charakter wizualny, co zaleca case study Igloo.
- **Proporcja obraz/tekst:** ok. 80/20. W każdej scenie: etykieta (np. „02 / WYCINKA”), nagłówek do ok. 6 słów, 1–2 zdania i opcjonalnie „szczegóły usługi” do rozwinięcia (wzorzec SLA + Hollow).
- **Typografia:** duży, spokojny szeryf albo grotesk o editorialowym charakterze w nagłówkach (Snøhetta: hero jako sama typografia) i małe wersaliki z numeracją scen jako etykiety (West 8). Jasny tekst na ciemnym, zielono-grafitowym tle, z delikatnym gradientem pod tekstem dla kontrastu.
- **Nawigacja:** minimalna, z 3–4 linkami (Usługi, Realizacje, Przetargi / JST, Kontakt) i stałym przyciskiem „Zadzwoń” / „Wycena”. Wskaźnik postępu narracji (numer sceny 01–07) z możliwością skoku do sceny. Przycisk „pomiń intro → oferta”.
- **Warstwa emocjonalna + biznesowa:** emocję niesie tło i nagłówki, a biznes HTML-owe „karty dowodowe” wjeżdżające przy scenach: liczby (ha niwelacji, drzewa posadzone, lata na rynku), sprzęt, uprawnienia i ubezpieczenie (wzorzec Bartlett). Po filmowej części idzie klasyczna, szybka sekcja: usługi w kartach, indeks realizacji (nazwa / gmina / zakres / rok, wzorzec SLA), sekcja przetargów (dokumenty, referencje JST) i kontakt.
- **Mobile:** osobna, lżejsza sekwencja (mniej klatek, mniejsza rozdzielczość, pionowy kadr), wzorem OPTIKKI. Przy `prefers-reduced-motion`, oszczędzaniu danych lub wolnym łączu zamiast sekwencji pokazać statyczne kadry kluczowe (wzorzec: zastępczy obraz Apple, „Low-res” Snøhetty). Ograniczyć pinowanie do koniecznego minimum i sprawdzić zachowanie paska adresu (zmiana wysokości viewportu) [ZAŁOŻENIE techniczne].
- **Smooth scroll:** Lenis występuje w stackach OPTIKKI i Trionn. Warto go rozważyć, ale z wyłączeniem przy reduced motion [REKOMENDACJA].
- **Dźwięk:** opcjonalny (wyłączony domyślnie) ambient lasu lub pilarki, jako przełącznik w rogu (Rainforest, Igloo) [REKOMENDACJA].
- **Budżet klatek [REKOMENDACJA]:** 6–7 scen po ok. 60–120 klatek WebP na desktop i ok. 40–60 na mobile. Pierwszą scenę ładować od razu, kolejne w tle.

### Antywzorce
- Preload setek pełnowymiarowych JPG przed pokazaniem czegokolwiek (pułapka przykładu CSS-Tricks).
- `<video>` scrubowane scrollem jako główne tło (problemy opisane przez Zajno).
- Pełne WebGL/3D w czasie rzeczywistym (poziom Igloo): drogie, ciężkie i niepotrzebne dla firmy usługowej.
- Scroll poziomy, slajdy z hashami w URL i ukrywanie oferty za długim intro bez opcji pominięcia.
- Efekty „glitch/tech” i aberracja chromatyczna, sprzeczne z naturalną, premium estetyką.
- Baśniowa ilustracja zamiast fotorealizmu, bo podważa wiarygodność wykonawcy.
- Długie akapity na tle ruchomego obrazu (niska czytelność) i tekst wpisany w obraz zamiast w HTML (SEO, dostępność).
- Brak telefonu / CTA w zasięgu kciuka na mobile, bo strona jest dla klientów, nie dla jury Awwwards.

### Otwarte kwestie do weryfikacji
- Live URL-e: treebytree, Ark Shelter, A Light in the Woods, Igloo Inc. Awwwards nie podał ich w pobranej treści.
- Artykuły Codrops (OPTIKKA, Nature Beyond Technology, Trionn) nie pobrały się, warto je doczytać ręcznie.
- Polskie firmy branżowe z dobrym designem: brak trafień w ograniczonym wyszukiwaniu. Warto zrobić ręczny przegląd (np. pracownie z kategorii „landscape/parks” na architekturaibiznes.pl).
