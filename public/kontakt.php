<?php
/**
 * Formularz „oddzwonię”: przyjmuje zgłoszenie ze strony i wysyła je mailem z załączonymi zdjęciami.
 *
 * - Z JS (fetch, nagłówek Accept: application/json) odpowiada JSON-em: { ok, message, errors }.
 * - Bez JS (zwykły POST) pokazuje prostą stronę z podziękowaniem albo listą błędów.
 * - Adresy i limity są w kontakt.config.php obok tego pliku (wzór: deploy/kontakt.config.php.example,
 *   klucze: to, from, from_name, subject_prefix, max_files, max_total_bytes, allowed_ext; opcjonalnie telefon).
 *
 * Wymaga PHP 7.4+ z rozszerzeniem fileinfo (standard na home.pl i nazwa.pl).
 */

declare(strict_types=1);

const DOZWOLONE_TYPY = [
    'image/jpeg' => 'jpg',
    'image/png'  => 'png',
    'image/heic' => 'heic',
    'image/heif' => 'heif',
    'image/heic-sequence' => 'heic',
    'image/heif-sequence' => 'heif',
];

define('KONTAKT', true);

$chceJson = stripos($_SERVER['HTTP_ACCEPT'] ?? '', 'application/json') !== false
    || ($_SERVER['HTTP_X_REQUESTED_WITH'] ?? '') === 'fetch';

function odpowiedz(bool $ok, string $wiadomosc, array $bledy = [], int $kod = 200): void
{
    global $chceJson;
    http_response_code($kod);
    header('Cache-Control: no-store');
    header('X-Content-Type-Options: nosniff');
    if ($chceJson) {
        header('Content-Type: application/json; charset=utf-8');
        echo json_encode(['ok' => $ok, 'message' => $wiadomosc, 'errors' => (object) $bledy], JSON_UNESCAPED_UNICODE);
        exit;
    }
    header('Content-Type: text/html; charset=utf-8');
    $h = fn ($s) => htmlspecialchars((string) $s, ENT_QUOTES, 'UTF-8');
    $lista = '';
    foreach ($bledy as $b) {
        $lista .= '<li>' . $h($b) . '</li>';
    }
    $tytul = $ok ? 'Zgłoszenie wysłane' : 'Formularz nie został wysłany';
    $powrot = $ok ? 'Wróć na stronę główną' : 'Wróć do formularza';
    $link = $ok ? './' : './#kontakt';
    echo '<!doctype html><html lang="pl"><head><meta charset="utf-8">'
        . '<meta name="viewport" content="width=device-width, initial-scale=1">'
        . '<meta name="robots" content="noindex">'
        . '<title>' . $h($tytul) . '</title>'
        . '<style>body{margin:0;font:17px/1.6 Figtree,system-ui,sans-serif;background:#fbf8f3;color:#23201b}'
        . 'main{max-width:36rem;margin:0 auto;padding:96px 24px}h1{font-size:32px;line-height:1.15;margin:0 0 16px;letter-spacing:-.02em}'
        . 'a{color:#2f5d4a}ul{padding-left:20px}.btn{display:inline-flex;align-items:center;min-height:48px;padding:0 24px;margin-top:24px;'
        . 'border-radius:999px;background:#2f5d4a;color:#fff;text-decoration:none;font-weight:500}</style></head><body><main>'
        . '<h1>' . $h($tytul) . '</h1><p>' . $h($wiadomosc) . '</p>'
        . ($lista ? '<ul>' . $lista . '</ul><p>Wróć, popraw pola i wyślij jeszcze raz. Wpisane dane mogły się wyczyścić.</p>' : '')
        . '<a class="btn" href="' . $h($link) . '">' . $h($powrot) . '</a>'
        . '</main></body></html>';
    exit;
}

function bezNowychLinii(string $s): string
{
    return trim(preg_replace('/[\r\n\t]+/', ' ', $s));
}

function dlugosc(string $s): int
{
    return function_exists('mb_strlen') ? mb_strlen($s, 'UTF-8') : strlen($s);
}

function naglowekUtf8(string $s): string
{
    return '=?UTF-8?B?' . base64_encode($s) . '?=';
}

// ---------- tylko POST ----------
if (($_SERVER['REQUEST_METHOD'] ?? '') !== 'POST') {
    header('Allow: POST');
    odpowiedz(false, 'Ten adres przyjmuje tylko formularz ze strony.', [], 405);
}

// ---------- konfiguracja ----------
$plikKonfiguracji = __DIR__ . '/kontakt.config.php';
if (!is_file($plikKonfiguracji)) {
    error_log('kontakt.php: brak kontakt.config.php');
    odpowiedz(false, 'Formularz jest chwilowo nieczynny. Zadzwoń, proszę.', [], 500);
}
$cfg = require $plikKonfiguracji;
if (!is_array($cfg)) {
    $cfg = [];
}
$telefon = (string) ($cfg['telefon'] ?? '');
$doKogo = bezNowychLinii((string) ($cfg['to'] ?? ''));
$odKogo = bezNowychLinii((string) ($cfg['from'] ?? ''));
$odNazwa = bezNowychLinii((string) ($cfg['from_name'] ?? 'Formularz na stronie'));
$prefiksTematu = bezNowychLinii((string) ($cfg['subject_prefix'] ?? ''));
$maxPlikow = max(1, (int) ($cfg['max_files'] ?? 3));
$maxBajtow = max(1, (int) ($cfg['max_total_bytes'] ?? 8 * 1024 * 1024));
$dozwoloneRozszerzenia = array_map('strtolower', (array) ($cfg['allowed_ext'] ?? ['jpg', 'jpeg', 'png', 'heic', 'heif']));
$limitMb = rtrim(rtrim(number_format($maxBajtow / 1048576, 1, ',', ''), '0'), ',') . ' MB';
if (!filter_var($doKogo, FILTER_VALIDATE_EMAIL) || !filter_var($odKogo, FILTER_VALIDATE_EMAIL)) {
    error_log('kontakt.php: niepoprawny adres w kontakt.config.php');
    odpowiedz(false, 'Formularz jest chwilowo nieczynny. Zadzwoń, proszę.', [], 500);
}
$zaSlabo = 'Formularz nie został wysłany' . ($telefon ? ". Zadzwoń: $telefon." : '. Zadzwoń, proszę.');

// ---------- za duże żądanie (PHP wtedy czyści $_POST i $_FILES) ----------
$dlugoscZadania = (int) ($_SERVER['CONTENT_LENGTH'] ?? 0);
if ($dlugoscZadania > 0 && empty($_POST) && empty($_FILES)) {
    odpowiedz(false, "Zdjęcia są za duże. Limit to $limitMb razem.", ['zdjecia[]' => "Zdjęcia są za duże. Limit to $limitMb razem."], 413);
}

// ---------- honeypot: boty wypełniają ukryte pole ----------
if (trim((string) ($_POST['strona_www'] ?? '')) !== '') {
    // Udajemy sukces wobec bota, nic nie wysyłamy.
    odpowiedz(true, 'Dziękuję, zgłoszenie doszło.');
}

// ---------- pola ----------
$pole = fn (string $n) => trim((string) ($_POST[$n] ?? ''));
$imie = bezNowychLinii($pole('imie'));
$tel = bezNowychLinii($pole('telefon'));
$miejsce = bezNowychLinii($pole('miejscowosc'));
$opis = $pole('opis');
$zgoda = ($_POST['zgoda'] ?? '') === '1';

$bledy = [];
if (dlugosc($imie) < 2 || dlugosc($imie) > 60) {
    $bledy['imie'] = 'Wpisz imię.';
}
$cyfry = preg_replace('/\D/', '', $tel);
if (strlen($cyfry) < 9 || strlen($cyfry) > 15 || !preg_match('/^[0-9 +()\-]+$/', $tel)) {
    $bledy['telefon'] = 'Wpisz numer telefonu, co najmniej 9 cyfr.';
}
if (dlugosc($miejsce) < 2 || dlugosc($miejsce) > 60) {
    $bledy['miejscowosc'] = 'Wpisz miejscowość.';
}
if (dlugosc($opis) < 5 || dlugosc($opis) > 2000) {
    $bledy['opis'] = 'Napisz krótko, co jest do zrobienia (do 2000 znaków).';
}
if (!$zgoda) {
    $bledy['zgoda'] = 'Zaznacz zgodę, żebym mógł oddzwonić.';
}

// ---------- zdjęcia ----------
$zalaczniki = [];
$f = $_FILES['zdjecia'] ?? null;
if ($f && is_array($f['name'])) {
    $suma = 0;
    $finfo = class_exists('finfo') ? new finfo(FILEINFO_MIME_TYPE) : null;
    $ile = count($f['name']);
    for ($i = 0; $i < $ile; $i++) {
        $err = (int) $f['error'][$i];
        if ($err === UPLOAD_ERR_NO_FILE) {
            continue;
        }
        if ($err === UPLOAD_ERR_INI_SIZE || $err === UPLOAD_ERR_FORM_SIZE) {
            $bledy['zdjecia[]'] = "Zdjęcia są za duże. Limit to $limitMb razem.";
            break;
        }
        if ($err !== UPLOAD_ERR_OK || !is_uploaded_file($f['tmp_name'][$i])) {
            $bledy['zdjecia[]'] = 'Nie udało się odebrać zdjęcia. Spróbuj jeszcze raz.';
            break;
        }
        if (count($zalaczniki) >= $maxPlikow) {
            $bledy['zdjecia[]'] = "Możesz dołączyć najwyżej $maxPlikow zdjęcia.";
            break;
        }
        $rozmiar = (int) $f['size'][$i];
        $suma += $rozmiar;
        if ($suma > $maxBajtow) {
            $bledy['zdjecia[]'] = "Zdjęcia mają razem ponad $limitMb. Wybierz mniejsze albo mniej zdjęć.";
            break;
        }
        $mime = $finfo ? (string) $finfo->file($f['tmp_name'][$i]) : '';
        // Starsze biblioteki libmagic nie znają HEIC: wtedy sprawdzamy sygnaturę pliku „ftyp heic/heix/mif1”.
        if (($mime === '' || $mime === 'application/octet-stream') && preg_match('/\.(heic|heif)$/i', (string) $f['name'][$i])) {
            $naglowek = (string) file_get_contents($f['tmp_name'][$i], false, null, 4, 8);
            if (preg_match('/^ftyp(heic|heix|hevc|heim|heis|mif1|msf1)/', $naglowek)) {
                $mime = 'image/heic';
            }
        }
        $rozszerzenie = strtolower((string) pathinfo((string) $f['name'][$i], PATHINFO_EXTENSION));
        if (!isset(DOZWOLONE_TYPY[$mime]) || !in_array($rozszerzenie, $dozwoloneRozszerzenia, true)) {
            $bledy['zdjecia[]'] = 'Dołącz zdjęcia w formacie jpg, png albo heic.';
            break;
        }
        $zalaczniki[] = [
            'nazwa' => sprintf('zdjecie-%d.%s', count($zalaczniki) + 1, DOZWOLONE_TYPY[$mime]),
            'mime' => $mime,
            'dane' => (string) file_get_contents($f['tmp_name'][$i]),
        ];
    }
}

if ($bledy) {
    odpowiedz(false, 'Popraw zaznaczone pola.', $bledy, 422);
}

// ---------- mail ----------
$granica = 'b_' . bin2hex(random_bytes(12));
$tresc = "Nowe zgłoszenie ze strony (formularz „oddzwonię”)\n\n"
    . "Imię: $imie\n"
    . "Telefon: $tel\n"
    . "Miejscowość: $miejsce\n"
    . "Zdjęcia: " . count($zalaczniki) . "\n\n"
    . "Co jest do zrobienia:\n$opis\n\n"
    . "Wysłano: " . date('Y-m-d H:i') . "\n"
    . "Klient zgodził się na użycie danych do odpowiedzi na zgłoszenie.\n";

$body = "--$granica\r\n"
    . "Content-Type: text/plain; charset=UTF-8\r\n"
    . "Content-Transfer-Encoding: base64\r\n\r\n"
    . chunk_split(base64_encode($tresc));
foreach ($zalaczniki as $z) {
    $body .= "--$granica\r\n"
        . "Content-Type: {$z['mime']}; name=\"{$z['nazwa']}\"\r\n"
        . "Content-Transfer-Encoding: base64\r\n"
        . "Content-Disposition: attachment; filename=\"{$z['nazwa']}\"\r\n\r\n"
        . chunk_split(base64_encode($z['dane']));
}
$body .= "--$granica--\r\n";

$naglowki = implode("\r\n", [
    'From: ' . naglowekUtf8($odNazwa) . " <$odKogo>",
    'MIME-Version: 1.0',
    "Content-Type: multipart/mixed; boundary=\"$granica\"",
    'X-Mailer: kontakt.php',
]);
$temat = naglowekUtf8($prefiksTematu . "Oddzwoń: $imie, $miejsce" . ($zalaczniki ? ', ' . count($zalaczniki) . ' zdj.' : ''));
$parametry = !empty($cfg['envelope_from']) ? '-f' . $odKogo : '';

$wyslano = $parametry !== ''
    ? @mail($doKogo, $temat, $body, $naglowki, $parametry)
    : @mail($doKogo, $temat, $body, $naglowki);

if (!$wyslano) {
    error_log('kontakt.php: mail() zwrócił false');
    odpowiedz(false, $zaSlabo, [], 502);
}

odpowiedz(true, 'Dziękuję, zgłoszenie doszło. Oddzwonię w ciągu 24 godzin.');
