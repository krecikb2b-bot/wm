# /assets-src — archiwum produkcji obrazu

Właściciel: AGENT 02 · Katalog jest w `.gitignore` (duże binaria) — **wymaga osobnej kopii zapasowej** (dysk zewnętrzny / chmura).
Specyfikacje: `docs/SCENE_SPECIFICATIONS.md` · Prompty: `docs/AI_GENERATION_PROMPTS.md` · Rejestr: `docs/ASSET_MANIFEST.md`.

## Struktura
```
assets-src/
  _bible/
    refs/         plansze referencyjne REF-* (operator, pilarka, koparka, ścieżka, lipa, ławka/latarnia, las)
    grade/        LUT-y (.cube), klatki referencyjne gradingu per akt
    moodboard/    materiały poglądowe (tylko do użytku wewnętrznego)
  _seams/         szwy S12, S23, S34, S45, S56 (jeden plik na dwa akty), 16:9 i 9:16
  _log/
    generations.csv   log każdego generowania (obowiązkowy)
  _real/
    incoming/     surowe nagrania i zdjęcia REAL (oryginały, bez obróbki)
    consents/     zgody: wizerunek, teren, klient realizacji, dron (skany/PDF)
  {act}/          01-forest, 02-cut, 03-earth, 04-build, 05-green, 06-park, 07-contact
    act.json      szkic meta dla silnika → kopiowany do public/seq/{act}/act.json w E5.3
    prompts/      dokładne prompty wysłane do narzędzia (po adapterze)
    keyframes/    klatki kluczowe K0…Kn (warianty + _final)
    masters/
      raw/        klipy z generatora / kamery (oryginały)
      169_png/    master po postprodukcji, sekwencja PNG 16:9
      916_png/    master po postprodukcji, sekwencja PNG 9:16
    frames/
      desktop/    gotowe WebP 1600×900 + poster.webp (kopia 1:1 do public/seq)
      mobile/     gotowe WebP 720×1280 + poster.webp
    _rejected/    odrzucone warianty (nie kasujemy — historia decyzji)
```

## Konwencja nazw
| Co | Wzór | Przykład |
|---|---|---|
| Plansza ref. | `REF-{NAZWA}_v{###}.png` | `REF-OP_v002.png` |
| Klatka kluczowa | `{act}_K{n}_{169\|916}_v{###}_s{seed}.png` | `01-forest_K0_169_v003_s48213.png` |
| Szew | `S{NN}_{169\|916}_v{###}_s{seed}.png` | `S23_916_v001_sNA.png` |
| Segment wideo | `{act}_V{n}_{169\|916}_v{###}_s{seed}.mp4` | `02-cut_V2_169_v004_s1177.mp4` |
| Zaakceptowany | ta sama nazwa bez `_v…_s…`, z `_final` | `01-forest_K0_169_final.png` |
| Prompt | `{act}_{K\|V}{n}_{169\|916}_v{###}.txt` | `01-forest_K0_169_v003.txt` |
| Master PNG | `{act}_{169\|916}_{00000}.png` | `03-earth_916_00412.png` |
| Klatka web | `{act}_{0000}.webp` (od `0000`, ciągle) | `05-green_0059.webp` |
| REAL | `{act}_REAL_{opis}_{rrrrmmdd}_{nr}.{ext}` | `06-park_REAL_dron_20270512_01.mp4` |

- `{act}` = id z manifestu (`01-forest` … `07-contact`). `169` = desktop 16:9, `916` = mobile 9:16.
- `s{seed}`: seed z narzędzia; gdy niedostępny — `sNA`.

## Wersjonowanie
1. `v###` rośnie przy każdej zmianie promptu, referencji lub parametrów. Nigdy nie nadpisujemy pliku.
2. Każde generowanie = wiersz w `_log/generations.csv`. Plik bez wpisu traktujemy jak nieistniejący.
3. Akceptację użytkownika zapisujemy w logu (`status=ok`) i w `docs/ASSET_MANIFEST.md`; dopiero wtedy kopia `_final`.
4. Odrzucone → `_rejected/` (status `rej` + powód w `notes`).
5. Po akceptacji: pobrać z narzędzia najwyższą jakość od razu (narzędzia i modele znikają z rynku).

## Przepływ do strony
`keyframes/_final` → wideo (`masters/raw`) → post (deflicker, grading LUT, domknięcie szwów, retiming) → `masters/{169|916}_png` → ekstrakcja N klatek (ffmpeg, E5.3) → resize + WebP → `frames/{desktop|mobile}` → QA (`docs/ASSET_MANIFEST.md` §4) → kopia do `public/seq/{act}/` + `act.json` → `npm run build:manifest`.
