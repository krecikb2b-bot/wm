// Formularz „oddzwonię”: sprawdza pola przy wysyłce i wysyła przez fetch do kontakt.php.
// Bez JS ten sam formularz działa zwykłym POST-em (kontakt.php pokazuje wtedy stronę z odpowiedzią).
// Komunikat o wysłaniu pokazuje się tylko, gdy serwer odpowie { ok: true }.

const MAX_PLIKOW = 3;
const MAX_BAJTOW = 8 * 1024 * 1024;
const TYPY = ['image/jpeg', 'image/png', 'image/heic', 'image/heif'];
const ROZSZERZENIA = /\.(jpe?g|png|heic|heif)$/i;

const mb = (b) => (b / 1024 / 1024).toFixed(1).replace('.', ',') + ' MB';

function sprawdz(form) {
  const bledy = {};
  const v = (n) => (form.elements[n]?.value || '').trim();

  if (v('imie').length < 2) bledy.imie = 'Wpisz imię.';
  const cyfry = v('telefon').replace(/\D/g, '');
  if (cyfry.length < 9 || cyfry.length > 15) bledy.telefon = 'Wpisz numer telefonu, co najmniej 9 cyfr.';
  if (v('miejscowosc').length < 2) bledy.miejscowosc = 'Wpisz miejscowość.';
  if (v('opis').length < 5) bledy.opis = 'Napisz krótko, co jest do zrobienia.';
  if (!form.elements.zgoda.checked) bledy.zgoda = 'Zaznacz zgodę, żebym mógł oddzwonić.';

  const pliki = [...(form.elements['zdjecia[]']?.files || [])];
  const suma = pliki.reduce((s, f) => s + f.size, 0);
  if (pliki.length > MAX_PLIKOW) bledy['zdjecia[]'] = `Możesz dołączyć najwyżej ${MAX_PLIKOW} zdjęcia.`;
  else if (suma > MAX_BAJTOW) bledy['zdjecia[]'] = `Zdjęcia mają razem ${mb(suma)}, a limit to 8 MB. Wybierz mniejsze albo mniej zdjęć.`;
  else if (pliki.some((f) => !(TYPY.includes(f.type) || ROZSZERZENIA.test(f.name))))
    bledy['zdjecia[]'] = 'Dołącz zdjęcia w formacie jpg, png albo heic.';
  return bledy;
}

function pokazBledy(form, bledy) {
  form.querySelectorAll('.err').forEach((e) => e.remove());
  form.querySelectorAll('[aria-invalid]').forEach((e) => e.removeAttribute('aria-invalid'));
  let pierwszy = null;
  for (const [name, msg] of Object.entries(bledy)) {
    const el = form.elements[name];
    if (!el) continue;
    el.setAttribute('aria-invalid', 'true');
    const p = document.createElement('p');
    p.className = 'err';
    p.id = `err-${el.id}`;
    p.textContent = msg;
    el.setAttribute('aria-describedby', p.id);
    (el.closest('.field, .check') || el.parentElement).append(p);
    pierwszy ??= el;
  }
  pierwszy?.focus();
}

export function initForm(telefon) {
  const form = document.getElementById('formularz');
  if (!form) return;
  const status = form.querySelector('.form__status');
  const btn = form.querySelector('button[type="submit"]');
  const lista = form.querySelector('.files');
  const input = form.elements['zdjecia[]'];

  input?.addEventListener('change', () => {
    lista.innerHTML = '';
    for (const f of input.files) {
      const li = document.createElement('li');
      li.textContent = `${f.name}, ${mb(f.size)}`;
      lista.append(li);
    }
  });

  const ustaw = (txt, ok) => {
    status.textContent = txt;
    status.className = 'form__status ' + (ok ? 'is-ok' : 'is-err');
  };

  form.addEventListener('submit', async (e) => {
    e.preventDefault();
    const bledy = sprawdz(form);
    pokazBledy(form, bledy);
    if (Object.keys(bledy).length) {
      ustaw('Popraw zaznaczone pola.', false);
      return;
    }

    btn.setAttribute('aria-busy', 'true');
    btn.disabled = true;
    ustaw('Wysyłam…', true);
    status.className = 'form__status';

    try {
      const res = await fetch(form.action, {
        method: 'POST',
        body: new FormData(form),
        headers: { Accept: 'application/json', 'X-Requested-With': 'fetch' },
      });
      let data = null;
      try {
        data = await res.json();
      } catch {
        data = null;
      }
      if (data && data.ok) {
        form.reset();
        lista.innerHTML = '';
        ustaw(data.message || 'Dziękuję, zgłoszenie doszło. Oddzwonię w ciągu 24 godzin.', true);
      } else if (data && data.errors) {
        pokazBledy(form, data.errors);
        ustaw(data.message || 'Popraw zaznaczone pola.', false);
      } else {
        ustaw(`Nie udało się wysłać formularza. Zadzwoń: ${telefon}.`, false);
      }
    } catch {
      ustaw(`Brak połączenia, formularz nie został wysłany. Spróbuj jeszcze raz albo zadzwoń: ${telefon}.`, false);
    } finally {
      btn.removeAttribute('aria-busy');
      btn.disabled = false;
    }
  });
}
