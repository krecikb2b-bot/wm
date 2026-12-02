# AI_GENERATION_PROMPTS

Status: v1 (E5.1) · 2026-12-01 · Właściciel: AGENT 02
Specyfikacja ujęć: `SCENE_SPECIFICATIONS.md` (tam kadry, mapa klatek, szwy, bible). Rejestr plików: `ASSET_MANIFEST.md`.

**Narzędzie nie jest wybrane (OPEN_QUESTIONS E1, E2).** Prompty są uniwersalne; dopasowanie do składni konkretnego generatora robi się w §6 (adaptery). Nic z tego pliku nie było jeszcze generowane.
Prompty po angielsku (generatory), opisy po polsku.

---

## 0. Jak składać prompt

**Still (klatka kluczowa):**
```
[GLOBAL_STYLE] + [ACT_LOOK aktu] + [KEYFRAME BODY] + [COMPOSITION 16:9 albo 9:16] + [SAFETY] + Negative: [GLOBAL_NEGATIVE] + [negatywy ujęcia]
Referencje: obrazy REF-* wskazane przy klatce + poprzednia zaakceptowana klatka (spójność)
```
**Wideo (image-to-video):**
```
First frame: plik K(i−1)_final · Last frame: plik K(i)_final (jeśli narzędzie obsługuje)
Prompt: [MOTION] + [CAMERA] + [ACT_LOOK] + [CONSISTENCY] · Duration · 24 fps · Aspect
Negative: [GLOBAL_NEGATIVE] + [VIDEO_NEGATIVE] + [negatywy segmentu]
```
Zasady:
1. **Najpierw 16:9, potem 9:16 osobno** — z kompozycją 9:16 i z referencją do zaakceptowanej klatki 16:9 (nie crop).
2. **Szwy (S12, S23…) generuje się raz** jako stille i używa jako last frame aktu N oraz first frame aktu N+1.
3. 4–6 wariantów na klatkę kluczową, 3–4 na segment wideo; wybór przy ping-pong (scrub w obie strony).
4. Każde generowanie → wiersz w `/assets-src/_log/generations.csv` (§5). Bez wpisu = nie istnieje.

---

## 1. Bloki globalne

### GLOBAL_STYLE
```
Photorealistic cinematic live-action footage, shot on a full-frame digital cinema camera with spherical prime lenses, natural fine film grain, soft highlight roll-off, true-to-life physics and scale. Central European lowland landscape in Poland, late spring, fresh full foliage. Restrained, muted natural palette; calm, confident, craftsmanlike mood. Sunlight always comes from the left side of the frame. No text, no logos, no brand markings anywhere in the image.
```

### GLOBAL_NEGATIVE
```
text, letters, numbers, captions, watermark, logo, brand name, decals, stickers, signage, license plates, recognizable face, visible face, portrait, eye contact with camera, extra fingers, deformed hands, fused gloves, missing protective equipment, people near operating machinery, cartoon, illustration, 3D render look, CGI, plastic textures, oversaturated colors, HDR halos, lens flare streaks, fisheye distortion, dutch angle, snow, autumn foliage, palm trees, mountains, tropical plants, American-style trucks, power lines across the frame, orange-and-white chainsaw, yellow-and-black machine livery
```

### VIDEO_NEGATIVE (dodatkowo dla wideo)
```
camera shake, handheld wobble, zoom, cuts, sudden speed changes, whip pan, morphing objects, warping trees, flickering light, pulsing fog density, shimmering leaves, objects appearing or disappearing, changing number of fingers, changing machine parts, reversing motion, time-lapse artifacts
```

### SAFETY (dokładać zawsze, gdy w kadrze są ludzie)
```
Every worker wears correct protective equipment for the task; nobody stands within reach of a machine or in the felling zone; faces are never visible (seen from behind, helmet visor down, or head out of frame).
```

### ACT_LOOK (grading i światło per akt — skrót bible §1.6–1.7)
| Akt | Blok |
|---|---|
| 01 | `Pre-dawn, sun 0–3° above the horizon behind the forest on the left; cool blue-green ambient (~4500K), cyan shadows, low contrast, thick ground mist; the only warm accent is a sunbeam (~3200K).` |
| 02 | `Early morning, low sun ~10° from the left, hard side light, neutral white balance (~5000K), high contrast; warm highlights on fresh pale wood.` |
| 03 | `Morning, sun ~18° from the back-left, backlit dust glowing, neutral-warm (~5200K), medium contrast, earthy brown tones.` |
| 04 | `Late morning, sun ~32° from the left, shadows fall to the right, warm (~5300K), medium contrast, orderly and clean.` |
| 05 | `Warm soft backlight from the back-left (~5600K) graded golden, gentle contrast, rich fresh greens, glowing leaf edges.` |
| 06 | `Full warm daylight, sun ~48° from the upper left, balanced contrast, highest saturation of greens, clear light-blue sky.` |
| 07 | `Blue hour after sunset, warmer glow on the horizon on the left, cool sky, one warm park lamp (~2700K), calm and quiet.` |

---

## 2. Plansze referencyjne (bible) — generować przed aktem 01
Cel: obrazy REF-* podawane jako referencje (spójność operatora i sprzętu). Tło neutralne szare, światło rozproszone. Zapis: `/assets-src/_bible/refs/`.

| ID | Prompt |
|---|---|
| REF-OP | `Character reference sheet, full body, three views: from behind, three-quarter from behind, side profile with the head turned away so the face is not visible. A forestry and landscaping worker wearing an orange forestry helmet with a mesh face visor lowered and integrated ear defenders, an olive-green work jacket with orange high-visibility panels on the shoulders and sleeves, grey-olive chainsaw-protective trousers with orange inserts, brown leather protective boots, grey-and-orange protective work gloves. Plain clothing, no text, no logos. Neutral grey studio background, soft even light.` |
| REF-OP-HANDS | `Reference photo: two hands in grey-and-orange protective work gloves, olive-green jacket cuffs with orange high-visibility trim, holding soil; five fingers each, natural pose; neutral background.` |
| REF-SAW | `Product reference, side view: a generic professional chainsaw with a dark graphite-grey body, matte black guide bar about 45 cm long, plain steel chain; no markings, no stickers, no brand colors; neutral grey background.` |
| REF-EXC | `Reference photo, three-quarter view: a generic tracked excavator of about 20 tonnes, warm light-grey / off-white upper body, dark grey undercarriage and cab frame, single monoboom, digging bucket with teeth, dusty and slightly weathered; no logos, no stripes, no text; flat neutral surroundings.` |
| REF-TRK | `Reference photo: a generic European three-axle tipper truck, off-white cab, dark grey tipper body, dusty; no text, no logos, no license plate.` |
| REF-PATH | `Reference photo, eye level: a 2.5 m wide park path of compacted warm-beige crushed stone, flush steel edging strips on both sides, gentle curve, neatly finished; no text.` |
| REF-LIME | `Reference photo: a young small-leaved lime (Tilia cordata) nursery avenue tree about 3.5 m tall, root ball wrapped in hessian and wire basket, three wooden stakes with jute ties; fresh late-spring leaves.` |
| REF-FURN | `Reference photo: a park bench with horizontal wooden slats on a black steel frame and a slender black park lamp post with a simple cylindrical head; no text, no logos.` |
| REF-FOREST | `Reference photo: Polish lowland mixed forest interior — Scots pine, Norway spruce, silver birch, European beech, pedunculate oak; fern and moss understory; late spring.` |

---

## 3. Klatki kluczowe (stills)
Format zapisu: `{act}_K{n}_{169|916}_v{###}_s{seed}.png` (README `/assets-src`). Referencje: lista w kolumnie „Ref”.

### AKT 01 — `01-forest`
**01_K0** · Ref: REF-FOREST · (poster / LCP — najwyższy priorytet)
```
BODY: Inside a dense mixed lowland forest before sunrise. Tall straight trunks of Scots pine and European beech form a calm vertical rhythm. Thick ground mist up to knee height drifts slowly. Sunbeams enter from the upper left between the crowns and land on the moss-covered forest floor. Deep, quiet atmosphere.
COMPOSITION 16:9: eye-level camera at 1.6 m, 35 mm lens, level horizon. The left half of the frame is dark trunks and soft mist with low contrast (empty, calm space for a headline). The brightest sunbeam lands right of center, around 60–70% of the frame width.
COMPOSITION 9:16: vertical frame, one tall pine trunk slightly right of center running the full height, sunbeam from the upper left, the lower 40% of the frame is soft mist with no detail (calm space for text). All important elements inside the central 80% of the width.
NEGATIVE+: forest paths, signs, hunting stands, animals, fireflies, people.
```
**01_K1** (opcjonalny, środek dolly) — jak K0, kamera ~1,5 m głębiej, mgła przesunięta w prawo, te same promienie.

**S12** (= 01_K2 = 02_K0) · Ref: REF-OP, REF-SAW, REF-FOREST, 01_K0_final
```
BODY: The camera has reached the edge of a small forest clearing. On the clearing stands a dead Norway spruce with grey flaking bark and no needles. Next to it, seen from behind, a forestry worker in full protective equipment (as in the reference) holds a chainsaw lowered at his side, preparing to work. Morning mist hangs over the clearing, a sunbeam from the left grazes the grass.
COMPOSITION 16:9: same lens and height as the previous keyframe; the worker is about 15 m away, small in frame, at about 62% of the frame width; left half remains calm mist and forest.
COMPOSITION 9:16: the worker is closer, about 8 m away, centered horizontally, standing between 40% and 55% of the frame height, figure about a quarter of the frame height; the lower 40% is grass and mist.
NEGATIVE+: second person, face visible, helmet missing, visor raised.
```

### AKT 02 — `02-cut`
**02_K1** · Ref: REF-OP, REF-SAW, S12_final
```
BODY: Medium shot, three-quarter view from behind: the forestry worker holds the chainsaw with both hands and makes the directional notch at the base of the dead spruce, at knee height. Correct felling technique, both feet stable, nobody else nearby. Sawdust starts to spray.
COMPOSITION 16:9: camera at 1.4 m, 35 mm, worker framed from the knees up at about 65% of the frame width; the left side shows the misty clearing and forest (calm lower-left area for text).
COMPOSITION 9:16: close shot: gloved hands on the chainsaw and the section of trunk, centered, between 25% and 55% of the frame height; the lower 40% is darker trunk base and grass.
NEGATIVE+: cutting above shoulder height, one-handed grip, bare hands, chain guard missing, text on the saw.
```
**02_K2** · Ref: REF-SAW, REF-OP-HANDS, 02_K1_final
```
BODY: Extreme close-up: the matte black guide bar and steel chain sink steadily into pale fresh spruce wood; the gloved hand is visible at the edge of the frame; fine pale sawdust and small chips fly toward the camera in a continuous stream, backlit warm by the low sun from the left. Background is soft forest bokeh.
COMPOSITION 16:9: 85–100 mm macro look, focus locked on the cutting point at about 60–70% of the frame width; the left-middle area is soft dark bokeh (calm for text).
COMPOSITION 9:16: the bar runs diagonally through the center, sawdust falls toward the bottom of the frame and gets darker there; cutting point between 30% and 45% of the frame height.
NEGATIVE+: bent guide bar, chain links merging, smoke, sparks, blood.
```
**S23** (= 02_K3 = 03_K0)
```
BODY: The whole frame is filled with a dense, warm, backlit cloud of fine airborne particles — it reads both as sawdust and as soil dust. No recognizable objects, only soft grain and glowing light from the upper left, warm amber-brown tones.
COMPOSITION 16:9 / 9:16: full frame, slightly brighter at the upper left, even texture, no hard edges.
NEGATIVE+: smoke, fire, sparks, objects, people.
```

### AKT 03 — `03-earth`
**03_K1** · Ref: REF-EXC, S23_final
```
BODY: Close shot: the toothed bucket of a light-grey tracked excavator digs into brown sandy-clay soil; dust settles in backlight; clods of earth fall from the bucket.
COMPOSITION 16:9: camera at 2 m, 35 mm, bucket at 60–70% of the frame width; lower-left is flat soil.
COMPOSITION 9:16: high angle looking down about 60°, the bucket between 25% and 45% of the frame height, soil falling toward the bottom of the frame.
NEGATIVE+: bucket merging into the ground, extra hydraulic cylinders, yellow paint, people near the bucket.
```
**03_K2** · Ref: REF-EXC, REF-TRK, REF-FOREST, 03_K1_final
```
BODY: Wide view of an earthworks site next to a forest: the light-grey excavator, a tipper truck in the background on the right, track marks, freshly levelled ground. A wall of forest on the horizon on the left. One or two workers in helmets and high-visibility jackets stand far from the machines.
COMPOSITION 16:9: camera at about 15 m height, 35 mm, slightly downward; excavator at about 65% of the width; lower-left is smooth levelled ground.
COMPOSITION 9:16: steeper angle (about 70° down), bucket and part of the site in the upper half, forest line at the top edge; lower 40% levelled soil.
NEGATIVE+: people within reach of the boom, signs, text on machines.
```
**S34** (= 03_K3 = 04_K0) · Ref: REF-EXC, 03_K2_final
```
BODY: Top-down aerial view, camera pointing straight down from about 40 m: a large levelled brown site; the axis of a future path is staked out with small wooden stakes and string in a gentle curve; the excavator is small in a corner; shadows fall to the right.
COMPOSITION 16:9: the staked curve runs diagonally from the lower right to the upper left; excavator in the upper right corner.
COMPOSITION 9:16: the staked curve runs vertically through the center of the frame.
```

### AKT 04 — `04-build`
**04_K1** · Ref: REF-PATH, S34_final
```
BODY: Top-down view from about 12 m: a park path under construction — excavated trench, compacted sub-base layer, steel edging strips being installed; regularly spaced planting pits beside the path; one or two workers in helmets, small in frame; shadows to the right.
COMPOSITION 16:9: path from lower right toward upper left as in the previous keyframe.
COMPOSITION 9:16: path vertical through the center.
NEGATIVE+: concrete paving blocks, road curbs, colored markers with text.
```
**04_K2** · Ref: REF-PATH, REF-FOREST, 04_K1_final
```
BODY: Low tracking view 0.6 m above a finished section of the path: compacted warm-beige crushed stone with flush steel edging, curving away to the right; levelled soil beside it; the forest line in the distance on the left.
COMPOSITION 16:9: 24–28 mm, the path enters at the bottom center and curves into the depth on the right; lower left is smooth soil (calm for text).
COMPOSITION 9:16: camera tilted about 45° down, the path vertical; at the top of the frame the end of the path with a planting pit.
```
**S45** (= 04_K3 = 05_K0) · Ref: REF-OP-HANDS, REF-LIME, 04_K2_final
```
BODY: Close shot at the end of the path: two hands in grey-and-orange work gloves hold the hessian-wrapped root ball of a young lime tree above a fresh planting pit; dark soil; warm backlight from the left.
COMPOSITION 16:9: camera at 0.5 m, 50 mm, hands at about 60% of the frame width; lower left dark soil.
COMPOSITION 9:16: hands and root ball centered between 25% and 55% of the frame height; the young trunk rises as a vertical axis.
NEGATIVE+: bare hands, plastic pots, printed bags.
```

### AKT 05 — `05-green`
**05_K1** · Ref: REF-OP-HANDS, REF-LIME, S45_final
```
BODY: Gloved hands press dark soil around the planted root ball; fine roots visible; in the sharp background, fresh lime leaves and grasses with glowing edges in warm backlight.
COMPOSITION 16:9: 50 mm, hands at about 60% of the width; lower left soil.
COMPOSITION 9:16: young trunk as the vertical axis, out-of-focus leaves at the top of the frame, hands between 35% and 55% of the frame height.
```
**05_K2** · Ref: REF-LIME, REF-PATH, REF-OP, 05_K1_final
```
BODY: A row of freshly planted young lime trees with three stakes each along the finished curved path; two workers far away, seen from behind; forest on the horizon on the left.
COMPOSITION 16:9: camera at 3 m, 35 mm; the row recedes from the right foreground into depth; lower left lawn and soil.
COMPOSITION 9:16: higher angle, the path vertical, the row of trees along it.
```
**S56** (= 05_K3 = 06_K0)
```
BODY: Full frame of out-of-focus fresh lime leaves very close to the lens, warm sunlight shining through gaps; soft, glowing, no sharp details.
COMPOSITION 16:9 / 9:16: leaves cover the whole frame, brighter gaps toward the upper left.
```

### AKT 06 — `06-park` (AI tylko jako fallback; preferowany REAL)
**06_K1** · Ref: REF-PATH, REF-FURN, REF-LIME, S56_final
```
BODY: A finished public park seen from about 3 m: the same curved crushed-stone path now lined by mature lime trees, a wooden bench on a black steel frame, lawns and soft perennial beds with ornamental grasses; a few people walking far away, tiny, no faces.
COMPOSITION 16:9: path enters lower center, curves right; calm upper area of sky through the trees.
COMPOSITION 9:16: top-down just above the tree crowns, path as a vertical line.
NEGATIVE+: playground equipment with branding, buildings dominating the frame, cars, close-up people.
```
**06_K2** · Ref: 06_K1_final, REF-FOREST
```
BODY: Aerial view from about 35 m: the whole park — curving paths, lime crowns, lawns, beds; the forest wall on the horizon on the left; clear sky in the upper quarter.
COMPOSITION 16:9: horizon at about 25% from the top, calm sky in the upper center for a headline.
COMPOSITION 9:16: top-down higher above the park, paths as graphic lines.
```
**06_K3** (poster, OG) · Ref: 06_K2_final
```
BODY: Same aerial view after a slow 20° orbit to the right; sun remains on the left; the park in full warm daylight.
COMPOSITION 16:9: as K2, balanced; works as a still image.
COMPOSITION 9:16: tilted up to the horizon: park in the lower half, forest and sky in the upper part.
```

### AKT 07 — `07-contact`
**07_K0** · Ref: REF-FURN, REF-PATH, REF-LIME, 06_K3_final
```
BODY: The same park at blue hour: the curved path, a bench and a slender black lamp post glowing warm; mature lime trees; the sky warmer near the horizon on the left; nobody in the scene.
COMPOSITION 16:9: lamp and bench at about 68% of the frame width; the left half dark and calm (space for the contact form).
COMPOSITION 9:16: lamp and bench between 55% and 85% of the frame height; the upper 45% is calm sky (space for a headline).
NEGATIVE+: moon, stars, lens flare from the lamp, people.
```

---

## 4. Segmenty image-to-video
Wspólnie: 24 fps, aspekt jak klatki wejściowe, najwyższa dostępna rozdzielczość, bez audio. Dla 9:16 ten sam opis ruchu z podmienionym CAMERA (kolumna „9:16”). Negatywy: GLOBAL_NEGATIVE + VIDEO_NEGATIVE + „NEG+”.

| Segment | First → Last | Czas | MOTION (EN) | CAMERA 16:9 (EN) | CAMERA 9:16 (EN) | NEG+ |
|---|---|---|---|---|---|---|
| 01_V1 | 01_K0 → S12 (opc. przez 01_K1) | 10 s | `Ground mist drifts slowly to the right; sunbeams stay stable; the forest opens onto a clearing where a worker stands by a dead spruce.` | `Slow, perfectly steady dolly-in about 3 m deep at 1.6 m height, constant speed, 35 mm, no tilt.` | `Slow steady push-in with a gentle tilt-up of about 5° along the tall trunk, 30 mm.` | `pulsing mist, moving sunbeams, worker turning toward camera` |
| 02_V1 | S12 → 02_K1 | 8 s | `The worker steps to the trunk, raises the chainsaw with both hands and begins the notch cut; first sawdust sprays.` | `Steady dolly-in from 12 m to 3 m, height lowering from 1.6 to 1.4 m, 35 mm, ease-out.` | `Steady push-in from the worker to a close shot of the hands on the saw.` | `face visible, chain spinning backwards` |
| 02_V2 | 02_K1 → 02_K2 | 8 s | `The guide bar sinks steadily and evenly into the wood; the chain runs in one constant direction; fine sawdust streams toward the camera.` | `Continuous slow push-in to the cutting point, ending in an extreme close-up, focus locked on the cut, no zoom.` | `Same push-in, bar diagonal through the center, sawdust falling downward.` | `bending bar, rubbery particles, particles reversing` |
| 02_V3 | 02_K2 → S23 | 3–4 s | `A dense burst of warm backlit sawdust flies toward the lens and fills the entire frame.` | `Camera holds still.` | `Camera holds still.` | `smoke, sparks` |
| 03_V1 | S23 → 03_K1 | 4–5 s | `The dust slowly settles and reveals an excavator bucket digging into the soil.` | `Almost static, very slight pull-back.` | `Static high angle, slight pull-back.` | `bucket morphing` |
| 03_V2 | 03_K1 → 03_K2 | 8 s | `The excavator keeps digging and lifts a load; the truck waits in the background; dust in backlight.` | `Smooth pull-back and rise from 2 m to 15 m, constant speed.` | `Smooth vertical rise keeping the steep downward angle.` | `extra cylinders, tracks moving wrong` |
| 03_V3 | 03_K2 → S34 | 5–6 s | `The site is seen from higher and higher until the view is straight down on the levelled ground and the staked path axis.` | `Crane-up to 40 m with a continuous tilt down to 90°.` | `Vertical rise to a top-down view, path axis vertical.` | `horizon wobble` |
| 04_V1 | S34 → 04_K1 | 6 s | `Descending toward the path under construction; workers small, moving calmly.` | `Top-down descent from 40 m to 12 m drifting along the path axis.` | `Top-down descent drifting up the frame along the vertical path.` | `growing objects, time-lapse` |
| 04_V2 | 04_K1 → 04_K2 | 8 s | `Continuing along the path from the unfinished section to the finished crushed-stone section with steel edging.` | `Descent to 0.6 m while tilting from 90° to 10° down, then tracking forward along the path; one continuous move.` | `Tilt from top-down to about 45° while moving along the path.` | `perspective jumps, path changing shape` |
| 04_V3 | 04_K2 → S45 | 5 s | `Low tracking to the end of the path where gloved hands hold a young lime tree above a planting pit.` | `Low steady tracking at 0.6 m, ending at 0.5 m in a close shot, 50 mm look.` | `Slow push-in to the hands and root ball.` | `bare hands` |
| 05_V1 | S45 → 05_K1 | 5 s | `The hands lower the root ball into the pit and press the soil around it.` | `Very slow push-in at 0.5 m.` | `Very slow push-in, trunk as vertical axis.` | `changing finger count` |
| 05_V2 | 05_K1 → 05_K2 | 8 s | `Revealing a row of freshly planted lime trees along the path; workers far away.` | `Smooth pull-back and crane-up to 3 m.` | `Vertical rise to a higher angle, path vertical.` | `shimmering leaves` |
| 05_V3 | 05_K2 → S56 | 3 s | `Out-of-focus lime leaves sweep across the lens and fill the frame.` | `Slow lateral move to the right past a branch.` | `Slow upward move through the branch.` | `sharp leaves, flicker` |
| 06_V1 | S56 → 06_K1 | 3–4 s | `The leaves slide out of frame and reveal the finished park.` | `Slow forward move out of the foliage at 3 m.` | `Rise upward through the canopy to a top-down view.` | `leaves morphing` |
| 06_V2 | 06_K1 → 06_K2 | 8 s | `The view rises over the whole park.` | `Smooth drone ascent from 3 m to 35 m with a slight tilt down.` | `Top-down ascent.` | `people close-up` |
| 06_V3 | 06_K2 → 06_K3 | 6 s | `Calm park in full daylight, people walking far away.` | `Slow orbit about 20° to the right at constant height.` | `Tilt up from top-down to the horizon.` | `sun moving to the right` |
| 07 | — | — | statyczny still (opcja 20 klatek: `Very slow 0.5 m dolly-in, lamp light steady.`) | | | `flickering lamp` |

**Tryb bez last frame** (narzędzie przyjmuje tylko first frame): generować dłuższy segment z first frame i opisem końca, a do keyframe dochodzić w postprodukcji (dissolve ostatnich 4–6 klatek do stilla — `SCENE_SPECIFICATIONS` §0.5).

---

## 5. Seedy, wersje, log
- Wersja `v###` rośnie przy każdej zmianie promptu, referencji lub parametrów; seed zapisujemy osobno (jeśli narzędzie go nie pokazuje: `sNA`).
- Plik promptu: `/assets-src/{act}/prompts/{act}_{K|V}{n}_{169|916}_v{###}.txt` — dokładnie to, co wysłano do narzędzia (po adapterze), plus nagłówek: data, narzędzie, model/wersja, parametry, referencje.
- Log: `/assets-src/_log/generations.csv` — kolumny w pliku. Status: `gen` (wygenerowane) → `pick` (kandydat) → `ok` (zaakceptowane przez użytkownika) / `rej`.
- Zaakceptowany plik kopiujemy jako `…_final.png` / `…_final.mp4`; wersja źródłowa i seed są w ASSET_MANIFEST.
- **Archiwum:** narzędzia znikają z rynku (DEEP_RESEARCH_AI_TOOLS §8) — po akceptacji pobrać od razu najwyższą jakość, nie trzymać tylko w chmurze narzędzia.

---

## 6. Adaptery na narzędzia (do uzupełnienia po E1)
Nie zakładam narzędzia. Po wyborze wypełniam kartę i przepisuję prompty z §3–§4 do jego składni. Cechy z researchu są orientacyjne i **niezweryfikowane w tej sesji** — sprawdzić w dokumentacji narzędzia przed generowaniem.

### 6.1 Karta adaptera (szablon)
```
Narzędzie / model / wersja:        [DO UZUPEŁNIENIA]
Plan i licencja komercyjna:        [DO UZUPEŁNIENIA — kto jest licencjobiorcą: wykonawca czy firma Wojtka]
Znak wodny / C2PA / SynthID:       [DO UZUPEŁNIENIA]
Still: max referencji, aspekty, rozdzielczość:  [ ]
Wideo: first frame / last frame / keyframes pośrednie:  [ ]
Wideo: długości, fps, rozdzielczość, aspekty (czy natywne 9:16):  [ ]
Negatyw: osobne pole / w treści („Avoid: …”) / brak:  [ ]
Kamera: tekst / presety / ścieżka:  [ ]
Seed: dostępny / stały / brak:  [ ]
Limit długości promptu:  [ ]
Eksport: kodek, bitrate, możliwość pobrania PNG/ProRes:  [ ]
Koszt jednostkowy (still / sekunda wideo):  [ ]
Reguły przepisania promptu: [np. łączenie BODY+COMPOSITION w jeden akapit, skrócenie GLOBAL_STYLE, mapowanie CAMERA na preset]
```

### 6.2 Reguły przepisywania (dowolne narzędzie)
1. Jeśli brak pola negatywnego: dopisać na końcu `Avoid: …` z 8–12 najważniejszymi pozycjami (tekst/logo, twarz, deformacje rąk, morfing, migotanie + NEG+ ujęcia).
2. Jeśli limit długości: kolejność ważności = BODY → COMPOSITION → CAMERA → ACT_LOOK → GLOBAL_STYLE (skrócony do 1 zdania).
3. Jeśli kamera tylko z presetów: wybrać preset najbliższy (dolly in / crane up / orbit / static) i usunąć opis kamery z treści, żeby się nie kłócił.
4. Jeśli brak natywnego 9:16: generować 16:9 w 4K i kadrować pion **tylko** gdy kompozycja 9:16 z §3 da się uzyskać cropem; inaczej outpainting stilla 9:16 i osobne i2v.
5. Referencje: zawsze REF-OP/REF-SAW/REF-EXC tam, gdzie obiekt jest w kadrze, + poprzednia zaakceptowana klatka.

### 6.3 Kandydaci z researchu (orientacyjnie, niezweryfikowane)
| Kategoria | Narzędzia wymienione w DEEP_RESEARCH_AI_TOOLS | Co sprawdzić |
|---|---|---|
| Stills z wieloma referencjami | Nano Banana 2, Kling 4.0 Image, Seedream 5.0, FLUX.2 (lokalnie) | liczba referencji, 9:16, licencja |
| Wideo first/last frame | Kling 4.0, Veo 3.1, Gemini Omni 1.2 Flash, Luma Ray3.2, Seedance 2.5 | last frame, 9:16, cena/s, licencja (Seedance — spór prawny) |
| Lokalnie | Wan 3.0 (ComfyUI, GPU ≥ 24 GB) | sprzęt użytkownika |
| Poprawki lokalne | Runway Aleph 2.0 | koszt |
| Post | Topaz Video, DaVinci Resolve, RIFE/FILM | licencja Topaz (próg przychodu) |

Karty wypełnione: 6.4 (test darmowej ścieżki, D-022). Narzędzie produkcyjne nadal niewybrane.

### 6.4 Karta: Wan 2.2 TI2V-5B + FLUX.1 schnell (Colab T4, diffusers) — TEST aktu 01
Notatnik: `assets-src/_tools/act01_free_ai_test.ipynb` · instrukcja: `docs/TEST_DARMOWE_AI.md` · źródła: INTEGRATION_LOG D-022.
```
Narzędzie / model / wersja:   diffusers 0.43.0 · Wan-AI/Wan2.2-TI2V-5B-Diffusers (WanImageToVideoPipeline, expand_timesteps=true)
                              · black-forest-labs/FLUX.1-schnell (FluxPipeline, NF4 bitsandbytes 0.50.2)
Plan i licencja komercyjna:   oba Apache 2.0, 0 zł; Wan: autorzy nie roszczą praw do wyników; FLUX: repo gated (akceptacja na HF)
Znak wodny / C2PA / SynthID:  brak (open weights) → oznaczenie „Wizualizacja” po naszej stronie
Still:                        tylko tekst (brak referencji obrazowych w tym teście); 1280×704 / 704×1280 (= natywne Wan); 4 kroki, guidance 0
Wideo:                        first frame TAK; last frame — parametr `last_image` istnieje w WanImageToVideoPipeline, dla TI2V-5B niesprawdzony [W]
Wideo: długość/fps/rozdz.:    num_frames = 4k+1 (49 / 97 / 121), 24 fps, 1280×704 lub 704×1280 (natywny pion)
Negatyw:                      Wan — osobne pole (GLOBAL_NEGATIVE + VIDEO_NEGATIVE + NEG+); FLUX schnell — brak (zakazy jako zdania pozytywne)
Kamera:                       tylko tekst
Seed:                         stały (torch.Generator("cpu").manual_seed)
Limit długości promptu:       FLUX: CLIP 77 tokenów (krótki prompt) + T5 256 tokenów (pełny); Wan: 512 tokenów
Eksport:                      klatki PNG → MP4 H.264 crf 12 (ffmpeg); latenty .pt (można dekodować ponownie)
Koszt:                        0 zł; czas GPU Colab/Kaggle (limity [W])
Reguły przepisania:           FLUX: BODY → COMPOSITION → ACT_LOOK → GLOBAL_STYLE skrócony; CLIP dostaje 1-zdaniowe streszczenie
                              Wan: MOTION + CAMERA(16:9|9:16) + ACT_LOOK + CONSISTENCY; segment testowy bez polany/operatora (S12 poza testem)
```
