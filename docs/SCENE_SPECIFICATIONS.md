# SCENE_SPECIFICATIONS

Status: v1 (E5.1, do akceptacji użytkownika) · 2026-12-01 · Właściciel: AGENT 02
Podstawa: `STORYBOARD.md`, `CREATIVE_DIRECTION.md`, `MOBILE_ART_DIRECTION.md`, `SCROLL_TIMELINE.md`, `IMAGE_SEQUENCE_ENGINE.md` §1, `DEEP_RESEARCH_AI_TOOLS.md` §2–§6.
Powiązane: prompty → `AI_GENERATION_PROMPTS.md`, rejestr plików → `ASSET_MANIFEST.md`, archiwum → `/assets-src/README.md`.

Oznaczenia: **[W]** do weryfikacji (fakt, którego nie sprawdziłem w źródle) · **[DO POTWIERDZENIA: …]** dane od Wojtka/użytkownika · **AI / REAL / HYB** jak w STORYBOARD.

---

## 0. Parametry wspólne

### 0.1 Liczby klatek (propozycja, patrz INTEGRATION_LOG 2026-12-01 · AGENT 02)
`SCROLL_TIMELINE.md` podaje różne liczby desktop/mobile (np. 72/48), a silnik wymaga **tej samej liczby w obu wariantach** (`build-manifest` przerywa build). Proponuję jedną liczbę N na akt, pomiędzy dotychczasowymi wartościami:

| Akt | id (manifest) | SCROLL_TIMELINE d/m | **N (d = m)** | Szacunek wagi d / m* |
|---|---|---|---|---|
| 01 Las | `01-forest` | 72 / 48 | **60** | 4,2 / 2,1 MB |
| 02 Cięcie | `02-cut` | 90 / 60 | **75** | 5,3 / 2,6 MB |
| 03 Ziemia | `03-earth` | 80 / 54 | **66** | 4,6 / 2,3 MB |
| 04 Budowa | `04-build` | 72 / 48 | **60** | 4,2 / 2,1 MB |
| 05 Zieleń | `05-green` | 72 / 48 | **60** | 4,2 / 2,1 MB |
| 06 Park | `06-park` | 90 / 60 | **75** | 5,3 / 2,6 MB |
| 07 Kontakt | `07-contact` | 1–20 | **1** (MVP; opcja 20) | 0,15 / 0,1 MB |
| **Razem** | | | **397** | **~28 / ~14 MB** |

\* Szacunek **[S]** przy średniej 70 KB/klatkę desktop (1600×900) i 35 KB mobile (720×1280), WebP q≈72–75. Budżet TECHNICAL_ARCHITECTURE §9: ~35 / ~13 MB. Do zmierzenia na akcie 01 (E5.3). N to tylko parametr ekstrakcji z mastera, więc zmiana później = ponowna ekstrakcja, bez nowego generowania.

### 0.2 Formaty
| | Desktop (16:9) | Mobile (9:16) |
|---|---|---|
| Klatka docelowa | 1600×900 | 720×1280 |
| Master minimalny | 1920×1080 (lepiej 3840×2160) | 1080×1920 |
| Klatka kluczowa (still) | ≥ 2560×1440 | ≥ 1440×2560 |
| Klip źródłowy | 24 fps, 5–10 s na segment | jw. |
| Kompozycja | osobna | **osobna** (nie crop z 16:9; wyjątek: crop z mastera 4K, gdy kompozycja się broni) |

### 0.3 Obszary bezpieczne (cover-fit w silniku)
- **Mobile 9:16 na telefonie ~19,5:9:** widać ~82% szerokości → **wszystko ważne w x 0,10–0,90.**
- **Mobile 9:16 na tablecie w pionie (3:4):** wariant mobile, widać ~75% wysokości → **wszystko ważne w y 0,125–0,875.** (Nowa obserwacja, wpis w INTEGRATION_LOG.)
- **Desktop 16:9 na ekranie 4:3 (iPad poziomo) / 16:10:** widać ~75% / ~90% szerokości → **obiekt główny w x 0,125–0,875**, horyzont i krawędzie mogą wypaść.
- **Ultrawide 21:9:** widać ~76% wysokości → obiekt główny w y 0,12–0,88.
- `focal` jest jeden na akt i wariant — obiekt ruchomy musi przez cały akt mieścić się w obszarze bezpiecznym, focal ustawiamy na środek jego trajektorii.

### 0.4 Okna tekstu (z CREATIVE_DIRECTION §4 i MOBILE_ART_DIRECTION)
- Desktop: tekst w strefie **lewy dół** (x 0,05–0,48, y 0,55–0,92), **lewy środek** (x 0,05–0,48, y 0,28–0,75) albo **centrum** (tylko 01 i 06). W tej strefie obraz ma być spokojny: niski kontrast, brak jasnych punktów, brak obiektu głównego. Obiekt główny zwykle w prawej części (x 0,55–0,80).
- Mobile: tekst w **dolnych ~40%** (y 0,60–1,0) na scrimie `forest-950` 0→70%. Obiekt główny w górnych 55%. Wyjątek: akt 07 (patrz niżej).
- Kontrola: w klatkach z okna tekstu luminancja strefy tekstu ≤ ~35% (przed scrimem) i brak krawędzi wysokokontrastowych.

### 0.5 Klatki kluczowe, szwy, segmenty
- `K0…Kn` = klatki kluczowe aktu (stills). `K0` = pierwsza klatka, `Kn` = ostatnia.
- **Szew** `S{N}{N+1}` = jedna i ta sama klatka: ostatnia aktu N i pierwsza aktu N+1, osobno 16:9 i 9:16. Przechowywana raz w `/assets-src/_seams/`.
- `V1…Vn` = segmenty image-to-video między kolejnymi K (first frame = K(i−1), last frame = K(i)).
- **Domknięcie szwu w postprodukcji:** generator rzadko trafia dokładnie w last frame. Ostatnie 4–6 klatek segmentu kończącego akt rozpuszczamy (cross-dissolve) do stilla szwu, a pierwsze 4–6 klatek aktu N+1 startują z niego. Wynik: klatka `N-1` aktu N == klatka `0000` aktu N+1 (różnica tylko z kompresji).
- **Ciągłość prędkości:** segmenty retimujemy (speed ramp) tak, żeby przesunięcie kamery na klatkę na granicy segmentów było podobne. Bez szarpnięć przy scrollu.
- **Mapa klatek** w każdym akcie przypisuje K do indeksu klatki (0…N−1) i pokazuje, gdzie są okna tekstu (indeks = postęp × (N−1)).

### 0.6 Ruch kamery — zasady globalne
Jedno „ujęcie”: bez cięć, bez zoomu optycznego (zmiana planu = dolly / crane / dron), bez drgań z ręki, bez szybkich panoram, bez holenderskiego kąta. Prędkości wolne i jednostajne. Ogniskowe podane jako ekwiwalent pełnej klatki. Pion (9:16) — preferowane ruchy pionowe i najazdy (MOBILE_ART_DIRECTION).

---

## 1. Bible wizualna

### 1.1 Czas i miejsce
- **Pora roku: późna wiosna (koniec maja)** — pełne, świeże liście, soczysta zieleń. Status: robocza, **do akceptacji użytkownika**. ⚠ **[W]** W Polsce wycinka w okresie lęgowym ptaków (zwykle 1.03–15.10) wymaga sprawdzenia braku gniazd; branżowy odbiorca może to zauważyć. Dlatego drzewo w akcie 02 to **obumarły świerk (posusz)**, czyli cięcie sanitarne. Alternatywa do decyzji: wczesna jesień (wycinka bez tego problemu, nasadzenia jesienne typowe, ale park w finale mniej „wiosenny”).
- **Miejsce:** polska nizina, teren lekko pofalowany. Jedno miejsce przez całą historię: las → polana na skraju lasu → sąsiadujący teren inwestycji → ten sam teren jako park. **Ściana lasu na horyzoncie po lewej stronie kadru** jest kotwicą ciągłości w aktach 03–07.
- Żadnych rozpoznawalnych miejsc, budynków, tablic, nazw ulic.

### 1.2 Roślinność
| Gdzie | Gatunki |
|---|---|
| Las (01–02) | sosna zwyczajna, świerk pospolity, brzoza brodawkowata, buk zwyczajny, dąb szypułkowy; podszyt: paprocie, mech, borówka |
| Drzewo cięte (02) | obumarły świerk (szara, łuszcząca się kora, brak igieł w koronie) — jasne drewno, jasne trociny |
| Nasadzenia (05) | **lipa drobnolistna** (drzewo alejowe, ~3–3,5 m, balot w jucie i siatce, 3 paliki z wiązaniem jutowym) |
| Park (06–07) | dojrzałe lipy wzdłuż ścieżek, pojedyncze dęby i brzozy, trawnik, rabaty bylin z trawami ozdobnymi (stonowane kolory) |
| Unikać | palmy, egzotyka, jesienne kolory liści (przy wiośnie), śnieg, góry, cyprysy, tuje jako akcent |

### 1.3 Teren i materiały
- Grunt: brunatna gleba piaszczysto-gliniasta, koleiny gąsienic, kruszywo jasnobeżowe.
- **Ścieżka (04–07):** nawierzchnia mineralna z jasnobeżowego kruszywa, szer. ~2,5 m, łagodny łuk, **obrzeża stalowe** zlicowane z nawierzchnią. Ta sama geometria łuku w 04, 06, 07.
- **Mała architektura (06–07):** ławka z drewnianych listew na czarnej stalowej ramie; smukła czarna latarnia parkowa, ciepłe światło 2700 K. Bez tabliczek i napisów.

### 1.4 Ludzie i BHP
- **Twarzy nigdy nie pokazujemy:** operator od tyłu / 3/4 od tyłu, przyłbica opuszczona, głowa poza kadrem albo w głębokim cieniu. Ludzie w parku (06) mali, daleko, bez zbliżeń, bez dzieci na pierwszym planie. Nikt nie udaje Wojtka ani pracownika firmy.
- **Strój ekipy (stały 02–05):** oliwkowa kurtka robocza z pomarańczowymi odblaskowymi panelami na barkach i rękawach; spodnie szaro-oliwkowe (w 02 antyprzecięciowe z pomarańczowymi wstawkami); brązowe skórzane buty ochronne; rękawice szaro-pomarańczowe. Bez napisów i logo.
- **Akt 02 (pilarka) [W — potwierdzić z Wojtkiem/arborystą]:** kask leśny pomarańczowy z siatkową przyłbicą i ochronnikami słuchu, spodnie i buty z ochroną przed przecięciem, rękawice, pilarka trzymana oburącz, cięcie poniżej wysokości barków, nikt inny w strefie zagrożenia (≥ 2 wysokości drzewa), poprawna technika (podcięcie kierunkowe + rzaz ścinający).
- **Akty 03–04 (maszyny):** operator koparki w kabinie (niewidoczna twarz); ludzie na placu w kaskach i kamizelkach/kurtkach odblaskowych; **nikt w zasięgu ramienia koparki** ani za wywrotką.
- **Akt 05:** rękawice robocze; w zbliżeniach tylko dłonie i przedramiona.

### 1.5 Sprzęt (bez marek)
| Obiekt | Wygląd (stały) | Unikać |
|---|---|---|
| Pilarka | korpus grafitowo-szary, matowa czarna prowadnica ~45 cm, stalowy łańcuch, bez naklejek | połączenie pomarańcz+biel i pomarańcz+szary (kojarzone z markami), napisy |
| Koparka | gąsienicowa ~20 t, nadwozie **ciepła jasna szarość / złamana biel**, podwozie i rama kabiny ciemnoszare, jedno ramię, łyżka z zębami, kurz i zużycie | żółto-czarne malowanie, pasy, napisy, liczba siłowników zmienna w czasie |
| Wywrotka | 3-osiowa, kabina złamana biel, skrzynia ciemnoszara | amerykański typ ciężarówki, napisy na drzwiach |

Jeżeli Wojtek ma własne maszyny i można je nagrać (OPEN_QUESTIONS C2, E3), akt 03 robimy jako REAL, a nie AI „w kolorach firmy” — AI nie może udawać parku maszynowego firmy.

### 1.6 Światło przez akty (czas symboliczny, słońce zawsze z lewej strony kadru)
| Akt | Wysokość słońca | Kierunek | Temp. (WB / grading) | Charakter |
|---|---|---|---|---|
| 01 | 0–3° (tuż przed / przy wschodzie) | lewo, za lasem; promienie z lewej-góry | ~4300–4500 K, cyjan w cieniach; promień ~3200 K | mgła, niski kontrast |
| 02 | ~8–10° | lewo, boczne, twarde | ~5000 K neutralnie, ciepłe drewno | wysoki kontrast |
| 03 | ~15–20° | lewo-tył (kontra), pył świeci | ~5200 K | średni kontrast |
| 04 | ~30–35° | lewo; w top-down cienie w prawo | ~5200–5400 K | porządek |
| 05 | ~35° | lewo-tył, kontra przez liście | ~5600 K + ciepły grading („złoty” charakter z gradingu, nie z pory dnia) | miękko |
| 06 | ~45–50° | lewo-góra, obrót drona ≤ 25°, by słońce zostało po lewej | pełny ciepły dzień | zbalansowany |
| 07 | pod horyzontem (zmierzch) | jaśniejsze niebo z lewej, latarnia 2700 K | chłodne niebo + ciepłe punkty | spokój |

Uwaga interpretacyjna: STORYBOARD daje „złotą godzinę” w 05 przed „pełnym dniem” w 06. Traktuję to jako narrację barwną (rosnące ciepło), a fizyczna wysokość słońca rośnie monotonicznie 01→06, żeby nie było skoku cieni na szwach.

### 1.7 Paleta / grading (cele orientacyjne, sRGB; wspólny LUT bazowy + korekta per akt)
| Akt | Cienie | Średnie | Światła | Akcent |
|---|---|---|---|---|
| 01 | `#0E1A1A` | `#3E5250` | `#C9D3CC` | promień `#E3B47A` |
| 02 | `#15130F` | `#5A5040` | `#D9CDB4` | drewno `#C89A62` |
| 03 | `#1E1912` | `#6B5338` | `#D7CDB8` | pył `#B79A72` |
| 04 | `#2A2620` | `#7A6248` | `#DCD3C2` | kruszywo `#B8AD98` |
| 05 | `#1F1A12` | `#4F6230` | `#E8DDB8` | światło `#E8C27A` |
| 06 | `#1B2414` | `#5F7F36` | `#E6E8DD` | ścieżka `#C9BBA0` |
| 07 | `#10151A` | `#2A3340` | `#C08A5A` (niebo) | latarnia `#F0B66A` |

Zasada: ciepły akcent tylko jeden na kadr (spójnie z `ember-500`). Nasycenie rośnie 01→06. Grain filmowy wspólny dla wszystkich aktów (ten sam rozmiar i siła).

### 1.8 Obiekty ciągłości (checklista na szwach)
| ID | Obiekt | Akty |
|---|---|---|
| C-OP | strój operatora/ekipy (1.4) | 01 (sylwetka) → 05 |
| C-SAW | pilarka (1.5) | 01 (sylwetka) → 02 |
| C-TREE | obumarły świerk na skraju polany | 01 → 02 |
| C-EXC / C-TRK | koparka / wywrotka (1.5) | 03 → 04 (w tle) |
| C-FOREST | ściana lasu po lewej na horyzoncie | 03 → 07 |
| C-PATH | ścieżka mineralna z obrzeżem stalowym, ten sam łuk | 03 (wytyczona) → 07 |
| C-LIME | lipy (sadzonki w 05, dojrzałe w 06–07) | 05 → 07 |
| C-SUN | słońce z lewej, cienie w prawo | 01 → 06 |

---

## 2. Tabela zbiorcza

| Akt | N | Produkcja | `isAI` | focal desktop | focal mobile | `fallbackColor`* | Poster | Szew wyjściowy |
|---|---|---|---|---|---|---|---|---|
| 01-forest | 60 | AI | true | 0,60 / 0,45 | 0,50 / 0,40 | `#121C1A` | klatka 0000 (LCP) | S12 — ciągły ruch do polany |
| 02-cut | 75 | HYB | true** | 0,62 / 0,50 | 0,50 / 0,40 | `#1B2622` | K1 (operator, plan średni) | S23 — chmura trocin/pyłu |
| 03-earth | 66 | AI lub REAL | true / false | 0,60 / 0,45 | 0,50 / 0,38 | `#5E4C38` | K2 (szeroki plac) | S34 — top-down |
| 04-build | 60 | AI lub HYB | true | 0,58 / 0,45 | 0,50 / 0,40 | `#6A5B47` | K2 (ścieżka) | S45 — dłonie przy sadzonce |
| 05-green | 60 | AI lub REAL | true / false | 0,60 / 0,50 | 0,50 / 0,40 | `#3A3024` | K1 (dłonie, sadzonka) | S56 — liście w nieostrości |
| 06-park | 75 | **REAL preferowane**, AI fallback | false / true | 0,50 / 0,50 | 0,50 / 0,45 | `#2E3A22` | K3 (szeroki park; też OG) | wyciemnienie w HTML |
| 07-contact | 1 | AI lub REAL | true / false | 0,68 / 0,55 | 0,50 / 0,62 | `#161B22` | klatka 0000 | — |

\* Kolor proponowany; po wygenerowaniu zastąpić dominantą klatki 0000 (AGENT 03 prośba 1).
\** Jeśli cały akt 02 będzie REAL (łącznie z sylwetką z aktu 01 — niemożliwe, bo 01 jest AI), szew S12 pozostaje AI → `isAI: true`. Dla aktów REAL szwy też kręcimy REAL (inaczej podpis „Wizualizacja” trafiłby na prawdziwą realizację).

Szkice `act.json` dla każdego aktu: `/assets-src/{act}/act.json` (kopiowane do `public/seq/{act}/act.json` w E5.3).

---

## 3. Akty

### AKT 01 — LAS (hero) · `01-forest` · N = 60 · AI

**Cel narracyjny:** pierwsze 2 sekundy: cisza, skala, natura przed pracą. Obraz ma być piękny jako statyczny poster (LCP) i nie konkurować z hasłem.

**Mapa klatek**
| Indeks | Zdarzenie |
|---|---|
| 0 | K0 — poster/LCP |
| 0–23 | okno hero (0–40%) |
| 24–32 | hero gaśnie (40–55%) |
| 30 | K1 (opcjonalny, środek — kontrola dryfu) |
| 59 | K2 = **S12** |

**Kamera:** dolly-in ~3 m w głąb lasu (desktop), wysokość 1,6 m, tilt 0°, 35 mm, przysłona wizualnie f/2.8–4 (głębia średnia), prędkość stała ~0,3 m/s (segment 10 s). Mgła płynie powoli w prawo.
**Mobile:** wolny najazd + delikatny tilt-up 0→5° (pion wzdłuż pnia), 28–32 mm.

**Kadr 16:9**
- K0: gęsty las mieszany, pnie sosen i buków jako pionowy rytm; mgła przy ziemi do ~1 m; promienie z lewej-góry padają na ściółkę w x ~0,55–0,75. Lewa połowa: ciemne pnie i mgła (spokojna strefa na hero).
- K2 / S12: kamera wychodzi na skraj **polany**; w x ~0,62, w odległości ~15 m, **sylwetka operatora od tyłu** (C-OP, kask) przy obumarłym świerku (C-TREE); pilarka w dłoni opuszczona. Promień światła z lewej muska polanę.

**Kadr 9:16**
- K0: wysoki pień w x ~0,55 wzdłuż kadru, promień z góry-lewej, mgła w dolnych 40% (strefa tekstu).
- K2 / S12: polana w pionie, operator **bliżej niż w desktopie** (~8 m; sylwetka do ~25% wysokości kadru) w x 0,5, y ~0,40–0,55 — bo mobile akt 02 zaczyna od planu bliskiego.

**Światło / grading:** 1.6 i 1.7 wiersz 01. Jedyny ciepły punkt = promień.
**Okna tekstu:** desktop lewy środek (x 0,05–0,48, y 0,28–0,78) — tylko ciemne pnie i mgła; mobile y 0,58–1,0 — mgła.
**W kadrze / unikać:** ścieżki leśne z oznakowaniem, ambony myśliwskie, śmieci, zwierzęta (zbędny akcent), dodatkowi ludzie, pulsująca mgła, „bajkowe” świetliki.
**Szew:** S12 — kontynuacja tego samego ruchu (bez zasłony) w akt 02.
**QA aktu:** poster ostry i czytelny bez animacji; brak migotania gęstości mgły przy scrollu tam i z powrotem; promienie stabilne w kierunku; sylwetka bez twarzy, z kaskiem; waga klatki 0000 ≤ 180 KB desktop / ≤ 120 KB mobile.

---

### AKT 02 — CIĘCIE · `02-cut` · N = 75 · HYB

**Cel narracyjny:** kompetencja i bezpieczeństwo. Moment siły i precyzji. Kulminacja: trociny w kontrze.

**Mapa klatek**
| Indeks | Zdarzenie |
|---|---|
| 0 | K0 = S12 |
| 7–33 | tekst (a) „WYCINKA I PIELĘGNACJA DRZEW” (10–45%) |
| 30 | K1 — plan średni |
| 41–63 | tekst (b) precyzja/bezpieczeństwo (55–85%) |
| 60 | K2 — detal prowadnicy w drewnie |
| 65–74 | zasłona trocin (88–100%) |
| 74 | K3 = **S23** |

**Segmenty:** V1 K0→K1 (8 s, dolly-in ~12 m → 3 m, 35 mm), V2 K1→K2 (8 s, dalszy najazd na punkt cięcia, wizualnie 35 → 85–100 mm macro; w praktyce dolly do ~40 cm), V3 K2→K3 (3–4 s, trociny wylatują ku kamerze i wypełniają kadr).
**Wysokość kamery:** 1,4 m → 0,9 m (wysokość cięcia). Prędkość malejąca (ease-out na detalu).

**Kadr 16:9**
- K1: operator 3/4 od tyłu w x ~0,65, cały od kolan w górę; pilarka oburącz w podcięciu kierunkowym przy pniu; lewa część kadru: polana i las w mgle (strefa tekstu lewy dół).
- K2: detal: prowadnica wchodzi w jasne drewno w x ~0,6–0,7; rękawice na krawędzi kadru; trociny w kontrze, ciepłe refleksy; tło rozmyte. Lewy środek spokojny (bokeh lasu).
- K3 / S23: kadr wypełniony ciepłą chmurą drobnych cząstek w kontrze (jasna, ziarnista mgła cząstek, brak wyraźnych wiórów) — plansza neutralna, czytelna zarówno jako trociny, jak i pył ziemi.

**Kadr 9:16**
- K0 = S12 mobile. K1: od razu plan bliski — ręce na pilarce + fragment pnia, wyśrodkowane, y 0,25–0,55. K2: detal łańcucha w drewnie, prowadnica pionowo/ukośnie w środku, trociny lecą w dół kadru. K3: S23 mobile.

**Światło / grading:** boczne twarde z lewej, drewno ciepłe; 1.7 wiersz 02.
**Okna tekstu:** desktop (a) lewy dół, (b) lewy środek; mobile dolne 40% (trociny w dolnej części K2 przyciemnione scrimem — nie mogą być najjaśniejszym punktem w strefie tekstu).
**W kadrze / unikać:** pełne środki ochrony (1.4); **żadnych logo** na pilarce i odzieży; brak drugiej osoby; łańcuch nie zmienia kierunku, prowadnica się nie wygina, liczba palców stała; nie ciąć „od góry nad głową”.
**Produkcja:** detal V2 + trociny V3 najlepiej **REAL slow-motion 120+ fps** na sprzęcie Wojtka (OPEN_QUESTIONS E3; logo jego sprzętu zakleić lub retusz, chyba że to jego sprzęt i chce je pokazać). Fallback AI: krótszy detal, mniej trocin w prompcie + compositing prawdziwych cząstek na czarnym tle. V1 i K1 — AI.
**Szew:** S23 — zasłona z cząstek (trociny → pył).
**QA aktu:** BHP sprawdzone przez Wojtka; ping-pong na V2/V3 bez „gumowych” trocin i zawracających cząstek; brak twarzy; brak tekstu na sprzęcie.

---

### AKT 03 — ZIEMIA · `03-earth` · N = 66 · AI (ilustracja) lub REAL (dron nad budową Wojtka)

**Cel narracyjny:** skala i moc — firma porusza ziemię, przygotowuje teren.

**Mapa klatek**
| Indeks | Zdarzenie |
|---|---|
| 0 | K0 = S23 |
| 10–49 | tekst „ROBOTY ZIEMNE I PRZYGOTOWANIE TERENU” (15–75%) |
| 14 | K1 — łyżka w ziemi, pył opada |
| 50 | K2 — szeroki plac |
| 55–65 | crane-up (85–100%) |
| 65 | K3 = **S34** (top-down) |

**Segmenty:** V1 K0→K1 (4–5 s: pył opada i odsłania łyżkę; kamera prawie statyczna, lekki pull-back), V2 K1→K2 (8 s: kamera cofa się i wznosi z ~2 m do ~15 m, 35 mm; plac robót), V3 K2→K3 (5–6 s: crane/dron w górę do ~40 m z tiltem do 90° w dół).

**Kadr 16:9**
- K1: łyżka koparki (C-EXC) zagłębia się w brunatny grunt, x ~0,6–0,7, plan bliski; pył w kontrze z lewej-tyłu.
- K2: plac robót: koparka w x ~0,65, wywrotka (C-TRK) w głębi po prawej, koleiny, równany teren; **ściana lasu po lewej na horyzoncie** (C-FOREST); 1–2 robotników w kaskach i odblaskach daleko od ramienia koparki. Lewy dół: równy grunt (strefa tekstu).
- K3 / S34: top-down: wyrównana, brunatna płaszczyzna; **wytyczona osią ścieżki** (paliki i sznurek, łuk C-PATH) przecinająca kadr od dołu-prawej do góry-lewej; koparka mała w rogu prawym-górnym; cienie w prawo.

**Kadr 9:16**
- K1: łyżka z wysokiego kąta (crane down ~60°), ziemia spada w dół kadru, łyżka y 0,25–0,45.
- K2: wyżej, nadal ~60–70° w dół: łyżka + część placu, linia lasu u góry kadru.
- K3 / S34 mobile: top-down, wytyczona oś ścieżki jako **pionowa linia** w x ~0,5 (przejście do 04 mobile).

**Światło / grading:** kontra z lewej-tyłu, pył świeci; 1.7 wiersz 03.
**Okna tekstu:** desktop lewy dół; mobile dolne 40% (grunt/koleiny).
**W kadrze / unikać:** żółto-czarne malowanie i napisy na maszynach; ludzie w zasięgu ramienia; łyżka „wtapiająca się” w grunt; zmienna liczba siłowników; gąsienice obracające się niezgodnie z ruchem; nie sugerować, że to park maszynowy firmy (podpis „Wizualizacja”, jeśli AI).
**Szew:** S34 — kontynuacja ruchu (top-down), bez zasłony.
**QA aktu:** anatomia maszyny stała w całym klipie; pył bez pulsowania; S34 identyczny w obu aktach; tekst nie zasłania łyżki.

---

### AKT 04 — KSZTAŁTOWANIE PRZESTRZENI · `04-build` · N = 60 · AI lub HYB

**Cel narracyjny:** porządek i plan — z surowego terenu powstaje układ parku.
**Zasada:** **postęp w przestrzeni zamiast w czasie** — kamera jedzie wzdłuż ścieżki od odcinka wytyczonego (paliki) przez podbudowę do odcinka gotowego (kruszywo + obrzeże). Bez timelapse’u z „rosnącymi” obiektami (ryzyko morfingu).

**Mapa klatek**
| Indeks | Zdarzenie |
|---|---|
| 0 | K0 = S34 |
| 9–44 | tekst „ZAGOSPODAROWANIE TERENU” (15–75%) |
| 20 | K1 — niższy top-down nad budowaną ścieżką |
| 42 | K2 — kamera na poziomie ścieżki, gotowy odcinek |
| 59 | K3 = **S45** |

**Segmenty:** V1 K0→K1 (6 s: opadanie z ~40 m do ~12 m, top-down, lekki ruch wzdłuż osi ścieżki), V2 K1→K2 (8 s: dalsze opadanie do 0,6 m z tiltem 90° → 10° w dół, kamera jedzie wzdłuż ścieżki), V3 K2→K3 (5 s: travelling przy ziemi do końca ścieżki, gdzie dół pod nasadzenie i sadzonka).

**Kadr 16:9**
- K1: top-down: ścieżka w budowie (wykop koryta, warstwa podbudowy, układane obrzeża stalowe), obok przygotowane doły pod nasadzenia w regularnym rytmie; 1–2 robotników małych, w kaskach.
- K2: niski travelling (0,6 m, 24–28 mm): gotowy odcinek ścieżki z kruszywa w łuku prowadzi od dołu-środka w głąb kadru w prawo; po lewej równany grunt (strefa tekstu lewy dół); w tle linia lasu.
- K3 / S45: koniec ścieżki: przy dole pod nasadzenie **dłonie w rękawicach** (C-OP) trzymają balot lipy (C-LIME); plan bliski, x ~0,6, wysokość 0,5 m, 50 mm.

**Kadr 9:16**
- K0 = S34 mobile; K1: top-down niżej, ścieżka pionowo przez środek, kamera „jedzie” w górę kadru wzdłuż ścieżki; K2: tilt z top-down do ~45°, w górnej części kadru koniec ścieżki z dołem pod drzewo; K3 / S45 mobile: dłonie + balot w pionie, y 0,25–0,55.

**Światło / grading:** 1.6/1.7 wiersz 04; cienie obrzeży i robotników w prawo.
**Okna tekstu:** desktop lewy dół (gładki grunt); mobile dolne 40% (ścieżka jako tekstura pod scrimem — dopuszczalne).
**W kadrze / unikać:** kostka brukowa „z marketu”, krawężniki drogowe, kolorowe znaczniki z napisami, ludzie bez kasków na budowie, maszyny w ruchu blisko ludzi.
**Szew:** S45 — ciągły ruch do dłoni (bez zasłony).
**QA aktu:** geometria łuku ścieżki stała (C-PATH); zmiana kąta kamery płynna, bez „skoku perspektywy”; ręce: 5 palców, rękawice spójne z 02.

---

### AKT 05 — ZIELEŃ · `05-green` · N = 60 · AI lub REAL (nasadzenia łatwo nagrać)

**Cel narracyjny:** troska i wiedza o roślinach; po wysiłku maszyn — delikatność rąk.

**Mapa klatek**
| Indeks | Zdarzenie |
|---|---|
| 0 | K0 = S45 |
| 9–44 | tekst „NASADZENIA I PIELĘGNACJA ZIELENI” (15–75%) |
| 18 | K1 — dłonie dociskają ziemię wokół balotu |
| 48 | K2 — rząd świeżych nasadzeń wzdłuż ścieżki |
| 50–59 | zasłona liści (85–100%) |
| 59 | K3 = **S56** |

**Segmenty:** V1 K0→K1 (5 s, powolny najazd 50 mm, 0,5 m), V2 K1→K2 (8 s, pull-back + crane-up do ~3 m), V3 K2→K3 (3 s, kamera przesuwa się w prawo/do przodu tuż za gałęzią — liście w nieostrości przechodzą przez kadr i go wypełniają).

**Kadr 16:9**
- K1: dłonie w rękawicach dociskają ciemną ziemię przy balocie, x ~0,6; w ostrym tle detal liści lipy i traw; ciepła kontra z lewej-tyłu.
- K2: rząd młodych lip z palikami wzdłuż gotowej ścieżki (C-PATH), 2 osoby przy pracy daleko, od tyłu; las na horyzoncie po lewej.
- K3 / S56: pierwszy plan: nieostre liście lipy wypełniające ~100% kadru, ciepłe prześwity.

**Kadr 9:16**
- K0 = S45 mobile; K1: dłonie + sadzonka w pionie (pień sadzonki jako pionowa oś), liście na pierwszym planie u góry; K2: rząd nasadzeń z wyższego kąta, ścieżka pionowo; K3: S56 mobile (liście).

**Światło / grading:** 1.6/1.7 wiersz 05 — ciepło z gradingu, miękka kontra.
**Okna tekstu:** desktop lewy dół (ziemia, ciemny trawnik); mobile dolne 40% (ziemia).
**W kadrze / unikać:** gołe dłonie z ranami/brudem w przesadzie, plastikowe donice z nadrukami, worki z logo, migoczące liście (shimmer), „idealnie plastikowe” rośliny.
**Szew:** S56 — zasłona z liści.
**QA aktu:** shimmer liści przy ping-pong; ręce; wiązania i paliki fizycznie poprawne (3 paliki, wiązanie jutowe).

---

### AKT 06 — GOTOWY PARK · `06-park` · N = 75 · REAL preferowane, AI fallback (podpis „Wizualizacja”)

**Cel narracyjny:** finał i dowód — efekt pracy. Zasłona liści ukrywa skok w czasie (sadzonki → dojrzałe drzewa).

**Mapa klatek**
| Indeks | Zdarzenie |
|---|---|
| 0 | K0 = S56 |
| 15 | K1 — odsłonięcie parku |
| 22–67 | H2 „Od surowego terenu do gotowej przestrzeni.” (30–90%) |
| 50 | K2 — dron wznosi się |
| 74 | K3 — szeroki park (poster, OG) |

**Segmenty:** V1 K0→K1 (3–4 s, liście zsuwają się z kadru, odsłaniają park), V2 K1→K2 (8 s, dron wznosi się z ~3 m do ~35 m), V3 K2→K3 (6 s, powolny orbit ≤ 25° w prawo, wysokość stała). V2+V3 można generować/kręcić jako jeden przelot 12–14 s.

**Kadr 16:9**
- K1: z wysokości ~3 m: ścieżka (C-PATH) w łuku między dojrzałymi lipami, ławka (1.3), kilka osób daleko, bez twarzy.
- K2/K3: szeroki park: ścieżki, korony lip, trawniki, rabaty; **ściana lasu po lewej na horyzoncie** (to ten sam las z aktu 01); niebo w górnych ~25% — spokojna strefa na H2 (centrum-góra, y 0,15–0,45).

**Kadr 9:16**
- K0 = S56 mobile; K1: top-down tuż nad koronami (kamera „przebija się” w górę przez liście — w pionie naturalne); K2: top-down wyżej, ścieżki jako linie; K3: tilt-up do horyzontu: park + las + niebo.

**Światło / grading:** pełny ciepły dzień; 1.7 wiersz 06.
**Okna tekstu:** desktop centrum (niebo/horyzont, scrim radialny); mobile dolne 40%.
**W kadrze / unikać:** rozpoznawalne twarze, tablice, nazwy, place zabaw z markowym sprzętem, budynki dominujące kadr, samochody.
**Produkcja:** REAL = dron nad prawdziwą realizacją Wojtka [DO POTWIERDZENIA: która realizacja, zgoda zarządcy terenu, kto lata dronem i na jakich zasadach — [W] przepisy UAV]. Wtedy S56 też REAL (przelot przez liście), `isAI: false`, podpis miejscem i rokiem. AI fallback: `isAI: true`, „Wizualizacja”, a realizacje pokazujemy osobno na prawdziwych zdjęciach.
**QA aktu:** brak twarzy; orbit nie przenosi słońca na prawą stronę; K3 dobrze wygląda jako statyczny OG (1200×630 crop z desktopu — do przygotowania w E6).

---

### AKT 07 — KONTAKT · `07-contact` · N = 1 (MVP) · AI lub REAL

**Cel narracyjny:** spokój, zaproszenie do rozmowy. Ten sam park o zmierzchu.
**Mapa klatek:** 0 = K0 = poster. Opcja: 20 klatek (bardzo wolny dolly 0,5 m, migotanie światła latarni — **bez** migotania).
**Kamera:** statyczna, 1,5 m, 35 mm.
**Kadr 16:9:** latarnia i ławka (1.3) w prawej części (x ~0,68), ścieżka z łukiem; lewa połowa ciemna i spokojna (formularz, tekst); niebo z ciepłym pasem przy horyzoncie po lewej.
**Kadr 9:16:** latarnia + ławka w dolnej połowie (y 0,55–0,85), **dużo nieba w górnych ~45%** na nagłówek „Porozmawiajmy o Twoim terenie.” (wyjątek od reguły dolnej strefy — tekst kontaktu i formularz są w HTML i przewijają się nad obrazem).
**Światło / grading:** 1.7 wiersz 07.
**Unikać:** ludzi, księżyca „z pocztówki”, lens flare z latarni.
**Szew:** brak (oddzielone częścią ofertową); spójność miejsca z 06 (C-PATH, C-LIME, C-FOREST).
**QA:** czytelność białego tekstu na niebie (kontrast po scrimie ≥ 4,5:1); waga ≤ 150 KB / 100 KB.

---

## 4. Szwy — zestawienie

| Szew | Ostatnia klatka aktu N | Pierwsza klatka aktu N+1 | Typ | Desktop | Mobile |
|---|---|---|---|---|---|
| S12 | 01 idx 59 | 02 idx 0 | ciągły ruch | operator ~15 m, x 0,62 | operator ~8 m, x 0,5 |
| S23 | 02 idx 74 | 03 idx 0 | zasłona cząstek | pełny kadr ciepłej chmury | jw. pion |
| S34 | 03 idx 65 | 04 idx 0 | ciągły ruch (top-down) | oś ścieżki po przekątnej | oś ścieżki pionowo |
| S45 | 04 idx 59 | 05 idx 0 | ciągły ruch | dłonie + balot, x 0,6 | dłonie + balot, środek |
| S56 | 05 idx 59 | 06 idx 0 | zasłona liści | pełny kadr liści | jw. pion |
| S6→oferta | 06 idx 74 | HTML | wyciemnienie (AGENT 03) | — | — |

Kontrola szwu: różnica pikselowa klatki N-1 aktu N i 0000 aktu N+1 po kodowaniu WebP ≈ 0 (ten sam still); dodatkowo porównanie histogramów kolejnych 6 klatek po obu stronach szwu (brak skoku jasności/temperatury).

---

## 5. QA wspólne dla wszystkich aktów
Pełna checklista przed przekazaniem do `public/seq`: `ASSET_MANIFEST.md` §4. Minimum na akt:
1. Ping-pong (scrub tam i z powrotem) całego aktu: brak migotania, morfingu, „pływania” obiektów.
2. Brak tekstu, logo, napisów, rozpoznawalnych twarzy.
3. BHP zgodne z 1.4 (zatwierdza Wojtek dla 02–04).
4. Obiekt główny w obszarze bezpiecznym (0.3) we wszystkich klatkach; okno tekstu spokojne w swoim zakresie indeksów.
5. Szwy zgodne z §4; światło z lewej; grading zgodny z 1.7.
6. Liczba klatek d = m = N; numeracja od 0000; poster obecny; `act.json` uzupełniony.
7. Oznaczenie „Wizualizacja” zgodne z `isAI`.
