// Wklej całość na https://script.google.com/create i kliknij „Uruchom”.
// Link do ankiety pojawi się na dole, w dzienniku wykonania.
function utworzAnkiete() {
  const f = FormApp.create('Pytania do Twojej strony internetowej');
  f.setDescription('Cześć Wojtek! Potrzebuję kilku informacji do Twojej strony. Zajmie to około 10 minut. Jeśli czegoś nie wiesz, zostaw puste pole.');
  f.setConfirmationMessage('Dzięki! Odpowiedzi zapisane.');
  f.setProgressBar(true);

  const krotkie = (t, wymagane, pomoc) => {
    const q = f.addTextItem().setTitle(t).setRequired(!!wymagane);
    if (pomoc) q.setHelpText(pomoc);
  };
  const dlugie = (t, pomoc) => {
    const q = f.addParagraphTextItem().setTitle(t);
    if (pomoc) q.setHelpText(pomoc);
  };
  const jedno = (t, opcje, wymagane) =>
    f.addMultipleChoiceItem().setTitle(t).setChoiceValues(opcje).showOtherOption(true).setRequired(!!wymagane);
  const kilka = (t, opcje) =>
    f.addCheckboxItem().setTitle(t).setChoiceValues(opcje).showOtherOption(true);
  const sekcja = (t) => f.addPageBreakItem().setTitle(t);

  // 1. Firma
  jedno('Która firma ma być na stronie?', ['Moja: Architektura Krajobrazu Wojciech Myśliwiec', 'Firma Handlowo-Usługowa Marcin Myśliwiec', 'Obie firmy'], true);
  krotkie('Pod jaką nazwą mam Cię pokazać na stronie?', true, 'Na przykład: Wojtek Myśliwiec');
  krotkie('NIP i adres firmy do pokazania na stronie');
  jedno('Masz logo?', ['Tak, wyślę', 'Nie, trzeba zrobić']);

  // 2. Kontakt
  sekcja('Kontakt');
  krotkie('Telefon na stronę', true);
  krotkie('E-mail na stronę', true);
  krotkie('W jakich godzinach można dzwonić?');
  krotkie('Na jaki e-mail wysyłać zapytania ze strony?', false, 'Zostaw puste, jeśli na ten sam.');
  krotkie('Linki do Facebooka, Instagrama i wizytówki Google');
  krotkie('Masz już adres strony albo pomysł na niego?', false, 'Na przykład: nazwa.pl');
  krotkie('Gdzie przyjmujesz zlecenia?', true, 'Na przykład: miasta, powiaty albo całe województwo');

  // 3. Usługi
  sekcja('Usługi');
  f.addGridItem().setTitle('Co robisz?').setHelpText('W każdym wierszu zaznacz jedną odpowiedź.')
    .setRows(['Wycinka drzew', 'Trudna wycinka (podnośnik, liny)', 'Pielęgnacja drzew', 'Koszenie i stała opieka nad zielenią', 'Roboty ziemne i wykopy', 'Wyrównanie terenu', 'Ścieżki i mała architektura', 'Budowa parków', 'Projektowanie zieleni', 'Sadzenie drzew i roślin', 'Frezowanie pni', 'Wywóz drewna i gałęzi', 'Pomoc w zezwoleniach na wycinkę'])
    .setColumns(['Robimy sami', 'Przez podwykonawcę', 'Nie robimy']);
  kilka('Dla kogo pracujesz?', ['Osoby prywatne', 'Firmy', 'Gminy i instytucje']);
  dlugie('Jakie masz uprawnienia i certyfikaty?', 'Wpisz tylko te, które możemy podać na stronie.');
  dlugie('Jaki masz sprzęt?', 'Na przykład: podnośnik, koparka, rębak');
  jedno('Masz ubezpieczenie OC firmy?', ['Tak, można o tym napisać', 'Tak, ale nie pisz o tym', 'Nie']);

  // 4. Realizacje
  sekcja('Realizacje');
  kilka('Które realizacje możemy pokazać na stronie?', ['Zielony Klachowiec, Łaziska Górne', 'Park kieszonkowy, Mikołów', 'Park kieszonkowy, gmina Wyry', 'Ekopark w dolinie Gostynki', 'Ogród przy Szpitalu Chorób Płuc, Orzesze', 'Wycinki dla Nadleśnictwa Kobiór', 'Cięcia i nasadzenia, Katowice', 'Wycinki na cmentarzach, Tychy']);
  dlugie('Co dokładnie robiłeś przy każdej z nich?', 'Na przykład: projekt, budowa, nadzór, wycinka');
  dlugie('Jeśli zlecenie było na firmę Marcina: czy zgadza się, żeby je pokazać?', 'Napisz też, jak opisać Waszą współpracę.');
  dlugie('Jakie inne realizacje dodać?', 'Podaj miejsce, rok i zakres prac.');
  kilka('Czy możemy użyć Twoich zdjęć i filmów?', ['Tak, z Instagrama', 'Tak, wyślę inne', 'Nie']);
  dlugie('Masz opinie klientów, których możemy użyć?', 'Wklej tylko te, na które klient się zgodził.');

  // 5. Strona
  sekcja('Strona');
  kilka('Co możemy nagrać do strony?', ['Wycinkę', 'Koparkę i sprzęt', 'Gotowy park z drona', 'Nic']);
  jedno('Czy możemy pokazać Ciebie i ekipę?', ['Tak', 'Tylko mnie', 'Bez twarzy', 'Nie']);
  jedno('W jakich językach ma być strona?', ['Tylko polski', 'Polski i angielski', 'Polski i niemiecki']);
  krotkie('Na kiedy potrzebujesz strony?');
  dlugie('Coś jeszcze?');

  if (typeof f.setPublished === 'function') f.setPublished(true);
  Logger.log('LINK DLA WOJTKA: ' + f.getPublishedUrl());
  Logger.log('EDYCJA I ODPOWIEDZI (tylko dla Ciebie): ' + f.getEditUrl());
}
