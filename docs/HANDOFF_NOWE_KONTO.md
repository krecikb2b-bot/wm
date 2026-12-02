# Prompt startowy dla nowej sesji (inne konto / inne urządzenie)

Wklej całą ramkę poniżej jako pierwszą wiadomość w Claude Code, po sklonowaniu repozytorium i `npm install`.

```
Przejmujesz projekt strony firmy Wojtka Myśliwca (wycinka drzew, roboty ziemne, zagospodarowanie terenu, nasadzenia, parki). Komunikacja ze mną po polsku. Pracuj konkretnie, krótko raportuj, nie zmyślaj stanu prac — jeśli czegoś nie sprawdziłeś, napisz to wprost.

Przeczytaj najpierw: CLAUDE.md, docs/HANDOFF_NOWE_KONTO.md (sekcja „Stan na przekazanie”), docs/ORIGINAL_BRIEF.md rozdz. 2–3 (wizja i 7 aktów), docs/PROMPTY_FILMOW.md, docs/IMAGE_SEQUENCE_ENGINE.md §8 (import filmów).

Zasady twarde:
- Danych firmy nie wymyślaj: placeholdery [DO POTWIERDZENIA: …] (lista w content/site.ts i docs/OPEN_QUESTIONS.md).
- Budżet 0 zł. Nie uruchamiaj żadnych zewnętrznych GPU/chmur bez mojej zgody i bez limitu czasu. Filmy robię SAM w osobnym programie z docs/PROMPTY_FILMOW.md — Ty ich nie generujesz.
- Zanim uruchomisz agentów/subagentów, powiedz ile i po co. Pilnuj zużycia limitów.
- Nie blokuj scrolla, treść w HTML, canvas tylko jako tło, mobile od początku.

Pierwsze zadania (po kolei, każde zamknij buildem i podglądem):
1. `npm run build` i `npm run preview` → przejdź całą stronę / na desktopie (1440×900) i telefonie (390×844). Napraw: na wąskim ekranie licznik „01 / 07” nachodzi na nagłówek hero (components/site/ActSection.tsx / ProgressRail.tsx). Sprawdź czytelność tekstu na tłach każdego aktu.
2. Sprawdź importer filmów: `npm run import:video -- --act 01-forest --desktop <plik.mp4> --out <katalog tymczasowy>` (opis w IMAGE_SEQUENCE_ENGINE.md §8). Był napisany, ale nie został przeze mnie przetestowany do końca.
3. Podłącz sekwencje klatek do tła aktów: gdy dla aktu istnieją klatki w public/seq/{act}/ (manifest), ActBackground ma rysować je silnikiem lib/sequence zamiast sceny proceduralnej z lib/fx (TODO w lib/fx/scenes/index.ts). Bez klatek — scena proceduralna jak teraz.
4. `npm run test:lab -- --strict` (silnik: poprawki FIX-1/FIX-3/FIX-7 są w kodzie, pełny przebieg testów nie został dokończony).
5. Gdy dostarczę filmy (MP4, 16:9 i 9:16, nazwy jak w PROMPTY_FILMOW.md), zaimportuj je do odpowiednich aktów i sprawdź płynność przewijania w obie strony.
```

---

## Stan na przekazanie (2026-12-02, sprawdzony)

**Działa (sprawdzone w przeglądarce na `next dev`, desktop):**
- Strona `/`: nagłówek z menu, hero „Kształtujemy teren. Zostawiamy zieleń.”, akty 02–06 z tekstem animowanym przy scrollu, Usługi, Jak pracujemy, Realizacje (placeholdery), FAQ, Kontakt z formularzem mailto, stopka. Pliki: `app/page.tsx`, `components/site/*`, `content/site.ts`.
- Tła 7 aktów rysowane w kodzie (Canvas 2D, sterowane scrollem w obie strony): `components/visual/index.tsx`, `lib/fx/*`.
- Silnik sekwencji klatek (Canvas + Web Worker) z testową sekwencją na `/lab`: `lib/sequence/*`, `components/story/Stage.tsx`.
- `npx tsc --noEmit` i `npx eslint .` — czyste.

**Niesprawdzone / niedokończone:**
- `npm run build` po dodaniu strony — nie uruchomiony.
- Widok mobilny: licznik „01 / 07” nachodzi na nagłówek hero (widziane przy szerokości ~800 px).
- Importer `scripts/import-video.mjs` (`npm run import:video`, `ffmpeg-static`) — napisany, nieprzetestowany do końca.
- Pełne testy silnika `test:lab --strict` po poprawkach FIX-1/3/7 — przerwane.
- Brak prawdziwych filmów; tła są proceduralne. Fonty z CREATIVE_DIRECTION (Fraunces, Inter Tight) nie są wczytane — działa fallback systemowy.
- Wszystkie dane firmy to placeholdery; strona ma `noindex`, dopóki nie ma nazwy firmy.

**Filmy (robi właściciel w osobnym programie):** `docs/PROMPTY_FILMOW.md` — 16 filmów + 1 obraz, każdy w 16:9 i 9:16. Kolejność = kolejność aktów. Jeśli program przyjmuje obraz startowy, dawać ostatnią klatkę poprzedniego filmu jako pierwszą następnego.

**Porzucone:** test darmowego AI na Kaggle (D-021–D-023 w `docs/INTEGRATION_LOG.md`) — nie kontynuować. Wyniki testów nie są w repozytorium.

## Uruchomienie po sklonowaniu
```
npm install
npm run dev        # http://localhost:3000  (strona)  i  /lab/  (silnik)
npm run build
npm run preview    # statyczny podgląd out/ na http://localhost:4173
```
Wymagany Node.js 22+ (projekt robiony na Node 24).
