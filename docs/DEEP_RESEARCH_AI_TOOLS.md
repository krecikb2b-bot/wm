# Deep Research: narzędzia AI do materiałów wideo dla strony scrollytelling

**Stan na:** 1 grudnia 2026
**Projekt:** filmowa strona scrollytelling dla firmy z branży wycinki drzew, robót ziemnych i budowy parków. Materiały zostaną pocięte na sekwencje klatek (WebP/AVIF) sterowane scrollem, w wersji 16:9 (desktop) i 9:16 (mobile).
**Rola autora:** AI Visual Production Director

> **Jak czytać ten dokument**
> - **[F]** oznacza fakt potwierdzony w źródle. Numer w nawiasie kwadratowym, np. [3], wskazuje pozycję na liście źródeł na końcu dokumentu.
> - **[O]** oznacza opinię lub rekomendację autora, czyli ocenę ekspercką bez źródła.
> - **[?]** oznacza informację niepewną lub niezweryfikowaną w tej sesji, którą trzeba sprawdzić przed zakupem.
>
> **Ograniczenie metodologiczne:** część źródeł to blogi agregatorów (eesel.ai, magichour.ai, oakgen.ai, wan27.org), a nie oficjalne strony producentów. Ceny w tej branży zmieniają się co kilka tygodni, dlatego **przed zakupem trzeba sprawdzić cennik na oficjalnej stronie**. W kilku przypadkach udało się ustalić tylko nagłówki publikacji, bez pełnej treści, i takie miejsca są oznaczone.

---

## 1. Najważniejsze zmiany na rynku w 2026 r. (fakty)

| Zmiana | Szczegóły | Źródło |
|---|---|---|
| **OpenAI Sora została wyłączona** | Według doniesień z 24.03.2026 OpenAI zamyka aplikację Sora i jej API. W tym samym czasie Disney wycofał się z inwestycji wartej 1 mld USD. **Sora nie jest opcją dla tego projektu.** | [1][2][3] |
| **Google: Veo 4 nie istnieje** | Do końca października 2026 Google nie wydał ani nie zapowiedział Veo 4. Domyślnym modelem wideo Google został **Gemini Omni Flash** (GA 27.08.2026), a 5.11.2026 ukazała się wersja **Gemini Omni 1.2 Flash**. Veo 3.1 jest utrzymywane głównie dla funkcji scene extension i last-frame. Wersje preview Veo 3.1 w Gemini API wyłączono 22.10.2026. | [4][5] |
| **Kling 4.0** | Globalny start nastąpił 15.10.2026. Model generuje klipy 3–30 s w jednym przebiegu, w rozdzielczości do 4K, i obsługuje 10-bit HDR oraz do 10 klatek kluczowych (keyframes). | [6][7] |
| **Seedance 2.5 (ByteDance)** | Ogłoszony 23.06.2026. Generuje klipy do 30 s w natywnym 4K z 10-bitowym kolorem i przyjmuje do 50 materiałów referencyjnych. Spór o prawa autorskie z hollywoodzkimi studiami, który zablokował Seedance 2.0, nie jest rozstrzygnięty. | [8] |
| **Runway** | Gen-4.5 wyszedł 11.12.2025, a tryb image-to-video doszedł 21.01.2026. Aleph 2.0 z Edit Studio (21.05.2026) przenosi edycję jednej klatki na całe wideo. Runway działa też jako agregator modeli (Seedance, Wan 3.0, Hailuo 3.0, Kling). **Changelog nie wspomina o Gen-5**, a strony „Runway Gen-5” w wynikach wyszukiwania pochodzą od podmiotów trzecich [?]. | [9][10] |
| **Luma Ray3.2** | Wydany 9.06.2026. Generuje klipy do 20 s w 1080p, ma HDR, eksport do 16-bit EXR, do 16 klatek kluczowych i pierwsze w historii Lumy API. | [11] |
| **Wan 3.0 (Alibaba)** | Według niezależnego serwisu wan27.org ma otwarte wagi (open weights) na licencji Apache 2.0 (warianty 1.3B i 14B). Wersja 14B ma obsługiwać do 4K i 30 s. Wan 2.5 i 2.6 były zamknięte. Informacje trzeba zweryfikować na oficjalnym Hugging Face Wan-AI [?]. | [12] |
| **MiniMax Hailuo 3.0 / H3** | Według nagłówków prasowych model daje 2K wideo z natywnym audio, a otwarte wagi zostały zapowiedziane. Według changelogu Runway obsługuje keyframes i referencje. | [10][13] |
| **AI Act, art. 50** | Obowiązki przejrzystości **obowiązują od 2.08.2026**. Szczegóły w rozdziale 6. | [14] |

---

## 2. Tabela porównawcza generatorów wideo

Legenda: ✔ obsługiwane według źródła, ✖ brak, ? brak danych lub niezweryfikowane.

| Kryterium | **Kling 4.0** | **Gemini Omni 1.2 Flash** (Google) | **Veo 3.1** (Google) | **Runway Gen-4.5 + Aleph 2.0** | **Seedance 2.5** | **Luma Ray3.2** | **Wan 3.0** (open) | **Hailuo 3.0 / H3** | **Higgsfield Cinema Studio 4.0** | **Midjourney Video** |
|---|---|---|---|---|---|---|---|---|---|---|
| Realizm [O] | bardzo wysoki | wysoki | bardzo wysoki | wysoki | bardzo wysoki | wysoki, mocny w HDR | dobry, zależny od konfiguracji | dobry | zależny od modelu bazowego | stylizowany, „artystyczny” |
| Kontrola kamery | prompt i keyframes [O] | prompt, first/last frame [F][5] | prompt, first/last frame [F][4] | prompt, presety [?] | prompt, podgląd 3D white-box [F][8] | ścieżki kamery przez keyframes [F][11] | prompt, ControlNet/LoRA w ComfyUI [O] | prompt [?] | **ponad 30 presetów ruchu kamery, 5 obiektywów, 4 typy kamer** [F][15] | podstawowa [O] |
| Spójność postaci i sprzętu (referencje) | do 10 obrazów, 7 obiektów (subjects), 5 wideo [F][7] | referencje postaci, produktu i stylu, klipy ruchu do 3 s [F][5] | do 3 obrazów referencyjnych („ingredients”) [F][4] | referencje [?]. Aleph 2.0 propaguje edycję klatki na cały klip [F][9] | do 50 materiałów referencyjnych [F][8] | performance tracking do 8 twarzy [F][11] | referencje tylko przez API [F][12] | referencje obraz, wideo i audio [F][10] | do 50 obrazów, AI Cast [F][15] | ? |
| Image-to-video | ✔ | ✔ | ✔ | ✔ (od 21.01.2026) [F][9] | ✔ | ✔ | ✔ [F][12] | ✔ | ✔ | ✔ (podstawowy tryb) |
| Video-to-video / edycja | ✔ referencje wideo [F][7] | ✔ extension [F][5] | ✔ extension, tylko 720p [F][4] | **✔ Aleph 2.0: najmocniejszy w edycji** [F][9] | ✔ (wersja 2.0 miała edycję) [F][10] | ✔ Reframe, wymiana tła [F][11] | ✔ przez API [F][12] | ✔ | ✔ Forward/Backward Extend [F][15] | ? |
| First/last frame | ✔ do 10 keyframes [F][7] | ✔ [F][5] | ✔ [F][4] | ✔ first frame [F][9]. Last frame [?] | ✔ first/last (dostępny przez Runway) [F][10] | ✔ do 16 keyframes [F][11] | ? | ✔ keyframes [F][10] | ✖ (tylko extend) [F][15] | ? |
| Maks. długość klipu | 30 s [F][6][7] | 3–15 s [F][5] | 4/6/8 s, po rozszerzeniach (extension) do 148 s w 720p [F][4] | ? | 30 s [F][8] | 20 s [F][11] | 30 s (14B) [F][12] | ? | ? | ? |
| Rozdzielczość | 720p, 1080p i **4K**. 10-bit HDR w 1080p i 4K [F][7] | szkic 360p/720p, potem upscale do 1080p/4K (najpewniej nienatywne) [F][5] | 720p, 1080p, 4K (od 13.01.2026) [F][4] | ? | **natywne 4K**, 10-bit [F][8]. Przez Runway 1080p [F][10] | 1080p, HDR, 16-bit EXR [F][11] | do 4K (14B) [F][12] | 2K [F][13] | do 1080p [F][15] | ? |
| fps | ? | ? | ? | ? | ? | ? | ? | ? | ? | ? |
| Długa spójna sekwencja [O] | ★★★★★ (30 s i keyframes) | ★★★ (15 s i extension) | ★★★ (8 s i extension) | ★★★ | ★★★★★ (30 s) | ★★★★ (20 s i 16 keyframes) | ★★★★ (30 s, pełna kontrola lokalna) | ★★★ | ★★★ | ★★ |
| Prawa komercyjne | od planu Standard. Plan Free nie daje praw i dodaje znak wodny [F][16] | wg warunków Google API [?]. Wynik ma znak wodny SynthID [F][5] | wg warunków Google Cloud [?] | płatne plany [?], sprawdzić ToS | ryzyko prawne, bo spór o prawa autorskie trwa [F][8] | ? | Apache 2.0, użytek komercyjny dozwolony [F][12] | ? | ? | ? |
| Cena (orientacyjna) | Standard 10 USD/mies., Pro 37 USD, Premier 92 USD, Ultra 180 USD. Stawki dla Video 3.0: 12 kredytów/s w 1080p z audio. Stawki dla 4.0 nieznane [F][16] | **0,07 USD/s (720p)** [F][5]. Koszt upscalingu ? | ? | Standard 12 USD, Pro 28 USD, Max 76 USD/mies. (rozliczenie roczne). Gen-4.5 to ok. 0,10–0,23 USD/s [F][17] | ? | ? | 0 USD za licencję, koszt to GPU (24 GB VRAM dla 14B) [F][12] | ? | ? | według nagłówka V8 od 10 USD/mies. [?][18] |
| Dostęp w UE/PL | ✔ kling.ai (globalny) [F][6]. API enterprise dla 4.0 jeszcze nie działa [F][6] | ✔ Gemini API, Vertex, Flow [F][5] | ✔ Vertex AI. Data wycofania: „17.11.2026 lub później” [F][4] | ✔ [O] | ? Brak informacji o UE w momencie premiery [F][8]. Dostępny przez Runway [F][10] | ✔ [O] | ✔ lokalnie | ✔ przez agregatory [F][10] | ✔ [O] | ✔ |

**Pika:** w tej sesji nie udało się zweryfikować aktualnej wersji ani cen [?]. Z perspektywy tego projektu Pika jest nastawiona na efekty i social media, więc nie jest kandydatem do fotorealistycznego materiału premium [O].

### Znane problemy wszystkich modeli (opinia oparta na praktyce [O])
- **Trociny, wióry i pył:** fizyka cząsteczek bywa „gumowa”. Trociny potrafią zawracać, zmieniać gęstość z klatki na klatkę albo rozmywać się w szum. Przy scrollu w tył widać to od razu.
- **Łańcuch pilarki:** ogniwa łańcucha i zęby tnące często „pływają”, a kierunek ruchu łańcucha bywa nielogiczny. Prowadnica potrafi się wyginać.
- **Ręce i rękawice:** liczba palców się zmienia, a uchwyt przenika przez rękojeść.
- **Maszyny:** ramię koparki zmienia liczbę siłowników, gąsienice obracają się niezgodnie z ruchem pojazdu, a łyżka „wtapia się” w grunt.
- **Tekst i logo:** napisy na maszynach i odzieży się deformują. **Logo firmy należy nakładać w postprodukcji**, nigdy nie generować.
- **Liście i trawa:** drobne detale migoczą (shimmer). To najczęstszy problem po upscalingu.
- **Mgła i promienie światła (god rays):** modele radzą sobie z nimi dobrze, ale gęstość mgły potrafi pulsować, co daje flicker.

---

## 3. Narzędzia do obrazów kluczowych (stills, art direction)

| Narzędzie | Stan (fakty) | Rola w projekcie [O] |
|---|---|---|
| **Google Nano Banana 2** (Gemini image) | Premiera 26.02.2026, od tego czasu domyślny model obrazu Google [F][19]. Wariant Nano Banana 2 Lite przyjmuje do 14 obrazów referencyjnych (w Runway) [F][10]. | Główne narzędzie do spójnych klatek kluczowych z wieloma referencjami (operator, kask, kolor maszyn). |
| **Kling 4.0 Image** | Do 10 referencji, wyjście 2K/4K/8K (od 17.11.2026) [F][10]. | Klatki kluczowe w tym samym ekosystemie co Kling 4.0 Video, co daje mniejsze przesunięcia stylu. |
| **Midjourney V8.1** | Wydany 30.04.2026, obrazy HD w 2K. Domyślnym modelem jest nadal V7 [F][18]. | Moodboardy i kierunek estetyczny. Słabsza kontrola spójności postaci. |
| **FLUX.2 / FLUX 3 (Black Forest Labs)** | FLUX.2 (11.2025) ma multi-reference i otwarte wagi [F][20]. Według nagłówka VentureBeat wagi FLUX 3 Klein są darmowe do użytku komercyjnego tylko dla mniejszych firm [?][20]. | Lokalny pipeline (ComfyUI) i LoRA dla postaci i maszyn. |
| **GPT Image (OpenAI)** | Aktualnej wersji nie zweryfikowano w tej sesji [?]. | Opcjonalnie do szybkich wariantów kompozycji. |
| **Seedream 5.0** (ByteDance) | Do 14 referencji (od 15.07.2026, w Runway) [F][10]. | Alternatywa dla Nano Banana. |
| **Magnific** | Nie zweryfikowano w tej sesji [?]. | Upscaling i „kreatywne” doszczegółowienie stills. **Nie stosować do klatek wideo**, bo kreatywny upscaling każdej klatki osobno powoduje flicker. |

---

## 4. Postprodukcja: upscaling, interpolacja, deflicker

| Narzędzie | Fakty | Uwagi [O] |
|---|---|---|
| **Topaz Video** (Starlight, modele interpolacji) | Video Personal kosztuje 59 USD/mies. albo 299 USD/rok i jest licencjonowany dla firm do 1 mln USD przychodu. Video Pro kosztuje 699 USD/rok i daje pełne prawa komercyjne. Starlight HQ lokalnie wymaga planu Pro oraz Windows z GPU NVIDIA ≥10 GB VRAM. Zadania Starlight w chmurze mają limit 9 000 klatek [F][21]. | Standard branżowy do upscalingu wideo AI z zachowaniem spójności czasowej. Plan Personal wystarczy, jeśli firma klienta i wykonawca mają mniej niż 1 mln USD przychodu (sprawdzić, kto jest licencjobiorcą). |
| **Runway Enhance Frame Rate** | Obsługuje do 4K i wideo do 5 minut (od 17.09.2026) [F][10]. | Wygodna interpolacja w chmurze. |
| **Runway Ruby** | Gradacja HDR dla materiału SDR (od 20.08.2026) [F][10]. | Opcjonalnie, do ujednolicenia kolorystyki. |
| **RIFE / FILM** (open source) | Aktualnych wersji nie weryfikowano w tej sesji [?]. | RIFE jest szybki i darmowy (ComfyUI, Flowframes) i sprawdza się przy wolnym ruchu kamery. FILM lepiej radzi sobie z dużymi przesunięciami. Oba robią artefakty przy cząsteczkach (trociny) i cienkich elementach (łańcuch, gałązki). |
| **DaVinci Resolve Studio** | Nie weryfikowano cen w tej sesji [?]. | Deflicker, stabilizacja, gradacja kolorów (ACES lub wspólny LUT dla wszystkich scen) i eksport sekwencji obrazów. |

---

## 5. Rekomendowany pipeline [O]

### 5.1. Zasada nadrzędna dla scrollytellingu
Scroll w tył i w przód obnaża każde migotanie, dlatego:
1. **Preferowany jest wolny, jednostajny ruch kamery** (dolly, slider, wolny przelot drona), bez szybkich panoram i cięć.
2. **Mniej klatek na sekundę scrolla jest lepsze niż więcej słabych klatek.** Na stronę zwykle wystarcza 12–24 klatek na sekundę materiału. Z 10-sekundowego klipu 24 fps zostaje 120–240 klatek.
3. **Ciągłość między scenami uzyskuje się przez klatki kluczowe:** ostatnia klatka sceny N staje się pierwszą klatką sceny N+1 (first/last frame), albo dodaje się przejście maskujące (mgła, zbliżenie na fakturę ziemi lub kory, przelot przez liście).

### 5.2. Kroki pipeline'u

| # | Krok | Narzędzia (premium / budżet) | Kontrola jakości |
|---|---|---|---|
| 1 | **Bible wizualna**: paleta kolorów, pora dnia, odzież operatora, kolor maszyn, styl obiektywu, plansze referencyjne postaci i sprzętu | Nano Banana 2 / Kling 4.0 Image; Midjourney V8.1 do moodboardu | Akceptacja klienta (podpis) |
| 2 | **Klatki kluczowe (stills)**: po 2–3 na scenę (start, środek, koniec), równolegle w 16:9 i 9:16 | Nano Banana 2 z referencjami; FLUX.2 lokalnie z LoRA | Brak tekstu/logo, poprawne ręce, realistyczna maszyna |
| 3 | **Akceptacja art direction** | — | Sign-off przed generowaniem wideo, bo wideo to 80% kosztów |
| 4 | **Image-to-video z first/last frame** (keyframes) | **Premium:** Kling 4.0 (30 s, do 10 keyframes, 4K HDR), Seedance 2.5 jako druga opinia. **Budżet:** Gemini Omni 1.2 Flash (0,07 USD/s, 720p) lub Wan 3.0 lokalnie | Przegląd klatka po klatce w obie strony (ping-pong playback) |
| 5 | **Poprawki lokalne** (np. dziwna dłoń, deformacja łańcucha) | Runway Aleph 2.0 (edycja jednej klatki propagowana na cały klip) | — |
| 6 | **Upscaling** (jeśli źródło jest poniżej 4K) | Topaz Video Starlight / Runway | Test flicker na liściach i trawie |
| 7 | **Stabilizacja i deflicker** | DaVinci Resolve Studio (Deflicker, Stabilizer) | Scrubbing tam i z powrotem |
| 8 | **Interpolacja** (tylko jeśli trzeba, np. 24→48 fps dla płynności scrolla) | Topaz / Runway Enhance Frame Rate. Budżet: RIFE | **Nie interpolować ujęć z trocinami**: lepiej zostawić 24 fps |
| 9 | **Color grading**: wspólny LUT, dopasowanie scen do siebie | DaVinci Resolve | Porównanie ostatniej klatki sceny N z pierwszą klatką sceny N+1 |
| 10 | **Nałożenie logo i oznaczeń** | Resolve / After Effects | Logo nigdy z AI |
| 11 | **Eksport sekwencji klatek** (PNG/TIFF 16-bit jako master) | Resolve / ffmpeg | Archiwum masterów |
| 12 | **Kompresja na web**: AVIF (główny) i WebP (fallback). Desktop ok. 1920 px, mobile 9:16 ok. 1080×1920. Lazy-preload sekwencji | ffmpeg, avifenc, cwebp, Squoosh | Budżet wagi, np. ≤ 15–25 MB na scenę na desktopie i mniej na mobile [O] |

### 5.3. Wersje pionowe 9:16
- **Preferowana metoda [O]:** osobne generowanie w 9:16 z tych samych klatek kluczowych. Klatki kluczowe trzeba przygotować w 9:16 osobno (outpainting lub re-kompozycja w Nano Banana 2).
- **Alternatywa:** reframe z materiału 4K (crop) albo Luma Reframe, który zmienia proporcje kadru [F][11].
- Kropowanie 9:16 z 1080p 16:9 daje tylko ok. 608 px szerokości, co jest **niewystarczające**. Kropować można tylko z 4K.

### 5.4. Wariant budżetowy vs premium [O]

| | **Budżet** | **Premium** |
|---|---|---|
| Stills | Nano Banana 2 (Gemini), FLUX.2 lokalnie | Nano Banana 2 i Kling 4.0 Image, Midjourney V8.1 |
| Wideo | Gemini Omni 1.2 Flash (0,07 USD/s, 720p, potem upscale) [F][5] albo Kling Pro (37 USD/mies.) [F][16]; Wan 3.0 lokalnie, jeśli jest GPU 24 GB | Kling 4.0 Premier/Ultra (natywne 4K HDR, 30 s) i Runway Max (Aleph 2.0, dostęp do Seedance/Wan/Hailuo) |
| Upscale | Topaz Video Personal (299 USD/rok) [F][21] | Topaz Video Pro (699 USD/rok) [F][21] |
| Interpolacja | RIFE (darmowy) | Topaz / Runway Enhance Frame Rate |
| Grading | DaVinci Resolve (wersja darmowa) | DaVinci Resolve Studio |
| Materiał realny | zdjęcia z realizacji klienta (smartfon/dron klienta) | profesjonalny operator drona i operator kamery na 1–2 dni |

### 5.5. Koszty orientacyjne (szacunek [O] na bazie cen [F])
Założenia: 6 scen po ok. 10–15 s materiału finalnego, w 2 formatach, czyli ok. 150 s finalnego materiału. Na każdą udaną sekundę przypada 5–8 sekund generacji (odrzuty, warianty), co daje **ok. 750–1200 s generacji**.
- **Gemini Omni 1.2 Flash:** 0,07 USD/s × 1200 s ≈ **85 USD** plus nieznany koszt upscalingu [F][5][?].
- **Runway Gen-4.5:** 0,10–0,23 USD/s × 1200 s ≈ **120–280 USD** [F][17].
- **Kling (stawki Video 3.0):** 12 kredytów/s w 1080p z audio, a bez audio mniej. Plan Premier (8 000 kredytów, 92 USD/mies.) daje ok. 660–1000 s w 1080p. **Stawki dla 4.0 i 4K nie są znane**, prawdopodobnie są wyższe [F][16][?].
- **Topaz:** 299–699 USD/rok [F][21].
- **Suma narzędzi:** wariant budżetowy ok. **150–400 USD** (1–2 miesiące subskrypcji), wariant premium ok. **600–1500 USD**. Do tego dochodzi praca (najwięcej kosztuje czas na selekcję i poprawki) oraz ewentualny dron i operator według lokalnej wyceny [?].

---

## 6. Etyka, zaufanie i AI Act

### 6.1. Co obowiązuje (fakty, źródło [14], uzupełnienie [22][23])
- Od **2 sierpnia 2026** obowiązuje art. 50 AI Act. **Dostawcy (providers)** systemów generujących obraz, wideo, audio lub tekst muszą oznaczać wyniki w formacie **czytelnym maszynowo i wykrywalnym** (np. SynthID, C2PA) [F][14].
- **Podmioty stosujące (deployers)** muszą ujawniać deepfake'i, czyli treści przedstawiające **realne osoby, miejsca lub wydarzenia** [F][14].
- Dostawcy systemów generatywnych wprowadzonych na rynek **przed 2.08.2026** mają czas na wdrożenie oznaczania **do 2 grudnia 2026** [F][14].
- **Kary** za naruszenia art. 50 sięgają do 15 mln EUR lub 3% światowego obrotu [F][14].
- Wytyczne Komisji Europejskiej w sprawie obowiązków przejrzystości przyjęto 20.07.2026 [F][14]. Kodeks praktyk dotyczący oznaczania treści był omawiany w czerwcu 2026 [22]; jego ostatecznego statusu nie zweryfikowano [?].
- Rozporządzenie AI Omnibus (UE 2026/1744, w mocy od 27.07.2026) **nie przesunęło** terminu art. 50 [F][14].

### 6.2. Wnioski dla projektu [O] (to nie jest porada prawna; zalecana konsultacja z prawnikiem)
- **Zakaz:** nie wolno przedstawiać materiału AI jako „naszej realizacji”, „naszego parku” czy „naszego zespołu”. To wprowadzałoby klienta w błąd i mogłoby naruszać przepisy o nieuczciwych praktykach rynkowych, niezależnie od AI Act.
- **Oznaczenie na stronie:** krótka, widoczna informacja przy sekcjach z AI, np. „Wizualizacje poglądowe wygenerowane z użyciem AI”, oraz wpis w stopce lub zakładce „O materiałach”.
- **Zachowanie znaków wodnych:** nie usuwać SynthID ani metadanych C2PA tam, gdzie to możliwe. Kompresja do AVIF/WebP zwykle usuwa metadane C2PA, więc warto rozważyć osadzenie manifestu C2PA na poziomie strony lub pliku [?].
- **Portfolio i realizacje** muszą pochodzić wyłącznie z prawdziwych zdjęć i nagrań, z datą i lokalizacją.

### 6.3. Które sceny powinny być prawdziwe, a nie AI [O]

| Scena | AI? | Uzasadnienie |
|---|---|---|
| Ciemny las we mgle z promieniami światła | ✔ AI w porządku | Atmosfera i symbolika, bez twierdzenia o faktach |
| Zbliżenie pilarki i trocin | ⚠ AI możliwe, ale ryzykowne | Fizyka trocin i łańcucha. Rozważyć **prawdziwe nagranie slow-motion** (kamera 120 fps), które da lepszy efekt |
| Koparki, niwelacja, plan placu robót | ⚠ AI tylko jako ilustracja | Jeśli sugeruje park maszynowy firmy, to musi być prawdziwe |
| Budowa ścieżek parku | ⚠ jak wyżej | — |
| Nasadzenia, detale liści i traw | ✔ AI w porządku | Detal ogólny |
| **Gotowy park z drona** | ✖ **powinien być prawdziwy** | To dowód kompetencji. Należy pokazać prawdziwą realizację firmy, a AI co najwyżej jako podpisaną wizualizację koncepcyjną |
| Operator (twarz) | ⚠ | Nie należy sugerować, że to pracownik firmy. Lepiej ująć go od tyłu, w kasku z przyłbicą, bez twarzy |

**Wymogi BHP w obrazie [O]:** operator pilarki musi mieć kask z przyłbicą i ochronnikami słuchu, spodnie antyprzecięciowe i rękawice. AI często pomija środki ochrony, a firma z tej branży straci wiarygodność, jeśli je pominie.

---

## 7. Szablon promptu: zbliżenie pilarki (format uniwersalny) [O]

```
[SHOT TYPE]      Extreme close-up, macro, slow motion feel
[SUBJECT]        Chainsaw guide bar and moving chain cutting into a thick oak log;
                 operator's gloved hands (orange/black protective gloves) at frame edge,
                 no face visible
[ACTION]         The chain moves steadily in one consistent direction along the bar;
                 the bar sinks slowly and evenly into the wood; fine pale sawdust and
                 small wood chips eject toward the camera in a continuous, consistent stream
[ENVIRONMENT]    Overcast forest clearing, wet bark, light mist in background bokeh
[CAMERA]         Locked-off or ultra-slow dolly-in (2–3 cm/s), 100mm macro lens look,
                 shallow depth of field, focus locked on the cutting point,
                 no shake, no zoom, no cuts
[LIGHT]          Soft diffuse daylight from top-left, warm rim light catching flying sawdust,
                 subtle volumetric haze
[STYLE / GRADE]  Photorealistic, cinematic, natural film grain, muted greens and warm wood
                 tones, consistent with brand LUT (refer to style reference)
[CONSISTENCY]    Same chainsaw model, bar length and colour as reference images 1–2;
                 same gloves as reference image 3
[CONTINUITY]     First frame = keyframe_A.png (bar touching bark);
                 last frame = keyframe_B.png (bar half-way into log)
[FORMAT]         16:9 (and separate 9:16 version from vertical keyframes), 24 fps,
                 highest available resolution, duration 8–10 s
[NEGATIVE]       no text, no logos, no brand names, no extra fingers, no chain reversing,
                 no bending bar, no flickering particles, no morphing wood,
                 no sudden camera moves, no face
[SAFETY]         Operator wears full PPE (chainsaw protective gloves, chaps, helmet with visor)
```

**Wskazówki [O]:**
- Generować 4–6 wariantów, a wybór robić przy przewijaniu w obie strony (ping-pong).
- Jeśli trociny „pływają”, lepiej zmniejszyć ich ilość w prompcie („light sawdust”) i dodać prawdziwe cząstki jako element compositingu (stock lub nagranie na czarnym tle).
- **Rozważyć hybrydę:** prawdziwe nagranie slow-motion pilarki plus AI do tła, mgły i światła.

---

## 8. Główne ryzyka [O]
1. **Migotanie i niespójność czasowa** przy scrollu w obie strony, szczególnie w liściach, trawie i trocinach. Środki zaradcze: wolna kamera, deflicker, ostrożna interpolacja i ewentualnie prawdziwy materiał.
2. **Ryzyko prawne i reputacyjne:** materiał AI pomylony z realizacją firmy, obowiązki z art. 50 AI Act, niepewny status praw autorskich do Seedance 2.5 [F][8]. Środki zaradcze: oznaczenia, prawdziwe portfolio, wybór narzędzi z jasną licencją komercyjną.
3. **Niestabilność rynku:** Sora zniknęła w ciągu pół roku [F][1], a Google wycofuje modele preview z kilkutygodniowym wyprzedzeniem [F][4]. Środki zaradcze: archiwizować mastery (PNG/TIFF/EXR), prompty i klatki kluczowe, nie wiązać projektu z jednym API i robić eksport od razu po akceptacji.

---

## 9. Lista kontrolna przed zakupem
- [ ] Sprawdzić aktualny cennik Kling (stawki kredytowe dla 4.0 i 4K) na kling.ai
- [ ] Sprawdzić ToS Kling, Runway i Google pod kątem praw komercyjnych i licencjobiorcy (agencja czy klient)
- [ ] Zweryfikować licencję Wan 3.0 na oficjalnym Hugging Face Wan-AI
- [ ] Sprawdzić fps natywne wybranych modeli (brak danych w źródłach)
- [ ] Sprawdzić, czy próg licencji Topaz Personal (przychód <1 mln USD) dotyczy wykonawcy
- [ ] Skonsultować z prawnikiem treść oznaczeń AI na stronie

---

## Źródła
1. CBS News, „OpenAI pulls the plug on its Sora AI video app”: https://www.cbsnews.com/news/sora-ai-openai-discontinues
2. Bloomberg (24.03.2026), „OpenAI Discontinues Support for Sora, Winds Down Disney Deal”: https://www.bloomberg.com/news/articles/2026-03-24/openai-plans-to-discontinue-support-for-sora-ai-video-generator
3. Neowin, „OpenAI to shut down Sora app and APIs”: https://www.neowin.net/amp/openai-to-shut-down-sora-app-and-apis-as-it-shifts-focus-to-coding-ai/ ; PetaPixel (24.03.2026): https://petapixel.com/2026/03/24/openai-kills-sora-and-loses-disneys-1b-investment/
4. Oakgen, „Is There a Veo 4? Release Status and What Google Shipped Instead (2026)” (stan na 25.10.2026): https://oakgen.ai/blog/veo-4-first-look-whats-new ; Google Cloud Veo 3.1 docs: https://docs.cloud.google.com/vertex-ai/generative-ai/docs/models/veo/3-1-generate ; dev.to, „Google I/O 2026 recap: no Veo 4…”: https://dev.to/genra_ai/google-io-2026-recap-no-veo-4-but-gemini-omni-and-spark-just-made-the-agent-layer-official-7jg
5. Google Blog (5.11.2026), „Gemini Omni 1.2 Flash: Fast and cost-effective with longer clips”: https://blog.google/innovation-and-ai/technology/developers-tools/introducing-gemini-omni-1-2-flash/
6. Magica, „Kuaishou launches Kling 4.0 globally for professional video”: https://magica.com/news/kuaishou-kling-4-global-launch-professional-video
7. Kling AI Blog, „Kling 4.0 vs 3.0”: https://kling.ai/blog/kling-4-vs-3
8. The Next Web, „ByteDance unveils Seedance 2.5…”: https://thenextweb.com/news/bytedance-seedance-2-5-ai-video-4k-30-seconds ; ByteDance Seed blog: https://seed.bytedance.com/en/blog/one-take-creation-flexible-referencing-introducing-seedance-2-5
9. Runway, „Introducing Aleph 2.0 and Edit Studio”: https://runway.com/news/introducing-aleph-2-and-edit-studio ; Runway Gen-4.5: https://runwayml.com/research/introducing-runway-gen-4.5
10. Runway Changelog: https://runway.com/changelog
11. Luma AI, „Introducing Ray3.2”: https://lumalabs.ai/news/introducing-ray-3-2
12. wan27.org (serwis niezależny, niepowiązany z Alibaba), „Is Wan 3.0 Open Source?”: https://wan27.org/blog/wan-3-open-source
13. MiniMax, „MiniMax H3”: https://minimax.io/blog/minimax-h3 ; eWeek: https://www.eweek.com/news/minimax-h3-2k-ai-video-open-weights/ (zweryfikowano tylko nagłówki)
14. Goodwin Law (08.2026), „Not Delayed, Not Deferred: EU AI Act Transparency Obligations Are Now in Force”: https://www.goodwinlaw.com/en/insights/publications/2026/08/alerts-technology-dpc-eu-ai-act-transparency-obligations-now-in-force
15. Higgsfield, „Cinema Studio 4.0”: https://higgsfield.ai/blog/cinema-studio-4-0
16. eesel.ai, „Kling AI pricing (2026)” (edycja 29.11.2026): https://www.eesel.ai/en/blog/kling-ai-pricing
17. eesel.ai, „Runway AI pricing in 2026” (08.2026): https://www.eesel.ai/en/blog/runway-ai-pricing ; oficjalny cennik: https://runwayml.com/pricing
18. Midjourney Docs, „Models”: https://docs.midjourney.com/docs/models ; oracore.dev (tylko nagłówek): https://oracore.dev/en/news/midjourney-v8-2k-video-10-dollar-month-en
19. Google Blog, „Nano Banana 2”: https://blog.google/innovation-and-ai/technology/ai/nano-banana-2/ ; TechCrunch (26.02.2026): https://techcrunch.com/2026/02/26/google-launches-nano-banana-2-model-with-faster-image-generation/
20. BFL, „FLUX.2”: https://bfl.ai/blog/flux-2 ; VentureBeat (FLUX 3 Klein, tylko nagłówek): https://venturebeat.com/technology/black-forest-labs-opens-flux-3-image-klein-weights-with-free-commercial-use-limited-to-smaller-businesses
21. Magic Hour, „Topaz Video pricing” (ceny sprawdzane do 29.11.2026): https://magichour.ai/blog/topaz-video-ai-pricing
22. Addleshaw Goddard (18.06.2026), „EU AI Act code of practice: marking and labelling AI-generated content”: https://www.addleshawgoddard.com/en/insights/insights-briefings/2026/technology/eu-ai-act-code-practice-marking-labelling-ai-generated-content/
23. Morgan Lewis (08.2026), „EU AI Act's transparency rules: what went into effect on 2 August”: https://www.morganlewis.com/blogs/sourcingatmorganlewis/2026/08/eu-ai-acts-transparency-rules-what-went-into-effect-on-2-august
