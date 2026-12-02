# Test darmowego AI — akt 01 „Las we mgle”

Status: v1 · 2026-12-01 · Właściciel: AGENT 02 · Decyzje: `INTEGRATION_LOG.md` D-020, D-021, D-022
Notatnik: `assets-src/_tools/act01_free_ai_test.ipynb`

**Cel:** sprawdzić, czy darmowe modele open source (FLUX.1 schnell do obrazu startowego, Wan 2.2 TI2V-5B do wideo) dają akceptowalny ~4-sekundowy najazd kamery w lesie we mgle, w poziomie (komputer) i w pionie (telefon). Test uruchamiasz sam, na swoim koncie Google, za 0 zł. Laptop nic nie liczy, wszystko dzieje się na serwerze Google.

Oznaczenia: **[S]** = szacunek (nie mierzyliśmy na T4), **[W]** = do sprawdzenia przed użyciem.

---

## 1. Zanim zaczniesz (jednorazowo, ok. 10 min)

1. **Konto Google** (to samo co Gmail). Colab: https://colab.research.google.com
2. **Konto Hugging Face** — potrzebne tylko do klatki startowej z FLUX (model wymaga akceptacji warunków).
   1. Załóż konto na https://huggingface.co (hasło i kod weryfikacyjny wpisujesz sam).
   2. Wejdź na https://huggingface.co/black-forest-labs/FLUX.1-schnell i zaakceptuj warunki dostępu (przycisk na górze strony).
   3. *Settings → Access Tokens → Create new token*, typ **Read**. Skopiuj token. **Nie wysyłaj go nikomu, także w czacie.**
   - Nie chcesz zakładać konta? Pomiń ten punkt i użyj własnego obrazu startowego (sekcja 3, wariant B).
3. Pobierz na dysk plik `assets-src/_tools/act01_free_ai_test.ipynb` z folderu projektu (jest już na Twoim komputerze w `C:\Users\mariu\Desktop\WM\assets-src\_tools\`).

## 2. Otwarcie notatnika i włączenie GPU

1. Otwórz https://colab.research.google.com → okno „Otwórz notatnik” → zakładka **Prześlij** (*Upload*) → wskaż `act01_free_ai_test.ipynb`.
2. Menu **Środowisko wykonawcze → Zmień typ środowiska wykonawczego** (*Runtime → Change runtime type*) → **T4 GPU** → **Zapisz**. (Notatnik prosi o T4 sam, ale sprawdź.)
3. Dodaj token: ikona **klucza** w lewym pasku (*Secrets*) → **Add new secret** → nazwa `HF_TOKEN`, wartość = Twój token → włącz przełącznik **Notebook access**.

## 3. Uruchomienie

**Wariant A (domyślny, FLUX generuje klatkę):** menu **Środowisko wykonawcze → Uruchom wszystko** (*Run all*).
- Colab ostrzeże, że notatnik nie pochodzi od Google → **Uruchom mimo to**.
- Komórka „Krok 1” zapyta o dostęp do **Google Drive** → zgoda zapisuje wyniki na Twoim Drive (folder `WM_test_act01`), więc przerwanie sesji ich nie skasuje. Zgodę dajesz sam; jeśli nie chcesz, w komórce „Krok 1” zmień `USE_DRIVE = True` na `False`.
- Na końcu przeglądarka sama pobierze `WM_test_01-forest_v001.zip`.

**Wariant B (własny obraz startowy):** w komórce „Krok 1” zmień `KEYFRAME_SOURCE = "flux"` na `"upload"` i wpisz w `UPLOAD_SOURCE_NOTE` źródło i link do licencji (np. Pexels + link do zdjęcia). Potem *Uruchom wszystko*; przy kroku A pojawi się przycisk **Wybierz pliki** — wgraj jeden kadr poziomy i jeden pionowy (las we mgle, świt, bez ludzi, bez napisów). Obraz musi mieć licencję na użytek komercyjny.

**Nie zamykaj karty** w trakcie. Możesz pracować w innych kartach. Colab rozłącza bezczynne sesje — zaglądaj co ~30 min.

## 4. Ile to potrwa [S]

| Etap | Czas [S] |
|---|---|
| Krok 0–2 (GPU, ustawienia, instalacja) | 2–5 min |
| Krok A — pobranie FLUX (~33 GB) + 6 klatek (3 warianty × 2 formaty) | 15–30 min |
| Krok B — pobranie Wan (~22 GB) + koder tekstu | 10–20 min |
| Krok B — wideo, `PRESET = "standard"` (~4 s, 97 klatek), na format | 15–30 min |
| Krok C — podgląd i ZIP | 2–5 min |
| **Razem (standard, oba formaty)** | **ok. 1–2 h** |

`"proba"` (~2 s) to ok. 5–10 min na format [S]; `"pelny"` (~5 s, ustawienia z karty modelu) ok. 40–60 min na format [S]. Szacunek z rachunku mocy T4, bez pomiaru — prawdziwe czasy zapisują się w ZIP (`run_v001.json`).

Darmowy limit GPU w Colab nie jest publikowany i zmienia się [W]. Jeśli GPU się skończy, wróć po kilku godzinach albo następnego dnia — dzięki Drive notatnik pominie gotowe kroki (`SKIP_EXISTING = True`).

## 5. Typowe błędy i co zmienić

| Komunikat / objaw | Przyczyna | Co zrobić |
|---|---|---|
| `BRAK GPU` | nie wybrano T4 albo brak wolnych GPU | sekcja 2 pkt 2; jeśli T4 nieaktywne — spróbuj później albo plan B (Kaggle) |
| „Nie możesz obecnie połączyć się z GPU” / „limit wykorzystania” | wyczerpany darmowy limit Colab | odczekaj (zwykle kilka–kilkanaście godzin) [W] albo Kaggle |
| `Krok A (FLUX) wymaga HF_TOKEN` / błąd 401 / 403 | brak sekretu, wyłączony „Notebook access” albo niezaakceptowane warunki FLUX | sekcja 1 pkt 2 i sekcja 2 pkt 3; albo wariant B |
| `Brak pamięci GPU (OOM)` / `CUDA out of memory` | za mało VRAM | w „Krok 1”: `WAN_MEMORY_MODE = "offload"`; jeśli dalej — `PRESET = "proba"`; potem *Uruchom wszystko* (gotowe pliki zostaną pominięte) |
| Sesja zrestartowała się sama („Your session crashed… RAM”) | za mało RAM (~12 GB w darmowym Colab) | `WAN_MEMORY_MODE = "gpu"` (domyślne) i *Uruchom wszystko* ponownie; jeśli powtarza się — Kaggle (ma więcej RAM [W]) |
| Klatki K0 czarne | precyzja fp16 w FLUX | `FLUX_DTYPE = "bfloat16"` i ponownie |
| `Instalacja nie powiodła się` | zmiana środowiska Colab | skopiuj czerwony tekst i odeślij |
| Rozłączenie w trakcie | bezczynność / limit | *Połącz ponownie* → *Uruchom wszystko*; z Drive gotowe kroki się pominą |
| ZIP się nie pobrał | blokada pobierania w przeglądarce | ikona folderu po lewej → `/content` → plik ZIP → ⋮ → Pobierz; albo z Drive `WM_test_act01` |

Po skończonej pracy: **Środowisko wykonawcze → Odłącz i usuń środowisko wykonawcze** (oszczędza limit).

## 6. Co odesłać i gdzie wypakować

Odeślij (albo po prostu zostaw w folderze projektu) plik **`WM_test_01-forest_v001.zip`**. Wypakuj go do `C:\Users\mariu\Desktop\WM\assets-src\` — w ZIP jest folder `01-forest`, więc pliki trafią na miejsca zgodne z konwencją (`assets-src/README.md`):

| W ZIP | Trafia do | Co to |
|---|---|---|
| `01-forest/keyframes/01-forest_K0_{169|916}_v001_s{seed}.png` | `assets-src/01-forest/keyframes/` | klatki startowe (3 warianty na format) |
| `01-forest/prompts/*.txt` | `assets-src/01-forest/prompts/` | dokładne prompty + parametry |
| `01-forest/masters/raw/01-forest_V1_{169|916}_v001_s24601.mp4` | `assets-src/01-forest/masters/raw/` | wideo testowe |
| `01-forest/masters/raw/*_latents.pt`, `_wan_prompt_embeds_*.pt` | jw. | pliki pośrednie (można usunąć po ocenie) |
| `01-forest/preview/` | `assets-src/01-forest/preview/` | 60 klatek JPG, arkusz kontaktowy, `_pingpong.mp4` |
| `01-forest/_log/run_v001.json`, `generations_rows_v001.csv` | `assets-src/01-forest/_log/` | metadane; AGENT 02 przeniesie wiersze do `assets-src/_log/generations.csv` |

Gdy wypakujesz, napisz w czacie „ZIP z testu aktu 01 jest w assets-src” — AGENT 02 zrobi ocenę według listy niżej.

## 7. Kryteria oceny (checklista)

Oglądaj przede wszystkim `preview/*_pingpong.mp4` (tak obraz zachowuje się przy przewijaniu w dół i w górę) oraz arkusz kontaktowy.

| # | Kryterium | Tak / Nie |
|---|---|---|
| 1 | Mgła płynie równo w prawo — **nie pulsuje** (nie gęstnieje i nie rzednie rytmicznie) | |
| 2 | **Brak migotania liści** i drobnych gałązek (żadnego „mrowienia” tekstury) | |
| 3 | Ruch kamery **jednostajny**: bez szarpnięć, przyspieszeń, drgań, zoomu | |
| 4 | Pingpong (przód + tył) wygląda naturalnie — nic nie „przeskakuje” w punkcie zawrócenia | |
| 5 | Pnie są proste i sztywne, nie wyginają się, drzewa nie pojawiają się / nie znikają | |
| 6 | Promienie słońca z **lewej góry**, stały kierunek, nie wędrują | |
| 7 | **Brak tekstu, logo, znaków wodnych**, ludzi, zwierząt, ścieżek, ambon | |
| 8 | Paleta aktu 01: chłodna, niebiesko-zielona, cyjan w cieniach, niski kontrast; jedyny ciepły akcent to promień (`SCENE_SPECIFICATIONS` §1.7: cienie `#0E1A1A`, średnie `#3E5250`, światła `#C9D3CC`, promień `#E3B47A`) | |
| 9 | 16:9: lewa połowa spokojna i ciemna (miejsce na hasło); 9:16: dolne ~40% to miękka mgła (miejsce na tekst), ważne elementy w środkowych 80% szerokości | |
| 10 | Klatka 0 sama w sobie jest ładna i ostra (to poster strony) | |
| 11 | Wygląda jak prawdziwe zdjęcie filmowe, nie jak render/grafika | |

**Wynik:** 1–7 muszą być „Tak”, żeby iść dalej z Wan dla aktu 01. 8–9 można poprawić gradingiem / promptem. Rozdzielczość 1280×704 to test — do desktopu (1600×900) potrzebne skalowanie ×1,28 (ffmpeg lanczos), do mobile (720×1280) prawie 1:1.

## 8. Plan B — Kaggle

Kaggle (Google) daje darmowe GPU (T4 ×2 lub P100) z tygodniowym limitem — **zwykle podawane ok. 30 h/tydzień**, sesja max 12 h [W: źródła wtórne; aktualny limit widać w ustawieniach konta Kaggle; doniesienia o wycofaniu P100 we wrześniu 2026 niepotwierdzone]. Ma więcej RAM niż darmowy Colab [W].

1. Konto na https://www.kaggle.com; **weryfikacja numeru telefonu** (wymagana do GPU i internetu w notatniku — robisz ją sam).
2. *Create → New Notebook → File → Import Notebook* → wgraj `act01_free_ai_test.ipynb`.
3. Panel po prawej: *Session options → Accelerator → GPU T4 x2*, *Internet → On*.
4. Token: *Add-ons → Secrets → Add* → nazwa `HF_TOKEN` → zaznacz przy tym notatniku. Notatnik odczyta go sam.
5. Własny obraz (wariant B): wgraj go jako *Dataset* i dodaj do notatnika (*Add Input*) — notatnik znajdzie go w `/kaggle/input`.
6. *Run All*. Google Drive nie działa na Kaggle (to normalne — notatnik zapisze wszystko w `/kaggle/working`). ZIP pobierzesz z panelu *Output* po prawej.

Notatnik używa jednej karty T4 (druga zostaje wolna).

## 9. Licencje (sprawdzone 1.12.2026, szczegóły D-022)
- **Wan 2.2 TI2V-5B** — Apache 2.0; autorzy nie roszczą praw do wygenerowanych treści; odpowiedzialność za użycie po stronie użytkownika.
- **FLUX.1 schnell** — Apache 2.0, użytek komercyjny dozwolony; repozytorium wymaga akceptacji warunków na Hugging Face.
- Wyniki to materiał AI → na stronie zawsze podpis „Wizualizacja”.
