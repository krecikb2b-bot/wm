# TECHNICAL_ARCHITECTURE

Status: v1 · 2026-12-01 · Właściciel: AGENT 03 (decyzje końcowe: AGENT 01)
Uzasadnienia, liczby i źródła: `DEEP_RESEARCH_TECH.md`. Tu są tylko decyzje.

## 1. Stack (decyzja)
| Warstwa | Wybór | Dlaczego |
|---|---|---|
| Framework | **Next.js (App Router), `output: 'export'`** | strona statyczna, pre-render HTML (SEO), łatwy hosting; podstrony realizacji/usług jako SSG |
| UI | React + TypeScript (strict) | standard, typy dla manifestu i silnika |
| Style | Tailwind CSS v4 (tokeny z `CREATIVE_DIRECTION`) | szybkie, spójne; canvas poza Tailwindem |
| Animacja | GSAP + ScrollTrigger + `@gsap/react` (`useGSAP`) | dojrzały scrub, darmowy komercyjnie **[W] potwierdzić licencję na gsap.com** |
| Obraz | Canvas 2D + Web Worker + `createImageBitmap` | najprostsze, najlepiej wspierane; WebGL niepotrzebny dla sekwencji 2D |
| Formaty | WebP (bazowo) + AVIF (test w prototypie) | AVIF mniejszy, ale wolniej dekoduje — decyzja po pomiarze |
| Formularz | Server action niedostępny przy static export → endpoint zewnętrzny (np. Formspree/Resend przez funkcję hostingu) **[W] wybór na etapie 6** | |
| Bez w MVP | Three.js, Lenis, WebCodecs, normalizeScroll | patrz research §2–4 |

Wersje: przed instalacją `npm view next react gsap @gsap/react tailwindcss version` i zapisać w `INTEGRATION_LOG.md`.

## 2. Struktura repo
```
/app
  layout.tsx            fonty, meta, JSON-LD (LocalBusiness), OG
  page.tsx              Story + część ofertowa + kontakt
  realizacje/[slug]/    SSG z /content/projects/*.json (tylko prawdziwe)
  uslugi/[slug]/        SSG z /content/services/*.json
  polityka-prywatnosci/
/components
  story/  Stage.tsx  Act.tsx  ActText.tsx  ChapterIndicator.tsx  SkipIntro.tsx
  ui/     Button  Nav  MobileActionBar  ServiceIndex  ProjectIndex  ContactForm
/lib/sequence
  engine.ts  manifest.ts  capability.ts  loader.worker.ts  protocol.ts  cache.ts  renderer.ts  perf.ts  types.ts  (opis: IMAGE_SEQUENCE_ENGINE.md)
/content   services/  projects/  site.json (dane firmy — placeholdery [DO POTWIERDZENIA])
/public/seq/{act}/{desktop|mobile}/{act}_{0000}.webp   + poster.webp (numeracja od 0000), act.json per akt
/scripts   gen-testseq.mjs  build-manifest.mjs  serve-out.mjs  (później: extract-frames.sh, encode.sh)
/assets-src  (poza repo/LFS) mastery PNG/TIFF, prompty, klatki kluczowe
/docs      cała dokumentacja projektu
```

## 3. Manifest sekwencji (`/public/seq/manifest.json`, generowany skryptem)
```ts
type SequenceManifest = {
  version: 1;
  acts: Array<{
    id: "01-forest" | "02-cut" | "03-earth" | "04-build" | "05-green" | "06-park" | "07-contact";
    frameCount: number;              // identyczny dla desktop i mobile
    fallbackColor: string;           // tło przed załadowaniem
    variants: Record<"desktop" | "mobile", {
      urlPattern: string;            // "/seq/02-cut/desktop/02-cut_{0000}.webp"
      width: number; height: number;
      poster: string;                // statyczny kadr (tier C + LCP)
      focal: { x: number; y: number }; // 0..1, punkt ogniskowy dla cover-fit
      bytesTotal: number;
    }>;
    isAI: boolean;                   // → podpis „Wizualizacja”
  }>;
};
```

## 4. Silnik sekwencji (moduły)
1. **capability.ts** → tier `A | B | C`: C przy `prefers-reduced-motion`, `saveData`, `deviceMemory ≤ 2`, brak `createImageBitmap`; B przy `deviceMemory ≤ 4` / `hardwareConcurrency ≤ 4` / wolne łącze; reszta A. Wariant `desktop|mobile` z proporcji ekranu (pion → mobile).
2. **loader.worker.ts** → `fetch` → `Blob` (cache L1) → `createImageBitmap` na żądanie → transfer do main thread.
3. **cache.ts** → L1: blob-y (limit MB), L2: okno zdekodowanych bitmap (A: 24, B: 12–16) wokół bieżącej klatki, wypychane z `bitmap.close()`.
4. **Kolejność ładowania** → poster → co 8. klatka → co 4. → co 2. → wszystkie; priorytet wokół bieżącej klatki i w kierunku scrolla; akt N+1 od 50% aktu N; akty dalej niż ±1 zwalniane z L2.
5. **renderer.ts** → jeden canvas, bufor = CSS size × `min(DPR, cap)` (cap 1.5 desktop / 2 mobile), ograniczony rozdzielczością źródła; cover-fit z `focal`; rysuje tylko przy zmianie klatki (`gsap.ticker`); `nearestLoaded(target)`.
6. **Act/ScrollTrigger** → na sekcję: `scrub: 0.5`, `onUpdate` → `engine.setTarget(actId, progress)`; `onToggle` → aktywny akt.
7. **perf.ts** → okna ~2 s scrolla: p75 czasu klatki > 1,9 × bazowy odstęp rAF (mierzony bez scrolla, min. 60 Hz) lub p75 dekodowania > 40 ms; 2 kolejne złe okna → obniżenie tieru w locie; bez pomiaru w ukrytej karcie; jednorazowy powrót B → A po ~10 s dobrych pomiarów (FIX-3, D-025).
8. **Fallback (tier C)** → `<picture>` z posterem per akt, przejścia opacity, te same teksty.
9. **Błędy** → klatka nie doszła: retry ×2, potem pomijamy (nearestLoaded); cały akt nie doszedł: poster.

## 5. Szkic API
```ts
const engine = createSequenceEngine({ canvas, manifest, tier, variant });
engine.setTarget(actId, progress /*0..1*/);
engine.preloadAct(actId, { priority: "high" | "low" });
engine.releaseAct(actId);
engine.onTierChange(cb);
engine.destroy();
```

## 6. iOS / mobile
Scena `h-svh` (nie `dvh`), `ScrollTrigger.config({ ignoreMobileResize: true })`, jeden canvas, `close()` bitmap, ścieżka awaryjna dla Safari < 17 → tier C. Tryb niskiego zasilania (30 fps) musi wyglądać dobrze → bez interpolacji obrazu.

## 7. SEO / a11y / CWV
- Cała treść w HTML; canvas `aria-hidden="true"`; obrazy aktów mają opisy w tekście sekcji.
- LCP = poster aktu 01 jako `<img fetchpriority="high">` → canvas przejmuje po 1. narysowanej klatce.
- CLS 0: stała wysokość sceny, fonty `display: swap` + metryczne fallbacki.
- INP: praca na main thread = `drawImage` + lekka logika; dekodowanie w Workerze.
- Klawiatura: skip-link, focus visible, menu z pułapką fokusu, wskaźnik rozdziałów jako przyciski.
- Meta, OG (kadr z aktu 06), JSON-LD `LocalBusiness` / `HomeAndConstructionBusiness` z danymi **tylko potwierdzonymi**, `areaServed` po B11.

## 8. Pipeline assetów (skrypty)
master (PNG/TIFF, 24/25 fps) → `extract-frames.sh` (ffmpeg, wybór co n-tej klatki do docelowej liczby) → resize desktop 1600×900 / mobile 720×1280 → `encode.sh` (WebP q≈72–80, AVIF test) → `build-manifest.ts` (liczy klatki, bajty, sprawdza zgodność liczby klatek desktop/mobile).

## 9. Budżety i kryteria (do potwierdzenia w prototypie)
| Metryka | Cel |
|---|---|
| Pierwsze wrażenie (transfer) | ≤ 1,5 MB desktop / ≤ 0,8 MB mobile |
| LCP (4G, średni telefon) | ≤ 2,5 s |
| CLS | ≤ 0,05 |
| Czas klatki przy scrollu | p75 ≤ 16,7 ms desktop, ≤ 33 ms mobile |
| Pamięć L2 | ≤ ~140 MiB desktop / ≤ ~60 MiB mobile |
| Łączna waga sekwencji | ~35 MB desktop / ~13 MB mobile (ładowana stopniowo) |
