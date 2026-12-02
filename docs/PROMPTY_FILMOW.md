# Prompty do filmów — wersja do wklejenia w zewnętrzny program

Data: 2026-12-02 · Źródło: `SCENE_SPECIFICATIONS.md` + `AI_GENERATION_PROMPTS.md` (§3, §4), przepisane na prompty samodzielne (nie wymagają klatek startowych).

**Ile tego jest:** 16 filmów + 1 obraz (akt 07 to nieruchome zdjęcie). Kolejność = kolejność na stronie; filmy łączą się jeden w drugi.

## Jak używać
1. Wklej **PROMPT** (po angielsku — generatory rozumieją go najlepiej). Format: **16:9**, 24 fps, najwyższa rozdzielczość, bez dźwięku.
2. Wersja na telefon (**9:16**): ten sam prompt, tylko zdanie zaczynające się od `Camera:` zamień na linię **9:16 Camera**.
3. Jeśli program ma pole **Negative prompt**: wklej **NEGATYW WSPÓLNY** + linię „Negative+” danego filmu.
4. **Ciągłość (ważne dla przewijania):** jeśli program pozwala podać obraz startowy (image-to-video), dawaj **ostatnią klatkę poprzedniego filmu** jako pierwszą klatkę następnego. Wtedy całość wygląda jak jedno ujęcie.
5. Jeśli program ma limit 5 s, a film ma 8–10 s — generuj 5 s; silnik strony i tak rozciąga ruch na scroll.

### NEGATYW WSPÓLNY (do każdego filmu)
```
text, letters, numbers, watermark, logo, brand name, decals, license plates, visible face, eye contact with camera, extra fingers, deformed hands, missing protective equipment, people near operating machinery, cartoon, illustration, 3D render look, CGI, plastic textures, oversaturated colors, HDR halos, lens flare streaks, fisheye, dutch angle, snow, autumn foliage, palm trees, mountains, American-style trucks, power lines, yellow-and-black machine livery, camera shake, handheld wobble, zoom, cuts, sudden speed changes, whip pan, morphing objects, warping trees, flickering light, pulsing fog, shimmering leaves, objects appearing or disappearing, reversing motion, time-lapse
```

---

## AKT 01 — Las

### Film 1 · `01_V1` · las o świcie → polana z pilarzem · 10 s
```
Photorealistic cinematic live-action footage, full-frame cinema camera, natural film grain. Inside a dense mixed lowland forest in Poland before sunrise, late spring: tall straight trunks of Scots pine and European beech, moss-covered floor, thick knee-high ground mist drifting slowly to the right. Sunbeams enter from the upper left between the crowns and stay stable. The camera moves forward through the trees and the forest opens onto a small clearing with a dead grey Norway spruce without needles; a forestry worker seen from behind, in an orange helmet with lowered mesh visor, olive-green jacket with orange high-visibility panels and chainsaw-protective trousers, stands next to it holding a dark grey chainsaw lowered at his side. Cool blue-green pre-dawn light, low contrast, the only warm accent is the sunbeam. Left half of the frame stays dark and calm. Camera: slow, perfectly steady dolly-in at 1.6 m height, constant speed, 35 mm lens, no tilt. No text, no logos.
```
- **9:16 Camera:** `Camera: slow steady push-in with a gentle tilt-up of about 5° along a tall pine trunk, 30 mm lens.`
- **Negative+:** `worker turning toward camera, moving sunbeams, forest paths, animals`

---

## AKT 02 — Wycinka

### Film 2 · `02_V1` · pilarz podchodzi i zaczyna cięcie · 8 s
```
Photorealistic cinematic live-action footage, full-frame cinema camera, natural film grain. A small misty forest clearing in Poland, early morning, late spring. A forestry worker seen from behind (orange helmet with mesh visor lowered, ear defenders, olive-green jacket with orange high-visibility panels, chainsaw-protective trousers, leather boots, grey-and-orange gloves) steps to a dead grey Norway spruce, raises a dark graphite-grey chainsaw with both hands and begins the directional notch cut at knee height; the first pale sawdust sprays. Correct felling technique, stable stance, nobody else nearby. Low hard side light from the left, neutral white balance, high contrast, warm highlights on fresh wood. Camera: steady dolly-in from 12 m to 3 m, height lowering from 1.6 to 1.4 m, 35 mm lens, ease-out. No text, no logos.
```
- **9:16 Camera:** `Camera: steady push-in from the worker to a close shot of the gloved hands on the chainsaw.`
- **Negative+:** `face visible, visor raised, one-handed grip, bare hands, chain spinning backwards, cutting above shoulder height`

### Film 3 · `02_V2` · zbliżenie: prowadnica wchodzi w drewno · 8 s
```
Photorealistic cinematic live-action footage, macro look. Extreme close-up of a chainsaw cut: a matte black guide bar with a plain steel chain sinks steadily and evenly into pale fresh spruce wood; a hand in a grey-and-orange work glove is visible at the edge of the frame; fine pale sawdust and small chips stream continuously toward the camera, backlit warm by a low sun from the left. Background is soft dark forest bokeh. The chain runs in one constant direction. Camera: continuous slow push-in to the cutting point ending in an extreme close-up, focus locked on the cut, 85–100 mm, no zoom. No text, no logos, no markings on the saw.
```
- **9:16 Camera:** `Camera: same slow push-in, the guide bar runs diagonally through the center, sawdust falls toward the bottom of the frame.`
- **Negative+:** `bending guide bar, chain links merging, rubbery particles, particles reversing, smoke, sparks, blood`

### Film 4 · `02_V3` · wybuch trocin wypełnia kadr (przejście) · 3–4 s
```
Photorealistic cinematic live-action footage. Close-up of a chainsaw cutting pale spruce wood: a dense burst of warm backlit sawdust flies toward the lens and fills the entire frame until only a soft glowing cloud of fine amber-brown particles remains, brighter at the upper left. Low warm sun from the left. Camera: holds completely still. No text, no logos.
```
- **9:16 Camera:** `Camera: holds completely still, vertical frame.`
- **Negative+:** `smoke, fire, sparks`

---

## AKT 03 — Ziemia

### Film 5 · `03_V1` · pył opada, odsłania łyżkę koparki · 4–5 s
```
Photorealistic cinematic live-action footage. The frame starts filled with a warm backlit cloud of fine dust; the dust slowly settles and reveals the toothed bucket of a light-grey / off-white tracked excavator digging into brown sandy-clay soil; clods of earth fall from the bucket. Morning sun from the back-left makes the dust glow, neutral-warm earthy tones, medium contrast. Camera: almost static at 2 m height, very slight pull-back, 35 mm. No text, no logos on the machine.
```
- **9:16 Camera:** `Camera: static high angle looking down about 60°, very slight pull-back.`
- **Negative+:** `bucket morphing, bucket merging into the ground, yellow paint, people near the bucket`

### Film 6 · `03_V2` · koparka kopie, kamera się wznosi · 8 s
```
Photorealistic cinematic live-action footage. An earthworks site next to a forest in Poland, late spring morning: a light-grey / off-white 20-tonne tracked excavator with dark grey undercarriage keeps digging and lifts a load of brown soil; an off-white three-axle tipper truck waits in the background on the right; track marks, freshly levelled ground, a wall of forest on the horizon on the left; one or two workers in helmets and high-visibility jackets stand far from the machines. Dust glows in backlight from the back-left. Camera: smooth pull-back and rise from 2 m to 15 m height, constant speed, slightly downward angle, 35 mm. No text, no logos, no license plates.
```
- **9:16 Camera:** `Camera: smooth vertical rise keeping a steep downward angle.`
- **Negative+:** `extra hydraulic cylinders, tracks moving wrong, people within reach of the boom`

### Film 7 · `03_V3` · widok z góry na wyrównany teren i wytyczoną ścieżkę · 5–6 s
```
Photorealistic cinematic aerial footage. A large freshly levelled brown construction site next to a forest in Poland, late spring morning. The camera cranes up higher and higher while tilting down until the view is straight down; on the ground the axis of a future park path is staked out with small wooden stakes and string in a gentle curve; a light-grey excavator is small in a corner; shadows fall to the right. Camera: continuous crane-up to 40 m with a smooth tilt down to 90°, constant speed. No text, no logos.
```
- **9:16 Camera:** `Camera: vertical rise to a top-down view, the staked path axis runs vertically through the center of the frame.`
- **Negative+:** `horizon wobble`

---

## AKT 04 — Budowa ścieżki

### Film 8 · `04_V1` · zjazd kamery nad budowaną ścieżkę · 6 s
```
Photorealistic cinematic aerial footage, top-down view. A park path under construction in Poland, late morning, late spring: excavated trench, compacted sub-base layer, steel edging strips being installed, regularly spaced planting pits beside the path; one or two workers in helmets and high-visibility jackets, small in frame, moving calmly. Warm light from the left, shadows fall to the right, orderly and clean. Camera: top-down descent from 40 m to 12 m, drifting along the path axis, the path running diagonally from lower right to upper left. No text, no logos.
```
- **9:16 Camera:** `Camera: top-down descent drifting up the frame along the path, which runs vertically through the center.`
- **Negative+:** `growing objects, concrete paving blocks, road curbs, colored markers`

### Film 9 · `04_V2` · od budowy do gotowej ścieżki z kruszywa · 8 s
```
Photorealistic cinematic live-action footage. One continuous camera move along a park path in Poland, late morning, late spring: from the unfinished section (trench and sub-base) to a finished section of compacted warm-beige crushed stone with flush steel edging strips on both sides, curving gently away to the right; levelled soil beside it; the forest line in the distance on the left. Warm light from the left. Camera: descent from 12 m to 0.6 m while tilting from straight down to about 10° down, then tracking forward low along the path, one smooth continuous move, 24–28 mm. No text, no logos.
```
- **9:16 Camera:** `Camera: tilt from top-down to about 45° down while moving forward along the vertical path.`
- **Negative+:** `perspective jumps, path changing shape`

### Film 10 · `04_V3` · koniec ścieżki — dłonie z młodą lipą · 5 s
```
Photorealistic cinematic live-action footage. Low tracking shot 0.6 m above a finished crushed-stone park path with steel edging in Poland, late spring. At the end of the path, two hands in grey-and-orange work gloves (olive-green jacket cuffs with orange trim) hold the hessian-wrapped root ball of a young small-leaved lime tree above a fresh planting pit with dark soil. Warm backlight from the left. Camera: low steady tracking forward, ending at 0.5 m height in a close shot, 50 mm look. No text, no logos.
```
- **9:16 Camera:** `Camera: slow push-in to the gloved hands and the root ball, the young trunk as the vertical axis.`
- **Negative+:** `bare hands, plastic pots, printed bags, changing finger count`

---

## AKT 05 — Zieleń

### Film 11 · `05_V1` · sadzenie: dłonie dociskają ziemię · 5 s
```
Photorealistic cinematic live-action footage, close shot at 0.5 m. Hands in grey-and-orange work gloves lower the hessian-wrapped root ball of a young lime tree into a planting pit and press dark soil around it; fine roots visible; in the background fresh lime leaves and grasses with glowing edges. Warm soft golden backlight from the back-left, rich fresh greens, gentle contrast. Camera: very slow push-in at 0.5 m height, 50 mm. No text, no logos.
```
- **9:16 Camera:** `Camera: very slow push-in, the young trunk as the vertical axis, out-of-focus leaves at the top of the frame.`
- **Negative+:** `changing finger count, bare hands`

### Film 12 · `05_V2` · szpaler świeżo posadzonych lip · 8 s
```
Photorealistic cinematic live-action footage. A row of freshly planted young lime trees, each with three wooden stakes and jute ties, along a finished curved crushed-stone park path in Poland, late spring; lawn and fresh soil; two workers far away seen from behind; the forest on the horizon on the left. Warm golden backlight from the back-left, glowing leaf edges, rich greens. Camera: smooth pull-back and crane-up from 0.5 m to 3 m, constant speed, 35 mm; the row recedes from the right foreground into depth. No text, no logos.
```
- **9:16 Camera:** `Camera: vertical rise to a higher angle, the path running vertically with the row of trees along it.`
- **Negative+:** `shimmering leaves, faces`

### Film 13 · `05_V3` · liście zasłaniają obiektyw (przejście) · 3 s
```
Photorealistic cinematic live-action footage. The camera moves past a branch of a young lime tree: out-of-focus fresh lime leaves sweep across the lens and fill the whole frame, warm sunlight shining through the gaps, brighter toward the upper left; soft and glowing, no sharp details. Camera: slow lateral move to the right. No text.
```
- **9:16 Camera:** `Camera: slow upward move through the branch.`
- **Negative+:** `sharp leaves, flicker`

---

## AKT 06 — Park (gotowa realizacja)
Uwaga ze specyfikacji: tu najlepiej sprawdzą się **prawdziwe nagrania z drona** z realizacji Wojtka; poniższe prompty to zapas.

### Film 14 · `06_V1` · liście odsłaniają gotowy park · 3–4 s
```
Photorealistic cinematic live-action footage. The frame starts filled with out-of-focus lime leaves close to the lens; they slide out of frame and reveal a finished public park in Poland in full warm daylight: a curved warm-beige crushed-stone path lined by mature lime trees, a bench with wooden slats on a black steel frame, lawns and soft perennial beds with ornamental grasses, a few people walking far away, tiny, no faces. Sun high from the upper left, clear light-blue sky. Camera: slow forward move out of the foliage at 3 m height. No text, no logos.
```
- **9:16 Camera:** `Camera: rise upward through the canopy to a top-down view, the path as a vertical line.`
- **Negative+:** `leaves morphing, people close-up, cars, branded playground equipment`

### Film 15 · `06_V2` · dron wznosi się nad cały park · 8 s
```
Photorealistic cinematic aerial drone footage. A finished public park in Poland in full warm daylight, late spring: curving crushed-stone paths, rounded crowns of lime trees, lawns and planted beds, a wall of forest on the horizon on the left, clear light-blue sky in the upper quarter. Sun high from the upper left. Camera: smooth drone ascent from 3 m to 35 m with a slight tilt down, constant speed. No text, no logos.
```
- **9:16 Camera:** `Camera: straight top-down ascent, paths as graphic lines.`
- **Negative+:** `people close-up, buildings dominating the frame, cars`

### Film 16 · `06_V3` · powolny obrót nad parkiem · 6 s
```
Photorealistic cinematic aerial drone footage. A calm finished public park in Poland in full warm daylight seen from about 35 m: curving paths, lime trees, lawns, beds, people walking far away, the forest on the horizon on the left, clear sky. The sun stays on the left. Camera: slow orbit of about 20° to the right at constant height, perfectly steady. No text, no logos.
```
- **9:16 Camera:** `Camera: slow tilt up from top-down to the horizon, park in the lower half, forest and sky in the upper part.`
- **Negative+:** `sun moving to the right, people close-up`

---

## AKT 07 — Kontakt (obraz, nie film)

### Obraz 17 · `07_K0` · park o niebieskiej godzinie
Generator obrazów (nie wideo). Opcjonalnie 1–2 s wideo z dopiskiem `Camera: very slow 0.5 m dolly-in, lamp light steady.`
```
Photorealistic cinematic photograph. The same finished park in Poland at blue hour after sunset: a curved crushed-stone path, a bench with wooden slats on a black steel frame and a slender black park lamp post glowing warm; mature lime trees; the sky warmer near the horizon on the left, cool blue above; nobody in the scene; calm and quiet. Lamp and bench at about 68% of the frame width, the left half dark and calm. No text, no logos.
```
- **9:16:** `Lamp and bench in the lower part of the frame (55–85% of the height), the upper 45% is calm sky.`
- **Negative+:** `moon, stars, lens flare from the lamp, people`
