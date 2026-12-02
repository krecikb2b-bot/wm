# Scena 3D „podróż przez remont” (sesja A)

Vanilla Three.js + GSAP ScrollTrigger + Lenis. Całe mieszkanie (~38 m²: pokój 23,8 m², łazienka 6,7 m², przedpokój 7,5 m²) jest zbudowane w kodzie. Nie ma plików modeli, a tekstury rysuje canvas. Nie ma cieni liczonych na bieżąco: AO podłogi i cienie mebli są zapieczone w teksturze, a AO ścian liczy shader.

## API

```js
import { mountJourney } from './scene/index.js';

const res = await mountJourney(canvas, {
  sections: document.querySelectorAll('[data-stage]'),
  reducedMotion: matchMedia('(prefers-reduced-motion: reduce)').matches,
});
// res: { ok: true, destroy(), lenis }  albo  { ok: false, destroy(), reason }
```

- `index.js` jest lekki. Three, GSAP i Lenis (`journey.js`, ok. 210 KB gzip) ładują się dynamicznie i tylko wtedy, gdy urządzenie udźwignie scenę.
- `{ ok: false }` dostajemy przy: `reducedMotion`, braku WebGL, programowym GL (SwiftShader/llvmpipe), słabym GPU/CPU/RAM, `saveData`, albo gdy pomiar GPU wyjdzie powyżej 40 ms na klatkę nawet przy najniższym DPR. `reason` mówi, który z tych powodów zadziałał. Wtedy strona pokazuje `public/fallback/<id>.webp`.
- Scena tworzy **jedyną** instancję Lenis (z `anchors: true`, więc linki `#kotwica` przewijają płynnie) i zwraca ją jako `res.lenis`, np. `res.lenis.scrollTo('#kontakt')`. Drugie wywołanie `mountJourney` najpierw niszczy poprzednią instancję.
- Zdarzenia na `window`:
  - `journey:stage` z `detail: { id, index }` przy zmianie etapu, np. do podświetlenia nawigacji;
  - `journey:fallback` z `detail: { reason: 'context-lost' }`, gdy GPU zgubi kontekst. Wtedy warto pokazać obrazy fallback.
- Postęp przewijania: etap `i` biegnie od chwili, gdy góra sekcji dochodzi do środka ekranu (pierwsza sekcja: od samej góry strony), do chwili, gdy jej dół dochodzi do środka ekranu. Wysokość sekcji jest dowolna. Kamera ma dodatkowe wygładzenie, poza tym, które daje Lenis.
- Scena renderuje się tylko wtedy, gdy coś się rusza. Gdy postęp stoi (np. pod sekcjami kontaktu), GPU odpoczywa.
- Wydajność: DPR maks. 1,5 na telefonie i 2 na desktopie. Przy starcie scena mierzy realny czas klatki GPU i obniża DPR, aż klatka zmieści się w ok. 13 ms. Jeśli klatki w ruchu przekraczają 45 ms, działa dodatkowy bezpiecznik. Na Intel UHD przy 1440×900 klatka zajmuje ok. 6,5 ms przy DPR 1 i ok. 21 ms przy DPR 2 (wtedy scena sama zejdzie do ok. 1,4).

## Etapy

| id | co się dzieje (lokalne t etapu 0 → 1) |
|---|---|
| `przed` | wejście z klatki schodowej przez drzwi; odpryski, zacieki, stare panele, goła migająca żarówka |
| `sciany` | 0,05–0,3 ubytki zalewa gips · 0,22–0,6 szlifierka z pyłem i gładź · 0,58–1 farba rozlewa się po ścianach (shader z maską postępu, zielona ściana akcentu) |
| `sufit` | 0,04–0,42 rosną profile · 0,36–0,72 wskakują płyty g-k · 0,7–0,8 szpachlowanie i biel · 0,78–1 kolejno zapalają się linie LED |
| `podloga` | 0,02–0,36 stare panele odlatują · 0,3–0,52 rozwija się podkład · 0,48–0,9 deski jedna po drugiej · 0,86–1 listwy |
| `lazienka` | przejście do łazienki · płytki podłogowe, rzędy płytek ściennych od dołu, malowanie nad płytkami, armatura |
| `po` | kamera wychodzi nad mieszkanie (widok „domku dla lalek”), dzienne światło, meble wskakują po kolei |

Okna czasowe są w `world.js` (ściany, światło) i `build/*.js` (każdy etap ma swoją funkcję `update`). Całość to czysta funkcja postępu `p`, więc przewijanie w tył działa samo.

## Jak przestawić lub zmienić etapy

1. **Kolejność** wynika z kolejności sekcji `[data-stage]` w HTML (a ta z `etapy` w `src/config.js`). Wystarczy przestawić sekcje, bo efekty każdego etapu są niezależne, a ścieżka kamery skleja się sama w nowej kolejności. Sekcja z nieznanym `id` jest pomijana. Brakujący etap scena uznaje za zakończony.
2. **Kamera**: w `stages.js` każdy etap ma `keys` (punkty w swoim lokalnym `t`: `pos`, `look`, `fov`). Ścieżka to CatmullRom przez wszystkie klucze. `outside: true` oznacza ujęcie spoza mieszkania (tylko takie ujęcia kamera może cofnąć na wąskim ekranie). We wnętrzu na telefonie scena poszerza tylko FOV, do 88°.
3. **Kadr fallback**: `still` w `stages.js`, czyli lokalne `t` zrzutu.
4. **Wymiary i kolory**: `layout.js`.

## Fallback

```bash
node src/scene/tools/render-fallback.mjs                              # sam uruchamia Vite
node src/scene/tools/render-fallback.mjs --url http://localhost:5173  # albo użyj działającego serwera
```

Skrypt otwiera headless Chrome (lub Edge) z WebGL na CPU i wywołuje `renderStills()` z `still.js` na `playground.html?stills`. Wynik zapisuje do `public/fallback/<id>.webp`: 1280×800, jakość obniżana, aż plik zmieści się w 150 KB (obecne pliki mają 27–73 KB). Po każdej zmianie wyglądu sceny trzeba uruchomić go ponownie.

## Pliki

- `index.js`: publiczne API i wykrywanie możliwości (`detect.js`)
- `journey.js`: renderer, Lenis, ScrollTrigger, pętla renderu, kalibracja DPR
- `world.js`: składanie sceny, światło, kamera, stan jako funkcja `p`
- `stages.js`, `camera-path.js`: ujęcia i ścieżka kamery
- `build/shell.js` (ściany, otwory, okno, drzwi, klatka schodowa), `build/ceiling.js`, `build/floor.js`, `build/bathroom.js`, `build/furniture.js` (meble i narzędzia)
- `materials.js` (shader ściany, AO podłogi), `textures.js` (tekstury z canvasa), `anim.js`
- `playground.html` + `playground.js`: strona testowa z sześcioma sekcjami. Parametry: `?reduced` wymusza fallback, `?stills` przygotowuje stronę dla skryptu zrzutów. W trybie dev `window.__sceneDebug.goto(2.5)` przewija do połowy trzeciego etapu.
