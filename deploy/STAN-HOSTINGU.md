# Stan hostingu (home.pl)

Sprawdzone 2026-12-01 w panelu `cp.home.pl` (tylko odczyt, nic nie zmieniano) oraz przez publiczny DNS (8.8.8.8).
Hasła nie są tu zapisane i nie mają być.

## Konto

| | |
|---|---|
| Operator | home.pl |
| ID konta | 1788527 |
| Saldo / zaległości | 0,00 zł, wszystkie zamówienia opłacone |
| Użytkownicy panelu | 1 (właściciel konta) |

## Domena

| | |
|---|---|
| Domena | **pawlikremonty.pl** |
| Status | aktywna, wygasa **1 grudnia 2027** |
| Hosting DNS | włączony w home.pl, NS: `dns.home.pl`, `dns2.home.pl`, `dns3.home.pl` |
| Rekordy DNS w panelu | utworzone przez home.pl przy przypisaniu domeny |
| Publiczny DNS | od 2026-12-01 ok. 12:30: `pawlikremonty.pl` A → 46.242.246.96, `www` CNAME → `pawlikremonty.pl`, MX 10 `pawlikremonty.pl` |
| Przypisana do serwera WWW | **tak** (od 2026-12-01): katalog `/pawlikremonty.pl`, podkatalog z separacją serwisu |

Przed przypisaniem domeny (punkt 1 niżej) strefa DNS była pusta i domena nigdzie nie prowadziła. Rekordy A, www i MX home.pl utworzyło samo.

## Pakiet hostingowy

| | |
|---|---|
| Usługa | **Hosting Biznes Apache**, subskrypcja 8636693, wygasa za 365 dni (ok. 1.12.2027) |
| Serwer | `serwer2611888`, główny adres `serwer2611888.hosting-home.pl` (IP 46.242.246.96) |
| Przestrzeń | 100 GB (WWW 0/20 GB, poczta 0/80 GB), 12 plików na serwerze (pliki startowe home.pl) |
| Serwer WWW | Apache (obsługuje `.htaccess`), HTTP/3 nieaktywne |
| **PHP** | **8.5** (wystarczy dla `kontakt.php`) |
| Bazy danych | 0 / 55 (MySQL 8.0, PostgreSQL), niepotrzebne |
| Katalog główny domeny | **`/pawlikremonty.pl`** (z głównego loginu FTP). Wpisz go do `FTP_REMOTE_DIR` |
| **SSL** | **nieaktywny**. Po przypisaniu domeny trzeba włączyć bezpłatny certyfikat (Let's Encrypt / „SSL Basic”) dla `pawlikremonty.pl` i `www` |

## FTP

| | |
|---|---|
| Host | `serwer2611888.hosting-home.pl` |
| Port | 21 (FTPS explicit, TLS) albo 990 (FTPS implicit) |
| Główny login FTP | `serwer2611888` (hasło: to samo co do serwera, zna je tylko właściciel) |
| Dodatkowe konta FTP | 1: `deploy@pawlikremonty.pl`, tylko katalog `/pawlikremonty.pl` |
| SFTP/SSH | panel nie pokazuje SFTP. `deploy.mjs` używa FTPS (szyfrowany FTP) |

Zalecenie: osobne konto FTP ograniczone do katalogu domeny, tylko do wdrożeń (punkt 3 niżej). Wtedy w `.env.deploy` nie leży hasło do całego serwera.

## Poczta

| | |
|---|---|
| Skrzynki | **0** |
| Serwery | `serwer2611888.hosting-home.pl`: IMAP 993 (SSL), POP3 995 (SSL), SMTP 465 (SSL) / 587 |
| Autoresponder, przekierowania | wyłączone |

Formularz (`kontakt.php`) potrzebuje adresu, na który ma wysyłać. Proponowana skrzynka: `kontakt@pawlikremonty.pl`. Do tego rekordy MX/SPF, które home.pl dodaje razem ze skrzynką/domeną.

## Proponowane zmiany (każda osobno, dopiero po „tak” właściciela)

1. **Przypisać `pawlikremonty.pl` (i `www`) do serwera `serwer2611888`**, katalog `/pawlikremonty.pl`. Bez tego strona nie będzie widoczna.
2. **Włączyć bezpłatny SSL** dla `pawlikremonty.pl` + `www` (po punkcie 1, gdy DNS się rozejdzie).
3. **Utworzyć konto FTP `deploy`** z dostępem tylko do `/pawlikremonty.pl` (hasło ustawia właściciel w panelu).
4. **Utworzyć skrzynkę `kontakt@pawlikremonty.pl`** na wiadomości z formularza (hasło ustawia właściciel).
5. Później: zamienić `email` w `src/config.js` na `kontakt@pawlikremonty.pl` (robi to sesja główna, nie wdrożenie).

PHP 8.5 zostaje bez zmian.

## Status wykonania

| Zmiana | Status |
|---|---|
| 1. Przypisanie domeny | **zrobione 2026-12-01 12:15** (zgoda właściciela): `pawlikremonty.pl` → podkatalog z separacją `/pawlikremonty.pl`, poczta: Twój serwer. Panel zgłosił „błąd podczas ustawiania DKIM”: domena przypisana poprawnie, DKIM do ponowienia w opcjach domeny. DNS (A/www/MX) jeszcze się nie rozszedł o 12:15 |
| 2. SSL | czeka na decyzję |
| 3. Konto FTP `deploy` | **zrobione 2026-12-01** (formularz: Claude, hasło i zapis: właściciel). Login `deploy@pawlikremonty.pl`, dostęp tylko do `/pawlikremonty.pl`, więc w `.env.deploy` ustaw `FTP_REMOTE_DIR=/` |
| 4. Skrzynka `kontakt@` | czeka na decyzję |
