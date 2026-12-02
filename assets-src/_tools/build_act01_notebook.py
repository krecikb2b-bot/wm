import json, sys

cells = []

def md(s):
    cells.append({"cell_type": "markdown", "metadata": {}, "source": s.strip("\n").splitlines(True)})

def code(s):
    cells.append({"cell_type": "code", "metadata": {}, "execution_count": None, "outputs": [],
                  "source": s.strip("\n").splitlines(True)})

md(r'''
# Test darmowego AI — akt 01 „Las we mgle” (Wan 2.2 TI2V-5B + FLUX.1 schnell)

Notatnik testowy projektu strony (AGENT 02). Uruchamiasz go **sam** na swoim koncie Google Colab z darmowym GPU T4.
Instrukcja krok po kroku: `docs/TEST_DARMOWE_AI.md`.

**Co robi:**
1. **Krok 0** — sprawdza, czy jest GPU, pamięć i dysk.
2. **Krok 1** — ustawienia (domyślne są dobre) i opcjonalnie Google Drive (zalecane: wyniki przetrwają przerwanie sesji).
3. **Krok 2** — instaluje biblioteki w przypiętych wersjach.
4. **Krok A** — klatka kluczowa `01_K0` (FLUX.1 schnell), osobno 16:9 i 9:16 — **albo** wgranie własnego obrazu startowego.
5. **Krok B** — wideo ~4 s z klatki `01_K0` (Wan 2.2 TI2V-5B), wolny najazd kamery, osobno 16:9 i 9:16.
6. **Krok C** — klatki podglądowe, podgląd „tam i z powrotem”, metadane i jeden plik ZIP do pobrania.

**Najprościej:** menu *Środowisko wykonawcze → Uruchom wszystko* (*Runtime → Run all*). Przy pierwszej komórce Colab może zapytać o zgodę na uruchomienie notatnika spoza Google — to normalne.

Wszystko, co tu powstanie, to **materiał testowy AI**. Na stronie byłby oznaczony jako „Wizualizacja”. Nic nie trafia automatycznie do projektu — ZIP oceniamy razem.
''')

md(r'''
## Krok 0 — sprawdzenie GPU
Jeśli zobaczysz komunikat **BRAK GPU**: menu *Środowisko wykonawcze → Zmień typ środowiska wykonawczego → T4 GPU → Zapisz*, potem znowu *Uruchom wszystko*.
''')

code(r'''
import shutil, subprocess, sys, os, time

def _sh(cmd):
    try:
        return subprocess.run(cmd, shell=True, capture_output=True, text=True, timeout=900).stdout.strip()
    except Exception as e:
        return f"(błąd: {e})"

import torch
print("Python:", sys.version.split()[0], "| PyTorch:", torch.__version__)
if not torch.cuda.is_available():
    raise SystemExit(
        "BRAK GPU. Włącz: Środowisko wykonawcze -> Zmień typ środowiska wykonawczego -> T4 GPU -> Zapisz. "
        "Jeśli T4 jest niedostępne, Google chwilowo wyczerpał darmowy limit - spróbuj za kilka godzin albo użyj planu B (Kaggle)."
    )
GPU_NAME = torch.cuda.get_device_name(0)
GPU_VRAM_GB = torch.cuda.get_device_properties(0).total_memory / 1024**3
print(f"GPU: {GPU_NAME} | VRAM: {GPU_VRAM_GB:.1f} GB")
if GPU_VRAM_GB < 14:
    print("UWAGA: mniej niż 14 GB VRAM. Notatnik jest ustawiony pod T4 (15 GB). Ustaw PRESET = 'proba' w kroku 1.")

try:
    import psutil
    RAM_GB = psutil.virtual_memory().total / 1024**3
except Exception:
    RAM_GB = float("nan")
DISK_FREE_GB = shutil.disk_usage("/content" if os.path.isdir("/content") else ".").free / 1024**3
print(f"RAM: {RAM_GB:.1f} GB | wolny dysk: {DISK_FREE_GB:.0f} GB")
if DISK_FREE_GB < 70:
    print("UWAGA: modele zajmują ok. 55-60 GB. Przy mniejszym miejscu krok A usuwa FLUX z dysku przed krokiem B (to już jest w notatniku).")
print(_sh("nvidia-smi --query-gpu=name,memory.total,driver_version --format=csv"))
print("OK - GPU jest. Możesz iść dalej.")
''')

md(r'''
## Krok 1 — ustawienia
Domyślne wartości są dobre. Zmieniaj tylko, jeśli instrukcja (sekcja „Typowe błędy”) tak mówi.

- `USE_DRIVE = True` — wyniki zapisują się na Twoim Google Drive (folder `WM_test_act01`). Colab zapyta o zgodę na dostęp do Drive — **tę zgodę dajesz sam**. Jeśli nie chcesz, ustaw `False` (wyniki tylko w sesji; po rozłączeniu znikają).
- `PRESET` — `"proba"` (~2 s, szybki test działania), `"standard"` (~4 s, domyślnie), `"pelny"` (~5 s, najdłużej).
- `KEYFRAME_SOURCE` — `"flux"` (generuje klatkę) albo `"upload"` (wgrywasz własny obraz startowy, np. kadr ze stocku z licencją).
- `RUN_FORMATS` — które formaty liczyć: `["169", "916"]` = poziom i pion.
''')

code(r'''
USE_DRIVE = True            # True = zapis na Google Drive (zalecane), False = tylko w sesji
PRESET = "proba"            # "proba" | "standard" | "pelny"
KEYFRAME_SOURCE = "flux"    # "flux" | "wan_t2i" (bez tokenu) | "upload"
RUN_FORMATS = ["169", "916"]
VERSION = "v001"            # zmieniaj na v002, v003... przy każdej zmianie promptu lub parametrów
SEED_K0 = 48213             # seed klatki kluczowej (warianty: SEED_K0, SEED_K0+1, SEED_K0+2)
N_KEYFRAME_VARIANTS = 3     # ile wariantów K0 na format (FLUX jest szybki)
KEYFRAME_PICK = 0           # który wariant (0, 1, 2) idzie do wideo
SEED_V1 = 24601             # seed wideo
SKIP_EXISTING = True        # po przerwaniu sesji: pomija kroki, których pliki już istnieją
FLUX_DTYPE = "float16"      # jeśli klatki wychodzą czarne: zmień na "bfloat16"
WAN_MEMORY_MODE = "gpu"     # "gpu" (szybciej) | "offload" (jeśli błąd braku pamięci GPU, wolniej)
UPLOAD_SOURCE_NOTE = ""     # tylko dla KEYFRAME_SOURCE="upload": skąd obraz + link do licencji

PRESETS = {
    "proba":    {"num_frames": 49,  "steps": 20},   # ~2 s przy 24 fps
    "standard": {"num_frames": 97,  "steps": 30},   # ~4 s
    "pelny":    {"num_frames": 121, "steps": 50},   # ~5 s (ustawienia z karty modelu)
}
# Natywna rozdzielczość 720p Wan 2.2 TI2V-5B (karta modelu): 1280x704 lub 704x1280 (szer. x wys.)
FORMATS = {"169": (1280, 704), "916": (704, 1280)}
FPS = 24
GUIDANCE_WAN = 5.0
ACT = "01-forest"

import json, datetime, pathlib
def now_utc():
    return datetime.datetime.now(datetime.timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")
if USE_DRIVE:
    try:
        from google.colab import drive
        drive.mount("/content/drive")
        OUT_ROOT = pathlib.Path("/content/drive/MyDrive/WM_test_act01")
    except Exception as e:
        print("Nie udało się zamontować Drive (", e, ") - zapisuję w sesji.")
        OUT_ROOT = pathlib.Path("/content/WM_test_act01")
else:
    OUT_ROOT = pathlib.Path("/content/WM_test_act01") if os.path.isdir("/content") else pathlib.Path("WM_test_act01")

if os.path.isdir("/kaggle/working"):   # Kaggle oddaje tylko pliki z /kaggle/working (D-023)
    OUT_ROOT = pathlib.Path("/kaggle/working/WM_test_act01")
A = OUT_ROOT / ACT
DIRS = {k: A / v for k, v in {
    "prompts": "prompts", "keyframes": "keyframes", "raw": "masters/raw",
    "preview": "preview", "log": "_log"}.items()}
for d in DIRS.values():
    d.mkdir(parents=True, exist_ok=True)

RUN_LOG_PATH = DIRS["log"] / f"run_{VERSION}.json"
RUN = json.loads(RUN_LOG_PATH.read_text(encoding="utf-8")) if RUN_LOG_PATH.exists() else {
    "act": ACT, "version": VERSION, "created_utc": now_utc(),
    "label": "Wizualizacja (AI) - material testowy", "steps": {}, "files": []}

def save_run():
    RUN["updated_utc"] = now_utc()
    RUN_LOG_PATH.write_text(json.dumps(RUN, indent=2, ensure_ascii=False), encoding="utf-8")

def add_file(path, **meta):
    rel = str(pathlib.Path(path).relative_to(OUT_ROOT)).replace("\\", "/")
    RUN["files"] = [f for f in RUN["files"] if f["path"] != rel] + [{"path": rel, **meta}]
    save_run()

RUN["settings"] = {"preset": PRESET, **PRESETS[PRESET], "formats": RUN_FORMATS, "fps": FPS,
                   "seed_k0": SEED_K0, "seed_v1": SEED_V1, "keyframe_source": KEYFRAME_SOURCE,
                   "keyframe_pick": KEYFRAME_PICK, "flux_dtype": FLUX_DTYPE, "wan_memory_mode": WAN_MEMORY_MODE,
                   "gpu": GPU_NAME, "vram_gb": round(GPU_VRAM_GB, 1), "ram_gb": round(RAM_GB, 1)}
save_run()
print("Wyniki zapisuję w:", OUT_ROOT)
''')

md(r'''
## Krok 2 — instalacja bibliotek (wersje przypięte)
Wersje sprawdzone w PyPI 1.12.2026 (najnowsze wydania): `diffusers 0.43.0`, `transformers 5.25.0`, `accelerate 1.16.0`, `bitsandbytes 0.50.2`, `ftfy 6.3.1`, `sentencepiece 0.2.3`. PyTorch zostaje ten, który ma Colab.
Trwa ok. 1–3 min. Ostrzeżenia pip o konfliktach z innymi pakietami Colab można zignorować; komunikat o błędzie — nie.
''')

code(r'''
PINNED = ["diffusers==0.43.0", "transformers==5.25.0", "accelerate==1.16.0",
          "bitsandbytes==0.50.2", "ftfy==6.3.1", "sentencepiece==0.2.3"]
r = subprocess.run([sys.executable, "-m", "pip", "install", "-q", *PINNED], capture_output=True, text=True)
print(r.stdout[-2000:])
if r.returncode != 0:
    print(r.stderr[-3000:])
    raise SystemExit("Instalacja nie powiodła się - skopiuj powyższy błąd i odeślij go.")

import importlib.metadata as im
VERSIONS = {p: im.version(p) for p in ["torch", "diffusers", "transformers", "accelerate", "bitsandbytes",
                                        "huggingface_hub", "ftfy", "sentencepiece", "Pillow"]}
VERSIONS["ffmpeg"] = _sh("ffmpeg -version").splitlines()[0] if _sh("ffmpeg -version") else "brak"
RUN["versions"] = VERSIONS
save_run()
for k, v in VERSIONS.items():
    print(f"{k:16s} {v}")
if VERSIONS["ffmpeg"] == "brak":
    raise SystemExit("Brak ffmpeg w środowisku - krok C nie zadziała.")
''')

md(r'''
## Prompty aktu 01 (z `docs/AI_GENERATION_PROMPTS.md` §1, §3, §4)
Nie zmieniaj ich tutaj — zmiany promptów robimy w dokumentacji i podnosimy `VERSION`.
Adapter (zapisany w `docs/AI_GENERATION_PROMPTS.md` §6):
- **FLUX.1 schnell** nie ma pola negatywnego (guidance 0) i czyta max 256 tokenów → kolejność BODY → COMPOSITION → ACT_LOOK → GLOBAL_STYLE w skrócie; zakazy jako zdania pozytywne („empty forest, no people…”).
- **Wan 2.2** ma pole negatywne → GLOBAL_NEGATIVE + VIDEO_NEGATIVE + NEG+ aktu 01. Test 4 s obejmuje tylko las (bez polany i operatora z S12).
''')

code(r'''
GLOBAL_STYLE_SHORT = ("Photorealistic cinematic live-action still, full-frame digital cinema camera, spherical prime lens, "
    "natural fine film grain, soft highlight roll-off. Polish lowland forest in late spring, fresh full foliage. "
    "Muted natural palette, calm mood. Sunlight comes from the left side of the frame. No text, no logos.")
ACT_LOOK_01 = ("Pre-dawn, sun 0-3 degrees above the horizon behind the forest on the left; cool blue-green ambient (~4500K), "
    "cyan shadows, low contrast, thick ground mist; the only warm accent is a sunbeam (~3200K).")
K0_BODY = ("Inside a dense mixed lowland forest before sunrise. Tall straight trunks of Scots pine and European beech form a calm "
    "vertical rhythm. Thick ground mist up to knee height drifts slowly. Sunbeams enter from the upper left between the crowns "
    "and land on the moss-covered forest floor. Deep, quiet atmosphere. Empty forest: no people, no animals, no paths, no signs.")
K0_COMP = {
    "169": ("Eye-level camera at 1.6 m, 35 mm lens, level horizon. The left half of the frame is dark trunks and soft mist with low "
            "contrast (empty, calm space). The brightest sunbeam lands right of center, around 60-70% of the frame width."),
    "916": ("Vertical frame, one tall pine trunk slightly right of center running the full height, sunbeam from the upper left, "
            "the lower 40% of the frame is soft mist with no detail. All important elements inside the central 80% of the width."),
}
def flux_prompt(fmt):
    return " ".join([K0_BODY, K0_COMP[fmt], ACT_LOOK_01, GLOBAL_STYLE_SHORT])
FLUX_CLIP_PROMPT = "Photorealistic misty pine and beech forest before sunrise, sunbeams from the upper left, ground mist, cinematic film still"

GLOBAL_NEGATIVE = ("text, letters, numbers, captions, watermark, logo, brand name, decals, stickers, signage, license plates, "
    "recognizable face, visible face, portrait, eye contact with camera, extra fingers, deformed hands, fused gloves, missing "
    "protective equipment, people near operating machinery, cartoon, illustration, 3D render look, CGI, plastic textures, "
    "oversaturated colors, HDR halos, lens flare streaks, fisheye distortion, dutch angle, snow, autumn foliage, palm trees, "
    "mountains, tropical plants, American-style trucks, power lines across the frame, orange-and-white chainsaw, "
    "yellow-and-black machine livery")
VIDEO_NEGATIVE = ("camera shake, handheld wobble, zoom, cuts, sudden speed changes, whip pan, morphing objects, warping trees, "
    "flickering light, pulsing fog density, shimmering leaves, objects appearing or disappearing, changing number of fingers, "
    "changing machine parts, reversing motion, time-lapse artifacts")
NEG_PLUS_01 = "pulsing mist, moving sunbeams, people, worker, animals, forest path, hunting stand, fireflies, still picture, frozen frame"
WAN_NEGATIVE = ", ".join([GLOBAL_NEGATIVE, VIDEO_NEGATIVE, NEG_PLUS_01])

MOTION_TEST = ("Ground mist drifts slowly to the right; sunbeams stay stable and keep their direction; tree trunks stay rigid "
    "and keep their shape; leaves are almost still.")
CAMERA = {
    "169": "Slow, perfectly steady dolly-in deeper into the forest at 1.6 m height, constant speed, 35 mm, no tilt.",
    "916": "Slow steady push-in with a gentle tilt-up of about 5 degrees along the tall trunk, 30 mm, constant speed.",
}
CONSISTENCY = ("The scene stays consistent with the first frame: same trees, same light direction, same mist density. "
    "Photorealistic cinematic live-action footage, natural fine film grain, no text, no logos.")
def wan_prompt(fmt):
    return " ".join([MOTION_TEST, CAMERA[fmt], ACT_LOOK_01, CONSISTENCY])

def write_prompt_file(name, tool, model, params, prompt, negative=None, refs="-"):
    p = DIRS["prompts"] / name
    head = [f"# date_utc: {now_utc()}", f"# tool: {tool}", f"# model: {model}",
            f"# params: {json.dumps(params, ensure_ascii=False)}", f"# refs: {refs}", ""]
    body = ["PROMPT:", prompt] + (["", "NEGATIVE:", negative] if negative else [])
    p.write_text("\n".join(head + body) + "\n", encoding="utf-8")
    add_file(p, kind="prompt")
    return p

RUN["prompts"] = {"flux": {f: flux_prompt(f) for f in FORMATS}, "flux_clip": FLUX_CLIP_PROMPT,
                  "wan": {f: wan_prompt(f) for f in FORMATS}, "wan_negative": WAN_NEGATIVE}
save_run()
for f in RUN_FORMATS:
    print(f, "FLUX słów:", len(flux_prompt(f).split()), "| Wan słów:", len(wan_prompt(f).split()))
''')

code(r'''
import gc
def free_memory(*names):
    g = globals()
    for n in names:
        if n in g:
            del g[n]
    gc.collect()
    if torch.cuda.is_available():
        torch.cuda.empty_cache()
        torch.cuda.ipc_collect()
        print(f"GPU zajęte po czyszczeniu: {torch.cuda.memory_allocated() / 1024**3:.1f} GB")

def is_oom(e):
    return isinstance(e, torch.cuda.OutOfMemoryError) or "out of memory" in str(e).lower()

def kf_name(fmt, seed, tag=""):
    s = f"s{seed}" if seed is not None else "sNA"
    return f"{ACT}_K0_{fmt}_{VERSION}_{s}{tag}.png"
''')

md(r'''
## Krok A — klatka kluczowa `01_K0`
**FLUX.1 schnell jest modelem „gated”** na Hugging Face: zanim uruchomisz ten krok, sam (na swoim koncie):
1. zaloguj się na huggingface.co i na stronie `black-forest-labs/FLUX.1-schnell` zaakceptuj warunki dostępu,
2. utwórz token typu *Read* (Settings → Access Tokens),
3. w Colab: ikona klucza po lewej (*Secrets*) → *Add new secret* → nazwa `HF_TOKEN`, wartość = token → włącz „Notebook access”.

Notatnik czyta token z sekretów — **nigdy nie wklejaj tokenu do kodu ani do czatu**.
Jeśli nie chcesz zakładać konta: w kroku 1 ustaw `KEYFRAME_SOURCE = "upload"` i wgraj własny obraz w komórce niżej.

FLUX (12 mld parametrów) nie mieści się w T4 w zwykłej precyzji, dlatego ładujemy go skwantyzowanego do 4 bitów (NF4). Klatki mają od razu natywny rozmiar Wan (1280×704 / 704×1280) — to rozdzielczość testowa, nie finalna (finalne klatki kluczowe ≥ 2560×1440).
''')

code(r'''
HF_TOKEN = None
try:
    from google.colab import userdata
    HF_TOKEN = userdata.get("HF_TOKEN")
except Exception:
    try:   # plan B: Kaggle (Add-ons -> Secrets -> HF_TOKEN)
        from kaggle_secrets import UserSecretsClient
        HF_TOKEN = UserSecretsClient().get_secret("HF_TOKEN")
    except Exception:
        HF_TOKEN = os.environ.get("HF_TOKEN")
if HF_TOKEN:
    from huggingface_hub import login
    login(token=HF_TOKEN, add_to_git_credential=False)
    print("Zalogowano do Hugging Face (token z sekretów Colab).")
else:
    print("Brak sekretu HF_TOKEN. FLUX.1 schnell wymaga tokenu (model gated). Wan 2.2 działa bez tokenu.")
    if KEYFRAME_SOURCE == "flux":
        print("-> Dodaj sekret HF_TOKEN (instrukcja wyżej) albo ustaw KEYFRAME_SOURCE = 'upload' w kroku 1.")
''')

code(r'''
FLUX_ID = "black-forest-labs/FLUX.1-schnell"
KEYFRAMES = {}   # fmt -> ścieżka klatki wybranej do wideo

def _existing_kf(fmt, seed):
    p = DIRS["keyframes"] / kf_name(fmt, seed)
    return p if (SKIP_EXISTING and p.exists()) else None

if KEYFRAME_SOURCE == "flux":
    need = [(f, SEED_K0 + i) for f in RUN_FORMATS for i in range(N_KEYFRAME_VARIANTS) if not _existing_kf(f, SEED_K0 + i)]
    if need:
        if not HF_TOKEN:
            raise SystemExit("Krok A (FLUX) wymaga HF_TOKEN. Zobacz opis wyżej albo ustaw KEYFRAME_SOURCE='upload'.")
        t0 = time.time()
        from diffusers import FluxPipeline, FluxTransformer2DModel
        from diffusers import BitsAndBytesConfig as DiffusersBnB
        from transformers import T5EncoderModel
        from transformers import BitsAndBytesConfig as TransformersBnB
        fdt = torch.float16 if FLUX_DTYPE == "float16" else torch.bfloat16
        q_d = DiffusersBnB(load_in_4bit=True, bnb_4bit_quant_type="nf4", bnb_4bit_compute_dtype=fdt)
        q_t = TransformersBnB(load_in_4bit=True, bnb_4bit_quant_type="nf4", bnb_4bit_compute_dtype=fdt)
        print("Ładuję FLUX.1 schnell (pierwszy raz: pobieranie ok. 33 GB, kilka-kilkanaście minut)...")
        flux_tr = FluxTransformer2DModel.from_pretrained(FLUX_ID, subfolder="transformer", quantization_config=q_d, torch_dtype=fdt)
        flux_te2 = T5EncoderModel.from_pretrained(FLUX_ID, subfolder="text_encoder_2", quantization_config=q_t, torch_dtype=fdt)
        flux = FluxPipeline.from_pretrained(FLUX_ID, transformer=flux_tr, text_encoder_2=flux_te2, torch_dtype=fdt)
        try:
            flux.to("cuda")
        except Exception as e:
            print("pipe.to('cuda') nie przeszło (", e, ") - włączam CPU offload.")
            flux.enable_model_cpu_offload()
        t_load = time.time() - t0
        for fmt, seed in need:
            w, h = FORMATS[fmt]
            t1 = time.time()
            img = flux(prompt=FLUX_CLIP_PROMPT, prompt_2=flux_prompt(fmt), width=w, height=h,
                       guidance_scale=0.0, num_inference_steps=4, max_sequence_length=256,
                       generator=torch.Generator("cpu").manual_seed(seed)).images[0]
            import numpy as np
            arr = np.asarray(img)
            if arr.mean() < 3:
                print(f"UWAGA: klatka {fmt} s{seed} jest prawie czarna - ustaw FLUX_DTYPE='bfloat16' w kroku 1 i uruchom ponownie.")
            p = DIRS["keyframes"] / kf_name(fmt, seed)
            img.save(p)
            params = {"width": w, "height": h, "steps": 4, "guidance_scale": 0.0, "max_sequence_length": 256,
                      "seed": seed, "quant": "bnb nf4", "dtype": FLUX_DTYPE}
            write_prompt_file(f"{ACT}_K0_{fmt}_{VERSION}.txt", "diffusers FluxPipeline (Colab)", FLUX_ID, params,
                              flux_prompt(fmt) + "\n\n[CLIP prompt] " + FLUX_CLIP_PROMPT, negative=None, refs="brak (test)")
            add_file(p, kind="keyframe", fmt=fmt, seed=seed, seconds=round(time.time() - t1, 1))
            print("Zapisano", p.name, f"({time.time() - t1:.0f} s)")
        RUN["steps"]["A_flux"] = {"seconds_load": round(t_load, 1), "seconds_total": round(time.time() - t0, 1)}
        save_run()
        free_memory("flux", "flux_tr", "flux_te2")
        # zwalniamy dysk przed pobraniem Wan (FLUX zajmuje ok. 33 GB w cache)
        cache = pathlib.Path.home() / ".cache/huggingface/hub/models--black-forest-labs--FLUX.1-schnell"
        shutil.rmtree(cache, ignore_errors=True)
    else:
        print("Klatki K0 już istnieją - pomijam generowanie (SKIP_EXISTING=True).")
    for fmt in RUN_FORMATS:
        KEYFRAMES[fmt] = DIRS["keyframes"] / kf_name(fmt, SEED_K0 + KEYFRAME_PICK)
''')

md(r'''
### Krok A — wariant bez tokenu: klatka z Wan 2.2 (`KEYFRAME_SOURCE = "wan_t2i"`)
Ten sam model co wideo (Apache 2.0, bez konta Hugging Face) generuje pojedynczą klatkę (`num_frames=1`). Używany w przebiegu automatycznym na Kaggle (D-023).
''')

code(r'''
if KEYFRAME_SOURCE == "wan_t2i":
    WAN_ID_T2I = "Wan-AI/Wan2.2-TI2V-5B-Diffusers"
    need = [(f, SEED_K0 + i) for f in RUN_FORMATS for i in range(N_KEYFRAME_VARIANTS) if not _existing_kf(f, SEED_K0 + i)]
    if need:
        t0 = time.time()
        import numpy as np
        from PIL import Image
        from diffusers import WanPipeline, AutoencoderKLWan, WanTransformer3DModel
        from transformers import UMT5EncoderModel, AutoTokenizer
        # Bez CPU offload (zjadał ~28 GB RAM i zabijał proces na Kaggle, D-023):
        # 1) koder tekstu na drugiej karcie (Kaggle ma 2x T4) liczy prompty i znika,
        # 2) model obrazu (fp16) i VAE (fp32) siedzą w całości na pierwszej karcie.
        TE_DEV = "cuda:1" if torch.cuda.device_count() > 1 else "cuda:0"
        print("Ładuję koder tekstu UMT5 na", TE_DEV, "(pierwszy raz: pobieranie ok. 22 GB całego modelu)...")
        tok_i = AutoTokenizer.from_pretrained(WAN_ID_T2I, subfolder="tokenizer")
        te_i = UMT5EncoderModel.from_pretrained(WAN_ID_T2I, subfolder="text_encoder", torch_dtype=torch.bfloat16,
                                                device_map={"": TE_DEV})
        enc_i = WanPipeline.from_pretrained(WAN_ID_T2I, text_encoder=te_i, tokenizer=tok_i, transformer=None, vae=None,
                                            torch_dtype=torch.bfloat16)
        EMB_I = {}
        with torch.no_grad():
            for fmt in sorted({f for f, _ in need}):
                pe, ne = enc_i.encode_prompt(prompt=flux_prompt(fmt), negative_prompt=GLOBAL_NEGATIVE,
                                             do_classifier_free_guidance=True, num_videos_per_prompt=1,
                                             max_sequence_length=512, device=TE_DEV, dtype=torch.bfloat16)
                EMB_I[fmt] = (pe.to("cuda:0", torch.float16), ne.to("cuda:0", torch.float16))
        free_memory("enc_i", "te_i", "tok_i")
        import gc; gc.collect(); torch.cuda.empty_cache()
        print("Prompty policzone:", list(EMB_I))
        vae_i = AutoencoderKLWan.from_pretrained(WAN_ID_T2I, subfolder="vae", torch_dtype=torch.float32)
        tr_i = WanTransformer3DModel.from_pretrained(WAN_ID_T2I, subfolder="transformer", torch_dtype=torch.float16)
        t2i = WanPipeline.from_pretrained(WAN_ID_T2I, vae=vae_i, transformer=tr_i, text_encoder=None, tokenizer=None,
                                          torch_dtype=torch.float16)
        # model (10 GB) i VAE nie mieszczą się razem na T4 -> na kartę wchodzi tylko to, co akurat liczy.
        # RAM jest już mały, bo koder tekstu (11 GB) został usunięty wyżej.
        t2i.enable_model_cpu_offload(gpu_id=0)
        if hasattr(t2i.vae, "enable_tiling"):
            try:
                t2i.vae.enable_tiling()
            except Exception:
                pass
        t_load = time.time() - t0
        try:
            import psutil; print(f"Model gotowy (offload). RAM procesu: {psutil.Process().memory_info().rss / 1024**3:.1f} GB")
        except Exception:
            pass
        for fmt, seed in need:
            w, h = FORMATS[fmt]
            t1 = time.time()
            frame = None
            pe, ne = EMB_I[fmt]
            for nf in (1, 5):   # 1 klatka = obraz; gdyby model jej nie przyjął - 5 klatek i bierzemy pierwszą
                try:
                    with torch.no_grad():
                        out = t2i(prompt_embeds=pe, negative_prompt_embeds=ne, height=h, width=w,
                                  num_frames=nf, num_inference_steps=30, guidance_scale=5.0,
                                  generator=torch.Generator("cpu").manual_seed(seed), output_type="np").frames
                    frame = np.asarray(out[0][0])
                    break
                except Exception as e:
                    print(f"num_frames={nf} nie zadziałało ({type(e).__name__}: {str(e)[:200]})")
            if frame is None:
                raise SystemExit("Nie udało się wygenerować klatki startowej z Wan.")
            if frame.dtype != np.uint8:
                frame = (np.clip(np.nan_to_num(frame), 0, 1) * 255).round().astype("uint8")
            if frame.mean() < 3:
                print(f"UWAGA: klatka {fmt} s{seed} jest prawie czarna (NaN w fp16?).")
            img = Image.fromarray(frame)
            p = DIRS["keyframes"] / kf_name(fmt, seed)
            img.save(p)
            params = {"width": w, "height": h, "num_frames": nf, "steps": 30, "guidance_scale": 5.0, "seed": seed,
                      "dtype": "fp16 transformer, bf16 text encoder, fp32 VAE"}
            write_prompt_file(f"{ACT}_K0_{fmt}_{VERSION}.txt", "diffusers WanPipeline (Kaggle)", WAN_ID_T2I, params,
                              flux_prompt(fmt), negative=GLOBAL_NEGATIVE, refs="brak (test)")
            add_file(p, kind="keyframe_wan", fmt=fmt, seed=seed, seconds=round(time.time() - t1, 1))
            del out, frame, img
            import gc; gc.collect(); torch.cuda.empty_cache()
            try:
                import psutil; ram = psutil.Process().memory_info().rss / 1024**3
            except Exception:
                ram = float("nan")
            print("Zapisano", p.name, f"({time.time() - t1:.0f} s, RAM procesu {ram:.1f} GB)")
        RUN["steps"]["A_wan_t2i"] = {"seconds_load": round(t_load, 1), "seconds_total": round(time.time() - t0, 1)}
        save_run()
        free_memory("t2i", "tr_i", "vae_i", "EMB_I", "pe", "ne")
    else:
        print("Klatki K0 już istnieją - pomijam generowanie (SKIP_EXISTING=True).")
    for fmt in RUN_FORMATS:
        KEYFRAMES[fmt] = DIRS["keyframes"] / kf_name(fmt, SEED_K0 + KEYFRAME_PICK)
''')

md(r'''
### Krok A — alternatywa: własny obraz startowy (`KEYFRAME_SOURCE = "upload"`)
Wgraj **jeden lub dwa** obrazy: najlepiej osobny kadr poziomy i pionowy. Jeśli wgrasz jeden, notatnik wytnie z niego oba formaty (środek kadru), co jest gorsze niż osobne kompozycje. Obraz musi mieć **licencję pozwalającą na użytek komercyjny** — wpisz źródło i link do licencji w `UPLOAD_SOURCE_NOTE` (krok 1).
''')

code(r'''
from PIL import Image, ImageOps

def cover_fit(img, size):
    return ImageOps.fit(img.convert("RGB"), size, method=Image.LANCZOS, centering=(0.5, 0.5))

if KEYFRAME_SOURCE == "upload":
    have = {f: DIRS["keyframes"] / kf_name(f, None, "_upload") for f in RUN_FORMATS}
    if SKIP_EXISTING and all(p.exists() for p in have.values()):
        print("Wgrane klatki już są - pomijam.")
    else:
        if not UPLOAD_SOURCE_NOTE.strip():
            print("UWAGA: UPLOAD_SOURCE_NOTE jest puste - dopisz źródło i licencję obrazu w kroku 1.")
        # Kaggle najpierw: obraz dodany jako Dataset trafia do /kaggle/input.
        # (Obraz Kaggle ma zainstalowany pakiet google.colab, więc nie można polegać na ImportError -
        #  files.upload() czekałby wiecznie na okno, którego nikt nie zobaczy; v9 straciła na tym 3,5 h GPU.)
        if os.path.isdir("/kaggle/input"):
            up = [str(q) for q in pathlib.Path("/kaggle/input").rglob("*") if q.suffix.lower() in (".jpg", ".jpeg", ".png")]
            print("Kaggle - znalezione obrazy:", up)
        else:
            from google.colab import files
            print("Wybierz plik(i) JPG/PNG...")
            up = list(files.upload())
        imgs = [Image.open(pathlib.Path(n)) for n in up]
        if not imgs:
            raise SystemExit("Nie wgrano żadnego obrazu.")
        land = max(imgs, key=lambda im: im.width / im.height)
        port = min(imgs, key=lambda im: im.width / im.height)
        for f in RUN_FORMATS:
            src = land if f == "169" else port
            out = cover_fit(src, FORMATS[f])
            out.save(have[f])
            add_file(have[f], kind="keyframe_upload", fmt=f, source_note=UPLOAD_SOURCE_NOTE,
                     original_size=f"{src.width}x{src.height}")
            print("Zapisano", have[f].name)
    for f in RUN_FORMATS:
        KEYFRAMES[f] = have[f]

for f, p in KEYFRAMES.items():
    if not p.exists():
        raise SystemExit(f"Brak klatki startowej {p.name}. Wróć do kroku A.")
    print(f, "->", p.name)
try:
    from IPython.display import display
    for p in KEYFRAMES.values():
        im = Image.open(p); im.thumbnail((640, 640)); display(im)
except Exception:
    pass
''')

md(r'''
## Krok B — wideo z klatki `01_K0` (Wan 2.2 TI2V-5B, image-to-video)
Najdłuższy krok. Kolejność, żeby zmieścić się w darmowym T4 (15 GB VRAM, ok. 12 GB RAM):
1. koder tekstu (UMT5) liczy prompty raz i jest usuwany z pamięci,
2. model wideo (5 mld parametrów, fp16 — T4 nie ma sprzętowego bf16) liczy ruch; wynik pośredni (latenty) zapisuje się od razu na dysk,
3. dekoder VAE (fp32) zamienia latenty na klatki.

Pasek postępu pokazuje kroki próbkowania. Szacunek czasu w instrukcji. **Nie zamykaj karty przeglądarki.**
''')

code(r'''
WAN_ID = "Wan-AI/Wan2.2-TI2V-5B-Diffusers"
P = PRESETS[PRESET]
EMB_PATH = DIRS["raw"] / f"_wan_prompt_embeds_{VERSION}.pt"

if SKIP_EXISTING and EMB_PATH.exists():
    EMB = torch.load(EMB_PATH)
    print("Embeddingi promptów wczytane z dysku.")
else:
    t0 = time.time()
    from diffusers import WanImageToVideoPipeline
    from transformers import UMT5EncoderModel, AutoTokenizer
    print("Ładuję koder tekstu UMT5 (pierwszy raz: pobieranie ok. 11 GB)...")
    tok = AutoTokenizer.from_pretrained(WAN_ID, subfolder="tokenizer")
    te = None
    for te_dtype in (torch.bfloat16, torch.float16):   # bf16 na T4 jest emulowany (wolny), ale to jedno przejście
        try:
            te = UMT5EncoderModel.from_pretrained(WAN_ID, subfolder="text_encoder", torch_dtype=te_dtype, device_map={"": 0})
            enc = WanImageToVideoPipeline.from_pretrained(WAN_ID, text_encoder=te, tokenizer=tok,
                                                          transformer=None, vae=None, torch_dtype=te_dtype)
            EMB = {}
            with torch.no_grad():
                for f in FORMATS:
                    pe, ne = enc.encode_prompt(prompt=wan_prompt(f), negative_prompt=WAN_NEGATIVE,
                                               do_classifier_free_guidance=True, num_videos_per_prompt=1,
                                               max_sequence_length=512, device="cuda", dtype=te_dtype)
                    if torch.isnan(pe).any() or torch.isnan(ne).any():
                        raise FloatingPointError("NaN w embeddingach")
                    EMB[f] = (pe.to(torch.float16).cpu(), ne.to(torch.float16).cpu())
            RUN["steps"]["B_text_encoder_dtype"] = str(te_dtype)
            break
        except Exception as e:
            print(f"Koder tekstu w {te_dtype} nie zadziałał ({type(e).__name__}: {str(e)[:200]}) - próbuję dalej.")
            EMB = None
        finally:
            free_memory("enc", "te")
    if not EMB:
        raise SystemExit("Nie udało się policzyć promptów. Odeślij treść błędu.")
    del tok
    torch.save(EMB, EMB_PATH)
    RUN["steps"]["B_text_encoder_seconds"] = round(time.time() - t0, 1)
    save_run()
print("Prompty gotowe:", list(EMB))
''')

code(r'''
from diffusers import WanImageToVideoPipeline, WanTransformer3DModel, AutoencoderKLWan

def lat_path(fmt):
    return DIRS["raw"] / f"{ACT}_V1_{fmt}_{VERSION}_s{SEED_V1}_latents.pt"
def mp4_path(fmt):
    return DIRS["raw"] / f"{ACT}_V1_{fmt}_{VERSION}_s{SEED_V1}.mp4"

todo_gen = [f for f in RUN_FORMATS if not (SKIP_EXISTING and (lat_path(f).exists() or mp4_path(f).exists()))]
pipe = None
if todo_gen:
    t0 = time.time()
    print("Ładuję model wideo Wan 2.2 TI2V-5B (pierwszy raz: pobieranie ok. 10 GB)...")
    vae = AutoencoderKLWan.from_pretrained(WAN_ID, subfolder="vae", torch_dtype=torch.float32)
    if WAN_MEMORY_MODE == "offload":   # model zostaje w RAM, na kartę wchodzi warstwa po warstwie
        transformer = WanTransformer3DModel.from_pretrained(WAN_ID, subfolder="transformer", torch_dtype=torch.float16)
    else:
        try:
            transformer = WanTransformer3DModel.from_pretrained(WAN_ID, subfolder="transformer", torch_dtype=torch.float16,
                                                                device_map="cuda")
        except Exception as e:
            print("Ładowanie bezpośrednio na GPU niedostępne (", str(e)[:120], ") - ładuję przez RAM.")
            transformer = WanTransformer3DModel.from_pretrained(WAN_ID, subfolder="transformer", torch_dtype=torch.float16)
    pipe = WanImageToVideoPipeline.from_pretrained(WAN_ID, vae=vae, transformer=transformer,
                                                   text_encoder=None, tokenizer=None, torch_dtype=torch.float16)
    print("expand_timesteps (tryb TI2V):", pipe.config.get("expand_timesteps"))
    if WAN_MEMORY_MODE == "offload":
        # Model 5B (10 GB) + aktywacje 49 klatek 720p nie mieszczą się na T4 (D-023, przebieg v7: OOM).
        # Group offloading: warstwy modelu wjeżdżają na kartę tylko na czas liczenia (wolniej, ale mieści się).
        try:
            pipe.transformer.enable_group_offload(onload_device=torch.device("cuda:0"), offload_device=torch.device("cpu"),
                                                  offload_type="leaf_level", use_stream=True)
            pipe.vae.to("cuda:0")
            print("Pamięć: group offloading modelu (leaf_level), VAE na GPU")
        except Exception as e:
            print("Group offloading niedostępny (", type(e).__name__, str(e)[:160], ") - sequential CPU offload.")
            pipe.enable_sequential_cpu_offload(gpu_id=0)
    else:
        pipe.to("cuda")
    if hasattr(pipe.vae, "enable_tiling"):
        try:
            pipe.vae.enable_tiling(); print("VAE tiling: włączony")
        except Exception as e:
            print("VAE tiling niedostępny:", e)
    RUN["steps"]["B_load_seconds"] = round(time.time() - t0, 1)
    save_run()

    for fmt in todo_gen:
        w, h = FORMATS[fmt]
        img = Image.open(KEYFRAMES[fmt]).convert("RGB")
        if img.size != (w, h):
            img = cover_fit(img, (w, h))
        pe, ne = EMB[fmt]
        params = {"width": w, "height": h, "num_frames": P["num_frames"], "fps": FPS, "steps": P["steps"],
                  "guidance_scale": GUIDANCE_WAN, "seed": SEED_V1, "dtype": "float16 (transformer), float32 (VAE)",
                  "first_frame": KEYFRAMES[fmt].name, "last_frame": None}
        write_prompt_file(f"{ACT}_V1_{fmt}_{VERSION}.txt", "diffusers WanImageToVideoPipeline (Colab)", WAN_ID,
                          params, wan_prompt(fmt), negative=WAN_NEGATIVE, refs=KEYFRAMES[fmt].name)
        print(f"Generuję {fmt}: {w}x{h}, {P['num_frames']} klatek, {P['steps']} kroków...")
        t1 = time.time()
        try:
            with torch.no_grad():
                lat = pipe(image=img, prompt_embeds=pe.to("cuda"), negative_prompt_embeds=ne.to("cuda"),
                           height=h, width=w, num_frames=P["num_frames"], num_inference_steps=P["steps"],
                           guidance_scale=GUIDANCE_WAN, generator=torch.Generator("cpu").manual_seed(SEED_V1),
                           output_type="latent").frames
        except Exception as e:
            if is_oom(e):
                free_memory()
                raise SystemExit("Brak pamięci GPU (OOM). W kroku 1 ustaw WAN_MEMORY_MODE='offload' albo PRESET='proba' "
                                 "i uruchom ponownie (gotowe pliki zostaną pominięte).")
            raise
        if torch.isnan(lat).any():
            print("UWAGA: NaN w wyniku - obraz może być czarny. Odeślij ZIP, opiszę obejście.")
        torch.save(lat.cpu(), lat_path(fmt))
        sec = round(time.time() - t1, 1)
        RUN["steps"][f"B_gen_{fmt}_seconds"] = sec
        add_file(lat_path(fmt), kind="latents", fmt=fmt, seconds=sec)
        print(f"Latenty {fmt} zapisane ({sec/60:.1f} min).")
        del lat
        gc.collect(); torch.cuda.empty_cache()
else:
    print("Latenty/MP4 już istnieją - pomijam generowanie.")
''')

code(r'''
def decode_to_frames(fmt, vae, video_processor):
    vae.to("cuda")
    lat = torch.load(lat_path(fmt)).to("cuda", torch.float32)
    # dekodowanie jak w WanImageToVideoPipeline (diffusers 0.43.0, gałąź output_type != "latent")
    mean = torch.tensor(vae.config.latents_mean).view(1, vae.config.z_dim, 1, 1, 1).to(lat.device, lat.dtype)
    inv_std = 1.0 / torch.tensor(vae.config.latents_std).view(1, vae.config.z_dim, 1, 1, 1).to(lat.device, lat.dtype)
    lat = lat / inv_std + mean
    with torch.no_grad():
        video = vae.decode(lat, return_dict=False)[0]
    return video_processor.postprocess_video(video, output_type="pil")[0]

def encode_mp4(frames, out_path):
    tmp = pathlib.Path("/tmp/wm_frames") if os.path.isdir("/tmp") else pathlib.Path("wm_frames")
    shutil.rmtree(tmp, ignore_errors=True); tmp.mkdir(parents=True)
    for i, fr in enumerate(frames):
        fr.save(tmp / f"{i:05d}.png")
    cmd = (f'ffmpeg -y -loglevel error -framerate {FPS} -i "{tmp}/%05d.png" -c:v libx264 -preset slow -crf 12 '
           f'-pix_fmt yuv420p -movflags +faststart "{out_path}"')
    r = subprocess.run(cmd, shell=True, capture_output=True, text=True)
    if r.returncode != 0:
        raise RuntimeError(r.stderr[-1500:])
    shutil.rmtree(tmp, ignore_errors=True)

todo_dec = [f for f in RUN_FORMATS if lat_path(f).exists() and not (SKIP_EXISTING and mp4_path(f).exists())]
if todo_dec:
    if pipe is None:   # sesja wznowiona: ładujemy tylko VAE
        from diffusers.video_processor import VideoProcessor
        vae = AutoencoderKLWan.from_pretrained(WAN_ID, subfolder="vae", torch_dtype=torch.float32).to("cuda")
        vp = VideoProcessor(vae_scale_factor=vae.config.scale_factor_spatial)
    else:
        vae, vp = pipe.vae, pipe.video_processor
    if hasattr(vae, "enable_tiling"):
        try: vae.enable_tiling()
        except Exception: pass
    pending = []
    for fmt in todo_dec:
        t1 = time.time()
        try:
            frames = decode_to_frames(fmt, vae, vp)
        except Exception as e:
            if is_oom(e):
                print(f"Za mało pamięci na dekodowanie {fmt} przy załadowanym modelu - spróbuję po jego zwolnieniu.")
                pending.append(fmt); free_memory(); continue
            raise
        encode_mp4(frames, mp4_path(fmt))
        add_file(mp4_path(fmt), kind="video", fmt=fmt, frames=len(frames), fps=FPS, seconds_decode=round(time.time() - t1, 1))
        print("Zapisano", mp4_path(fmt).name, f"({len(frames)} klatek)")
        del frames; gc.collect(); torch.cuda.empty_cache()
    if pending:
        if pipe is not None:
            pipe.transformer = None
        free_memory("transformer")
        vae.to("cuda")
        for fmt in pending:
            frames = decode_to_frames(fmt, vae, vp)
            encode_mp4(frames, mp4_path(fmt))
            add_file(mp4_path(fmt), kind="video", fmt=fmt, frames=len(frames), fps=FPS)
            print("Zapisano", mp4_path(fmt).name)
            del frames; gc.collect(); torch.cuda.empty_cache()
free_memory("pipe", "transformer", "vae")
save_run()
''')

md(r'''
## Krok C — podgląd, metadane i ZIP
- 60 klatek rozłożonych równo na klip (tyle, ile ma akt 01 na stronie) jako JPG + arkusz kontaktowy,
- podgląd **tam i z powrotem** (`_pingpong.mp4`) — tak zachowa się obraz przy przewijaniu strony w górę i w dół,
- wiersze do `assets-src/_log/generations.csv` i plik `run_v001.json` (prompty, seedy, wersje, czasy).
''')

code(r'''
N_PREVIEW = 60   # = N aktu 01 (SCENE_SPECIFICATIONS §0.1)
for fmt in RUN_FORMATS:
    src = mp4_path(fmt)
    if not src.exists():
        print("Brak", src.name, "- pomijam podgląd."); continue
    d = DIRS["preview"] / fmt
    shutil.rmtree(d, ignore_errors=True); d.mkdir(parents=True)
    nf = int(_sh(f'ffprobe -v error -select_streams v:0 -count_frames -show_entries stream=nb_read_frames -of csv=p=0 "{src}"') or 0)
    if nf <= 0:
        print("Nie udało się policzyć klatek", src.name); continue
    idx = sorted({round(i * (nf - 1) / (N_PREVIEW - 1)) for i in range(N_PREVIEW)})
    sel = "+".join(f"eq(n\\,{i})" for i in idx)
    _sh(f'ffmpeg -y -loglevel error -i "{src}" -vf "select=\'{sel}\'" -vsync vfr -q:v 2 "{d}/{ACT}_{fmt}_%04d.jpg"')
    cols = 10 if fmt == "169" else 12
    rows = -(-len(idx) // cols)
    sheet = DIRS["preview"] / f"{ACT}_V1_{fmt}_{VERSION}_contact.jpg"
    _sh(f'ffmpeg -y -loglevel error -i "{d}/{ACT}_{fmt}_%04d.jpg" -vf "scale=320:-1,tile={cols}x{rows}" -frames:v 1 -q:v 3 "{sheet}"')
    pp = DIRS["preview"] / f"{ACT}_V1_{fmt}_{VERSION}_pingpong.mp4"
    _sh(f'ffmpeg -y -loglevel error -i "{src}" -filter_complex "[0:v]split[a][b];[b]reverse[r];[a][r]concat=n=2:v=1" '
        f'-c:v libx264 -crf 18 -pix_fmt yuv420p "{pp}"')
    for p in [sheet, pp]:
        if p.exists():
            add_file(p, kind="preview", fmt=fmt)
    print(fmt, f"klatek w klipie: {nf}, podgląd: {len(idx)} JPG,", "arkusz OK" if sheet.exists() else "arkusz BRAK")

# wiersze do assets-src/_log/generations.csv (kolumny jak w projekcie)
import csv
cols = ["id","date","tool","model_version","asset_id","format","version","seed","prompt_file","inputs_refs","output_file","params","status","notes"]
rows = []
today = datetime.date.today().isoformat()
for f in RUN["files"]:
    if f.get("kind") not in ("keyframe", "keyframe_wan", "keyframe_upload", "video"):
        continue
    name = pathlib.Path(f["path"]).name
    is_vid = f["kind"] == "video"
    rows.append({
        "id": "", "date": today,
        "tool": "Colab T4 / diffusers " + RUN.get("versions", {}).get("diffusers", "?"),
        "model_version": WAN_ID if is_vid or f["kind"] == "keyframe_wan" else (FLUX_ID if f["kind"] == "keyframe" else "upload"),
        "asset_id": f"{ACT}_V1" if is_vid else f"{ACT}_K0", "format": f.get("fmt", ""), "version": VERSION,
        "seed": SEED_V1 if is_vid else f.get("seed", "NA"),
        "prompt_file": f"{ACT}_{'V1' if is_vid else 'K0'}_{f.get('fmt','')}_{VERSION}.txt",
        "inputs_refs": KEYFRAMES.get(f.get("fmt"), pathlib.Path("-")).name if is_vid else "-",
        "output_file": name, "params": json.dumps(RUN["settings"], ensure_ascii=False) if is_vid else "steps=4;guidance=0",
        "status": "gen", "notes": "test darmowego AI (D-022); Wizualizacja" + (f"; zrodlo: {f.get('source_note')}" if f.get("source_note") else "")})
gl = DIRS["log"] / f"generations_rows_{VERSION}.csv"
with open(gl, "w", newline="", encoding="utf-8") as fh:
    wr = csv.DictWriter(fh, fieldnames=cols); wr.writeheader(); wr.writerows(rows)
add_file(gl, kind="log")
RUN["finished_utc"] = now_utc()
save_run()

zip_base = (pathlib.Path("/kaggle/working") if os.path.isdir("/kaggle/working") else pathlib.Path("/content") if os.path.isdir("/content") else pathlib.Path(".")) / f"WM_test_{ACT}_{VERSION}"
zip_path = shutil.make_archive(str(zip_base), "zip", root_dir=OUT_ROOT, base_dir=ACT)
size_mb = os.path.getsize(zip_path) / 1024**2
print(f"ZIP gotowy: {zip_path} ({size_mb:.0f} MB)")
if USE_DRIVE and str(OUT_ROOT).startswith("/content/drive"):
    shutil.copy(zip_path, OUT_ROOT / pathlib.Path(zip_path).name)
    print("Kopia ZIP jest też na Twoim Google Drive w folderze WM_test_act01.")
try:
    from google.colab import files
    files.download(zip_path)
except Exception as e:
    print("Automatyczne pobieranie nie ruszyło (", e, "). Pobierz ZIP z panelu Pliki po lewej (folder /content) albo z Drive.")
''')

md(r'''
## Gotowe
Odeślij plik `WM_test_01-forest_v001.zip`. Kryteria oceny i miejsce wypakowania: `docs/TEST_DARMOWE_AI.md`.
Po zakończeniu: *Środowisko wykonawcze → Odłącz i usuń środowisko wykonawcze* — oszczędza darmowy limit GPU.
''')

nb = {"nbformat": 4, "nbformat_minor": 0,
      "metadata": {"colab": {"provenance": [], "gpuType": "T4", "name": "act01_free_ai_test.ipynb"},
                   "accelerator": "GPU",
                   "kernelspec": {"name": "python3", "display_name": "Python 3"},
                   "language_info": {"name": "python"}},
      "cells": cells}
out = sys.argv[1]
if "--kaggle" in sys.argv:   # przebieg automatyczny przez Kaggle CLI (D-023): bez Drive, bez tokenu HF
    for c in cells:
        if c["cell_type"] != "code":
            continue
        src = "".join(c["source"])
        src = src.replace('N_KEYFRAME_VARIANTS = 3 ', 'N_KEYFRAME_VARIANTS = 1 ')
        src = src.replace('USE_DRIVE = True ', 'USE_DRIVE = False')
        src = src.replace('WAN_MEMORY_MODE = "gpu"    ', 'WAN_MEMORY_MODE = "offload"').replace('KEYFRAME_SOURCE = "flux"   ', 'KEYFRAME_SOURCE = "wan_t2i"')
        c["source"] = src.splitlines(keepends=True)
    if "--keyframes-dataset" in sys.argv:   # klatki K0 z poprzedniego przebiegu jako prywatny Dataset Kaggle
        for c in cells:
            if c["cell_type"] == "code":
                src = "".join(c["source"]).replace('KEYFRAME_SOURCE = "wan_t2i"', 'KEYFRAME_SOURCE = "upload" ')
                src = src.replace('UPLOAD_SOURCE_NOTE = ""   ', 'UPLOAD_SOURCE_NOTE = "Wan 2.2 TI2V-5B (wan_t2i), Kaggle v7/v8, Apache 2.0"')
                c["source"] = src.splitlines(keepends=True)
    if "--short" in sys.argv:   # oszczędzanie limitu GPU: tylko 16:9, 33 klatki (~1,4 s)
        for c in cells:
            if c["cell_type"] == "code":
                src = "".join(c["source"]).replace('RUN_FORMATS = ["169", "916"]', 'RUN_FORMATS = ["169"]')
                src = src.replace('"proba":    {"num_frames": 49,', '"proba":    {"num_frames": 33,')
                c["source"] = src.splitlines(keepends=True)
    nb["metadata"].pop("colab", None)
with open(out, "w", encoding="utf-8", newline="\n") as fh:
    json.dump(nb, fh, ensure_ascii=False, indent=1)
print("written", out, len(cells), "cells")
