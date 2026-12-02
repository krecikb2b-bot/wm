# Strona-wizytówka: Łukasz Pawlik, wykończenia wnętrz, Mikołów

Wspólny brief dla trzech sesji pracujących równolegle w tym folderze. Czytaj go w całości przed pracą.

## Cel i odbiorca

- Łukasz Pawlik: wykończenia wnętrz (ściany, gładzie, malowanie, sufity g-k, podłogi, listwy, płytki), Mikołów i okolice do 25 km, własny sprzęt, doświadczenie od 2012.
- Klient: zwykli ludzie z Polski, małe mieszkania (M2, M3), małe projekty, odświeżenie jednego pokoju. Mają czuć: „to dla mnie, nie za drogie, ten gość przyjedzie i zrobi porządnie”.
- Wszystkie dane są wymyślone (decyzja właściciela). Jedyne źródło danych to `src/config.js`. Nie wpisuj telefonu, cen ani adresu na sztywno w HTML.
- **Nie wymyślamy opinii klientów, ocen gwiazdkowych ani liczby zadowolonych klientów.** Fałszywe opinie są w Polsce nielegalne (dyrektywa Omnibus, UOKiK). Zamiast nich pokazujemy fakty: gwarancję 24 mies., bezpłatną wycenę, własny sprzęt i rok startu.

## Koncepcja: podróż 3D przez remont

Przewijanie prowadzi kamerę przez małe mieszkanie (ok. 38 m²: przedpokój, pokój, łazienka). Mieszkanie jest najpierw w stanie „przed”, a na oczach widza zmienia się w „po”. Etapy w tej kolejności (`etapy` w `src/config.js`):

| id | Co widać w 3D | Treść obok (HTML) |
|---|---|---|
| `przed` | Wejście przez drzwi. Odpryski farby, plamy, stare panele, goła żarówka, przytłumione światło | Hero: h1 „Wykończenia wnętrz w Mikołowie”, fakt (np. bezpłatna wycena, start w 2–3 tyg.), przycisk Zadzwoń |
| `sciany` | Ubytki się wypełniają, gładź się wygładza (szlifierka, lekki pył), kolor farby rozlewa się po ścianie | Gładzie i malowanie, ceny od |
| `sufit` | Rosną profile, wskakują płyty g-k, zapalają się linie LED | Sufity podwieszane i oświetlenie |
| `podloga` | Stare panele odlatują, rozwija się podkład, nowe deski układają się jedna po drugiej, dochodzą listwy | Panele, winyl, listwy |
| `lazienka` | Krótki skręt do łazienki, płytki układają się w rząd | Płytki |
| `po` | Kamera się cofa, ciepłe światło dzienne, kilka mebli, gotowe mieszkanie | Odświeżenie pokoju od 1 900 zł, kontakt |

Styl: jasny, ciepły. Biel, beż, jasny dąb, jeden akcent: zieleń butelkowa ok. `#2f5d4a`. Żadnego fioletu. Typografia: Figtree (Google Fonts), sentence case, bez wykrzykników.

Treść według zasad tasteskill (`_tasteskill/references/copy.md`, `system.md`): prosto, rzeczowo, nagłówki z rzeczownikiem, przyciski „czasownik + rzecz” („Zadzwoń teraz”, „Wyślij zdjęcia pokoju”). Świadomie łamiemy jedną regułę tasteskill, tę o braku animacji sterowanych scrollem: ruch 3D zależny od scrolla jest istotą tej strony.

## Stos

Vite + vanilla Three.js + GSAP ScrollTrigger + Lenis (już w `package.json`). Wynik budowania to statyczny `dist/` plus `kontakt.php` (hosting home.pl lub nazwa.pl ma PHP). Bez frameworka.

## Podział plików (żelazna zasada: dotykasz tylko swoich)

| Sesja | Pliki | 
|---|---|
| **A: scena 3D** | `src/scene/**`, `public/fallback/**`, `public/models/**` |
| **B: strona i treść** | `index.html`, `polityka-prywatnosci.html`, `src/main.js`, `src/ui/**`, `public/kontakt.php`, `public/favicon*`, `vite.config.js` |
| **C: hosting i wdrożenie** | `deploy/**`, `.gitignore`, sekcja `devDependencies` (tylko `npm i -D` dla narzędzi deploy) |

`src/config.js` i ten plik zmienia tylko sesja główna (lub właściciel).

## Umowa między A i B

- Sesja B w `index.html` daje `<canvas id="scene">` przypięty `position: fixed` pod treścią, oraz po jednej sekcji na etap: `<section data-stage="przed">` … `<section data-stage="po">`, w kolejności z `etapy`.
- Sesja A eksportuje z `src/scene/index.js`:
  ```js
  export async function mountJourney(canvas, { sections, reducedMotion }) // -> { ok: boolean, destroy() }
  ```
  `sections` to `document.querySelectorAll('[data-stage]')`. Sesja A sama wiąże scroll (ScrollTrigger + Lenis) z kamerą i postępem etapów. Lenis tworzy sesja A i jest jedna instancja na stronę.
- Jeśli WebGL nie działa, urządzenie jest słabe albo `prefers-reduced-motion` jest włączone, `mountJourney` zwraca `{ ok: false }`. Wtedy B pokazuje w każdej sekcji statyczny obraz `public/fallback/<id>.webp`, który A renderuje ze swojej sceny (zrzut kamery z każdego etapu).
- `src/main.js` (sesja B) robi tylko: `import { mountJourney } from './scene/index.js'` i wywołuje ją po załadowaniu. Dopóki A nie skończy, B może użyć zaślepki, ale nie tworzy jej w `src/scene/`.

## Wydajność (cel)

- Telefon ze średniej półki: 50+ fps, `devicePixelRatio` maks. 1.5 na mobile, 2 na desktop.
- Geometria proceduralna (z kodu), bez ciężkich modeli. Jeśli GLB, to Draco, poniżej 1,5 MB łącznie.
- Pierwszy ekran czytelny przed załadowaniem 3D (tekst HTML, nie w canvasie). LCP poniżej 2,5 s.

## Kontakt (główna akcja)

1. Zadzwoń (`tel:`): w nawigacji, w hero, w finale i na stałym pasku na telefonie.
2. Formularz „Oddzwonię w 24 h”: imię, telefon, miejscowość, co do zrobienia, 1–3 zdjęcia pomieszczenia (jpg/png/heic, maks. 8 MB łącznie), zgoda RODO. Wysyłka `POST` do `kontakt.php`, który wysyła maila na adres z konfiguracji serwera i robi walidację, limit rozmiaru i honeypot. Bez udawanego „wysłano”.
3. WhatsApp (`wa.me`) i Messenger (gdy link w configu niepusty).

## Hosting

home.pl albo nazwa.pl (do potwierdzenia w panelu). Właściciel sam loguje się w panelu w przeglądarce. Hasła FTP i panelu wpisuje tylko on: do pliku `deploy/.env.deploy` (nigdy do czatu, nigdy do repo) albo bezpośrednio w panelu. Każda publikacja na żywą domenę wymaga jego wyraźnego „tak”.
