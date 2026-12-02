# Publikacja strony na home.pl: instrukcja dla właściciela

Strona to katalog `dist/` (wynik `npm run build`) plus formularz `kontakt.php`.
Skrypt `npm run deploy` wysyła je przez szyfrowane FTP (FTPS) na serwer home.pl.
Aktualny stan konta opisuje [STAN-HOSTINGU.md](STAN-HOSTINGU.md).

Zasada: hasła wpisujesz tylko Ty, w panelu home.pl albo w pliku `deploy/.env.deploy` na swoim komputerze. Nigdy nie wklejaj ich do czatu ani maila.

---

## Krok 1. Przypisz domenę do serwera (jednorazowo)

1. Zaloguj się na https://panel.home.pl.
2. **Usługi WWW** → `serwer2611888` → **Przypisz domenę do serwera** → **Przypisz**.
3. Wybierz `pawlikremonty.pl`, zaznacz też `www.pawlikremonty.pl`.
4. Gdy panel zapyta o katalog, wpisz `/pawlikremonty.pl` (albo zostaw propozycję panelu i zapisz, jaką nazwę ma katalog).
5. Odczekaj do kilku godzin, aż DNS się rozejdzie (zwykle 15–60 minut).

## Krok 2. Włącz SSL (jednorazowo)

1. **Certyfikaty SSL** → bezpłatny certyfikat (Let's Encrypt / SSL Basic) dla `pawlikremonty.pl` i `www.pawlikremonty.pl`.
2. Gdy status zmieni się na „aktywny”, strona działa pod `https://`. Plik `.htaccess` przekierowuje ruch z `http://` i z `www` na `https://pawlikremonty.pl`.

## Krok 3. Konto FTP do wdrożeń (jednorazowo, zalecane)

1. **Usługi WWW** → `serwer2611888` → **Konta FTP** → **Utwórz**.
2. Login np. `deploy`, katalog: `/pawlikremonty.pl`, hasło: wymyśl własne (długie, losowe).
3. Panel pokaże pełny login (np. `deploy@pawlikremonty.pl` albo `deploy.serwer2611888`). Zapisz go.

Możesz też użyć głównego loginu serwera `serwer2611888`, ale wtedy plik `.env.deploy` daje dostęp do całego serwera.

## Krok 4. Skrzynka na zgłoszenia z formularza (jednorazowo)

1. **Poczta** → **Utwórz skrzynkę e-mail** → `kontakt@pawlikremonty.pl`, hasło własne.
2. W folderze projektu skopiuj `deploy/kontakt.config.php.example` jako `deploy/kontakt.config.php` i sprawdź adres w `'to'`.
   Wdrożenie wyśle ten plik obok `kontakt.php`. Z przeglądarki nie da się go otworzyć.

## Krok 5. Uzupełnij `deploy/.env.deploy` (jednorazowo)

1. Skopiuj `deploy/.env.deploy.example` jako `deploy/.env.deploy`:

   ```powershell
   Copy-Item deploy\.env.deploy.example deploy\.env.deploy
   ```

2. Otwórz `deploy/.env.deploy` w Notatniku i wpisz:
   - `FTP_USER`: login z kroku 3,
   - `FTP_PASSWORD`: hasło z kroku 3 (wpisujesz tylko Ty),
   - `FTP_REMOTE_DIR`: `/` dla konta ograniczonego do katalogu domeny, `/pawlikremonty.pl` dla głównego loginu.
3. Zapisz. Ten plik nie trafia do repozytorium ani na serwer.

## Krok 6. Sprawdź, co zostanie wysłane (bezpiecznie)

```powershell
npm run build
```

```powershell
npm run deploy -- --dry-run
```

Skrypt łączy się z serwerem i wypisuje listę:
- `+ nowy`: pliki, których na serwerze nie ma,
- `~ zmieniony`: pliki, które się zmieniły,
- pliki na serwerze spoza strony (np. startowe od home.pl). **Zostają na serwerze**, chyba że dodasz `--prune`.

W trybie `--dry-run` nic nie jest wysyłane ani usuwane.

## Krok 7. Publikacja

```powershell
npm run deploy
```

Skrypt pokaże tę samą listę i zapyta: `Opublikować na https://pawlikremonty.pl? Wpisz "tak"`.
Najpierw wysyła zasoby (`assets/`, obrazy), na końcu `index.html`, `kontakt.php` i `.htaccess`, żeby odwiedzający nie trafili na pół starą, pół nową stronę.

Przy pierwszej publikacji warto usunąć pliki startowe home.pl (np. stary `index.php` czy `index.html` z reklamą):

```powershell
npm run deploy -- --dry-run --prune
```

Sprawdź listę `- usunę`, a potem:

```powershell
npm run deploy -- --prune
```

`--prune` nigdy nie usunie `.well-known/` (certyfikat SSL), `cgi-bin/`, `stats/`, `logs/` ani `kontakt.config.php`. `.user.ini` jest w paczce i zawsze jest wysyłany z `deploy/`.

## Krok 8. Sprawdź formularz po pierwszej publikacji

Na https://pawlikremonty.pl wyślij formularz w tych wariantach i sprawdź skrzynkę `kontakt@`:

1. Bez zdjęć: mail przychodzi, w treści jest imię, telefon, miejscowość i opis.
2. Z 1 zdjęciem: zdjęcie jest w załączniku.
3. Z 3 zdjęciami: wszystkie trzy są w załącznikach.
4. Zdjęcia łącznie ponad 8 MB: formularz odmawia z czytelnym komunikatem, mail nie przychodzi.
5. Z wyłączonym JavaScriptem w przeglądarce: wysyłka działa i pokazuje się strona z potwierdzeniem.

Jeśli przy dużych zdjęciach pojawia się pusta strona albo błąd 413/500, sprawdź w panelu, czy PHP widzi limity z `.user.ini` (`upload_max_filesize` 10M, `post_max_size` 12M). Nowe ustawienia `.user.ini` mogą zacząć działać dopiero po kilku minutach.

## Kolejne zmiany na stronie

```powershell
npm run build
```

```powershell
npm run deploy
```

Wysyłane są tylko zmienione pliki: skrypt trzyma na serwerze `.deploy-manifest.json` z sumami kontrolnymi.

---

## Co jest w tym folderze

| Plik | Do czego |
|---|---|
| `deploy.mjs` | skrypt wdrożenia (`npm run deploy`) |
| `.env.deploy.example` | wzór danych FTP. Kopię `.env.deploy` uzupełniasz sam |
| `.htaccess` | wysyłany na serwer: HTTPS, bez `www`, kompresja, cache, nagłówki bezpieczeństwa, blokada plików wewnętrznych |
| `.user.ini` | wysyłany na serwer: limity PHP dla zdjęć z formularza (10 MB plik, 12 MB całość) |
| `kontakt.config.php.example` | wzór konfiguracji formularza (adres skrzynki, nadawca, limity zdjęć, telefon w komunikacie błędu) |
| `STAN-HOSTINGU.md` | co jest na koncie home.pl i co trzeba włączyć |

## Opcje skryptu

| Opcja | Działanie |
|---|---|
| `--dry-run` | tylko lista zmian, nic nie wysyła |
| `--prune` | usuwa z serwera pliki, których nie ma w paczce (z wyjątkami wyżej) |
| `--yes` | bez pytania „tak” (np. drugie wdrożenie po sprawdzonym `--dry-run`) |
| `--verbose` | pełny log rozmowy z serwerem FTP (hasło jest ukryte) |

## Gdy coś nie działa

- **„Brak pliku deploy/.env.deploy”**: wykonaj krok 5.
- **„Nie udało się połączyć” / 530 Login incorrect**: zły login albo hasło. Sprawdź w panelu w „Konta FTP”. Możesz tam ustawić nowe hasło.
- **„Na serwerze nie ma katalogu …”**: dla konta ograniczonego do katalogu domeny ustaw `FTP_REMOTE_DIR=/`.
- **Błąd TLS / certyfikatu**: ustaw `FTP_SECURE=implicit` i `FTP_PORT=990`.
- **Strona pokazuje błąd 500 po wdrożeniu**: najpewniej `.htaccess`. Usuń go z serwera w menedżerze plików home.pl i daj znać.
- **Formularz nie wysyła maili**: sprawdź, czy skrzynka z kroku 4 istnieje i czy `deploy/kontakt.config.php` został wysłany (jest na liście przy `--dry-run`).
