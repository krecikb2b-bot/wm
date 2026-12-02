# ASSET_MANIFEST

Status: v1 (E5.1 — szkielet, nic nie wygenerowano) · 2026-12-01 · Właściciel: AGENT 02
Specyfikacje: `SCENE_SPECIFICATIONS.md` · Prompty: `AI_GENERATION_PROMPTS.md` · Archiwum: `/assets-src/` (poza repo, `.gitignore`).

Ten plik to rejestr **produkcyjny** (co, skąd, jaki status, jakie zgody). `public/seq/manifest.json` to osobny plik techniczny generowany przez `npm run build:manifest` (AGENT 03).

## 1. Legenda
- **Źródło:** AI · REAL · HYB.
- **Status:** ⬜ nie rozpoczęte · 🟡 w generowaniu/nagraniu · 🔵 do akceptacji użytkownika · ✅ zaakceptowane · ⛔ odrzucone · 🔒 zablokowane (czeka na decyzję).
- **Wiz.** = podpis „Wizualizacja” na stronie (tak, gdy w kadrze jest cokolwiek z AI).
- **Licencja/zgody:** narzędzie + plan (prawa komercyjne) dla AI; dla REAL: autor, zgoda na wizerunek, zgoda właściciela/zarządcy terenu, zgoda klienta realizacji.

## 2. Assety wspólne (bible)
| ID | Typ | Plik (`/assets-src/…`) | Źródło | Status | Licencja/zgody | Uwagi |
|---|---|---|---|---|---|---|
| REF-OP | plansza postaci | `_bible/refs/REF-OP_v###.png` | AI | 🔒 E1 | [narzędzie, plan] | bez twarzy |
| REF-OP-HANDS | plansza dłoni | `_bible/refs/REF-OP-HANDS_v###.png` | AI | 🔒 E1 | | |
| REF-SAW | pilarka | `_bible/refs/REF-SAW_v###.png` | AI (lub zdjęcie sprzętu Wojtka) | 🔒 E1 | | bez marek |
| REF-EXC | koparka | `_bible/refs/REF-EXC_v###.png` | AI (lub REAL, C2) | 🔒 E1 | | bez marek |
| REF-TRK | wywrotka | `_bible/refs/REF-TRK_v###.png` | AI | 🔒 E1 | | |
| REF-PATH | ścieżka | `_bible/refs/REF-PATH_v###.png` | AI | 🔒 E1 | | |
| REF-LIME | sadzonka lipy | `_bible/refs/REF-LIME_v###.png` | AI | 🔒 E1 | | |
| REF-FURN | ławka + latarnia | `_bible/refs/REF-FURN_v###.png` | AI | 🔒 E1 | | |
| REF-FOREST | las | `_bible/refs/REF-FOREST_v###.png` | AI | 🔒 E1 | | |
| LUT-BASE | LUT bazowy | `_bible/grade/LUT-BASE_v###.cube` | post | ⬜ | | z akceptowanych K akt 01–02 |
| S12…S56 | szwy 16:9 + 9:16 | `_seams/S{NN}_{169\|916}_v###.png` | AI (REAL gdy oba akty REAL) | 🔒 E1 | | jeden plik na dwa akty |

## 3. Assety per akt
Kolumny: ID · Typ · Format · Źródło · Plik docelowy · Status · Licencja/zgody · Wiz.
Wszystkie pozycje AI/HYB: 🔒 do czasu E1 (narzędzie), E2 (budżet) i bramki prototypu M3.

### 01-forest · N = 60 · AI
| ID | Typ | Format | Źródło | Plik | Status | Licencja/zgody | Wiz. |
|---|---|---|---|---|---|---|---|
| 01_K0 | keyframe (poster) | 16:9 / 9:16 | AI | `01-forest/keyframes/01-forest_K0_{fmt}_final.png` | 🔒 | | tak |
| 01_K1 | keyframe (opc.) | 16:9 / 9:16 | AI | `…_K1_{fmt}_final.png` | 🔒 | | tak |
| S12 | szew | 16:9 / 9:16 | AI | `_seams/S12_{fmt}_final.png` | 🔒 | | tak |
| 01_V1 | segment wideo | 16:9 / 9:16 | AI | `01-forest/masters/raw/01-forest_V1_{fmt}_final.mp4` | 🔒 | | tak |
| 01_M | master PNG | 16:9 / 9:16 | post | `01-forest/masters/{169\|916}_png/` | ⬜ | | |
| 01_F | klatki 60+60 | WebP | post | `01-forest/frames/{desktop\|mobile}/01-forest_0000…0059.webp` | ⬜ | | |
| 01_P | poster | WebP | = klatka 0000 | `frames/{v}/poster.webp` | ⬜ | | |
| 01_J | act.json | JSON | — | `01-forest/act.json` (szkic gotowy) | 🔵 | | |

### 02-cut · N = 75 · HYB
| ID | Typ | Format | Źródło | Plik | Status | Licencja/zgody | Wiz. |
|---|---|---|---|---|---|---|---|
| 02_K1 | keyframe (poster) | 16:9 / 9:16 | AI | `02-cut/keyframes/02-cut_K1_{fmt}_final.png` | 🔒 | | tak |
| 02_K2 | keyframe detal | 16:9 / 9:16 | AI lub REAL | `…_K2_{fmt}_final.png` | 🔒 | jeśli REAL: autor, sprzęt Wojtka | tak* |
| S23 | szew | 16:9 / 9:16 | AI (lub REAL cząstki) | `_seams/S23_{fmt}_final.png` | 🔒 | | tak |
| 02_V1 | wideo | 16:9 / 9:16 | AI | `masters/raw/02-cut_V1_{fmt}_final.mp4` | 🔒 | | tak |
| 02_V2 | wideo detal | 16:9 / 9:16 | **REAL slow-mo 120+ fps** pref. / AI | `masters/raw/02-cut_V2_…` lub `_real/incoming/` | 🔒 E3 | zgoda na wizerunek operatora (nawet bez twarzy), BHP potwierdzone | tak* |
| 02_V3 | wideo trociny | 16:9 / 9:16 | REAL cząstki / AI | `masters/raw/02-cut_V3_…` | 🔒 | licencja stocku cząstek, jeśli użyty | tak |
| 02_M / F / P / J | master, 75+75 klatek, poster (= K1), act.json | | | jak w 01 | ⬜ / 🔵 J | | |

\* Akt i tak ma `isAI: true` (S12 i V1 są AI).

### 03-earth · N = 66 · AI lub REAL
| ID | Typ | Format | Źródło | Plik | Status | Licencja/zgody | Wiz. |
|---|---|---|---|---|---|---|---|
| 03_K1 | keyframe łyżka | 16:9 / 9:16 | AI / REAL | `03-earth/keyframes/03-earth_K1_{fmt}_final.png` | 🔒 | REAL: zgoda inwestora/zarządcy budowy | wg źródła |
| 03_K2 | keyframe plac (poster) | 16:9 / 9:16 | AI / REAL | `…_K2_…` | 🔒 | | |
| S34 | szew top-down | 16:9 / 9:16 | AI / REAL | `_seams/S34_{fmt}_final.png` | 🔒 | | |
| 03_V1–V3 | wideo | 16:9 / 9:16 | AI / REAL dron | `masters/raw/03-earth_V{n}_…` | 🔒 E1/E3 | REAL: operator drona [W] przepisy UAV | |
| 03_M / F / P / J | | | | | ⬜ / 🔵 J | | |

### 04-build · N = 60 · AI lub HYB
| ID | Typ | Format | Źródło | Plik | Status | Licencja/zgody | Wiz. |
|---|---|---|---|---|---|---|---|
| 04_K1 | keyframe top-down | 16:9 / 9:16 | AI | `04-build/keyframes/04-build_K1_{fmt}_final.png` | 🔒 | | tak |
| 04_K2 | keyframe ścieżka (poster) | 16:9 / 9:16 | AI / REAL | `…_K2_…` | 🔒 | | tak |
| S45 | szew dłonie | 16:9 / 9:16 | AI / REAL | `_seams/S45_{fmt}_final.png` | 🔒 | | |
| 04_V1–V3 | wideo | 16:9 / 9:16 | AI | `masters/raw/04-build_V{n}_…` | 🔒 | | tak |
| 04_M / F / P / J | | | | | ⬜ / 🔵 J | | |

### 05-green · N = 60 · AI lub REAL
| ID | Typ | Format | Źródło | Plik | Status | Licencja/zgody | Wiz. |
|---|---|---|---|---|---|---|---|
| 05_K1 | keyframe dłonie (poster) | 16:9 / 9:16 | AI / REAL | `05-green/keyframes/05-green_K1_{fmt}_final.png` | 🔒 | REAL: zgoda osoby (dłonie) | wg źródła |
| 05_K2 | keyframe rząd nasadzeń | 16:9 / 9:16 | AI / REAL | `…_K2_…` | 🔒 | REAL: zgoda klienta realizacji | |
| S56 | szew liście | 16:9 / 9:16 | AI / REAL | `_seams/S56_{fmt}_final.png` | 🔒 | | |
| 05_V1–V3 | wideo | 16:9 / 9:16 | AI / REAL | `masters/raw/05-green_V{n}_…` | 🔒 | | |
| 05_M / F / P / J | | | | | ⬜ / 🔵 J | | |

### 06-park · N = 75 · REAL preferowane
| ID | Typ | Format | Źródło | Plik | Status | Licencja/zgody | Wiz. |
|---|---|---|---|---|---|---|---|
| 06_REAL | nagranie z drona | 4K 16:9 (+ pion lub crop z 4K) | REAL | `_real/incoming/06-park_…` | 🔒 C4/C5/E3 | [DO POTWIERDZENIA: realizacja, rok, zgoda zarządcy, operator drona] | nie (podpis: miejsce, rok) |
| 06_K1–K3 | keyframes (AI fallback) | 16:9 / 9:16 | AI | `06-park/keyframes/06-park_K{n}_{fmt}_final.png` | 🔒 | | tak |
| 06_V1–V3 | wideo (AI fallback) | 16:9 / 9:16 | AI | `masters/raw/06-park_V{n}_…` | 🔒 | | tak |
| 06_OG | obraz OG 1200×630 | JPG | crop K3 | `06-park/frames/og.jpg` → AGENT 03 | ⬜ | | wg źródła |
| 06_M / F / P / J | poster = K3 | | | | ⬜ / 🔵 J | | |

### 07-contact · N = 1 · AI lub REAL
| ID | Typ | Format | Źródło | Plik | Status | Licencja/zgody | Wiz. |
|---|---|---|---|---|---|---|---|
| 07_K0 | still (= klatka 0000 = poster) | 16:9 / 9:16 | AI / REAL | `07-contact/keyframes/07-contact_K0_{fmt}_final.png` | 🔒 | | wg źródła |
| 07_F / P / J | 1 klatka + poster + act.json | | | | ⬜ / 🔵 J | | |

## 4. Checklista QA klatek przed przekazaniem do `public/seq`
Wykonuje AGENT 02, potwierdza użytkownik (akceptacja aktu). Akt nie trafia do `public/seq`, dopóki wszystkie punkty nie są ✅.

**Treść i zaufanie**
- [ ] Brak tekstu, liter, cyfr, logo, naklejek, tablic rejestracyjnych (także „prawie-liter” na odzieży i maszynach).
- [ ] Brak rozpoznawalnych twarzy (sprawdzić klatka po klatce, także odbicia).
- [ ] BHP zgodne z bible §1.4; akty 02–04 zatwierdzone przez Wojtka.
- [ ] Sprzęt AI nie udaje sprzętu firmy; sprzęt REAL — decyzja o logo zapisana.
- [ ] `isAI` w `act.json` zgodne ze źródłem; dla REAL podpis miejsce + rok [DO POTWIERDZENIA].
- [ ] Zgody (wizerunek, teren, klient, dron) zapisane w `/assets-src/_real/consents/` i w tabeli §3.

**Obraz**
- [ ] Ping-pong całego aktu (scrub w obie strony, ≥ 2 przebiegi): brak migotania, morfingu, „gumowych” cząstek, zmian liczby palców/siłowników/ogniw.
- [ ] Ręce: 5 palców, rękawice spójne.
- [ ] Ciągłość obiektów C-* (bible §1.8) i światła (z lewej).
- [ ] Szwy: ostatnia klatka aktu N == `0000` aktu N+1 (różnica tylko z kompresji); 6 klatek po obu stronach bez skoku jasności/temperatury.
- [ ] Prędkość kamery ciągła na granicach segmentów (brak szarpnięcia przy scrollu).
- [ ] Grading zgodny z bible §1.7; grain jednakowy.
- [ ] Banding w mgle/niebie niewidoczny po kodowaniu WebP (jeśli jest — dodać grain/dither przed kodowaniem).

**Kadr**
- [ ] Obiekt główny w obszarze bezpiecznym (SCENE_SPECIFICATIONS §0.3) we wszystkich klatkach; podgląd w cover-fit 19,5:9, 3:4, 4:3 i 21:9.
- [ ] Okno tekstu spokojne w swoim zakresie indeksów (mapa klatek aktu); test z prawdziwym tekstem i scrimem.
- [ ] `focal` w `act.json` ustawiony na środek trajektorii obiektu.

**Technika (kontrakt z silnikiem, `IMAGE_SEQUENCE_ENGINE.md` §1)**
- [ ] Desktop 1600×900, mobile 720×1280, wszystkie klatki wariantu tych samych wymiarów.
- [ ] Liczba klatek desktop == mobile == N aktu; numeracja ciągła od `0000`, nazwy `{act}_{0000}.webp`, bez obcych plików.
- [ ] `poster.webp` w obu wariantach (akt 01: klatka 0000; inne: wg SCENE_SPECIFICATIONS §2).
- [ ] `act.json`: `fallbackColor` = dominanta klatki 0000 (zmierzona), `isAI`, `focal.desktop`, `focal.mobile`.
- [ ] Waga: średnio ≤ ~70 KB/klatkę desktop, ≤ ~35 KB mobile; poster 01 ≤ 180 / 120 KB. Pomiar zapisany w §5.
- [ ] Metadane: usunięte EXIF/GPS z REAL; dla AI — decyzja o zachowaniu C2PA/SynthID zapisana (DEEP_RESEARCH_AI_TOOLS §6.2).
- [ ] `npm run build:manifest` przechodzi bez błędów (uruchamia AGENT 03 albo 02 jako weryfikację).
- [ ] Archiwum kompletne: prompt, seed, wersja, keyframes final, master PNG w `/assets-src/{act}/`.

## 5. Pomiary wag (uzupełniane od E5.3)
| Akt | N | Desktop MB | Mobile MB | Poster d / m KB | Data |
|---|---|---|---|---|---|
| — | | | | | |

## 6. Rejestr licencji narzędzi (uzupełniane po E1)
| Narzędzie | Plan | Prawa komercyjne | Licencjobiorca | Znak wodny / C2PA | Data sprawdzenia ToS |
|---|---|---|---|---|---|
| [DO UZUPEŁNIENIA] | | | | | |
