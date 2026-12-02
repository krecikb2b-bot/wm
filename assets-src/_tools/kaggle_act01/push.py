"""Wysyła test aktu 01 na Kaggle (GPU T4, internet włączony) — D-023.
Użycie: python push.py            (wymaga wcześniejszego `python -m kaggle auth login`)
"""
import json, pathlib, subprocess, sys

HERE = pathlib.Path(__file__).parent
NB = "act01_free_ai_test_kaggle.ipynb"

def kaggle(*args):
    r = subprocess.run([sys.executable, "-m", "kaggle", *args], capture_output=True, text=True, cwd=HERE)
    return r.returncode, (r.stdout + r.stderr).strip()

from kaggle.api.kaggle_api_extended import KaggleApi  # noqa: E402
api = KaggleApi(); api.authenticate()
user = api.get_config_value("username") or ""
if not user:
    rc, out = kaggle("config", "view")
    for line in out.splitlines():
        if "username" in line:
            user = line.split(":", 1)[1].strip()
if not user:
    sys.exit("Nie znam nazwy użytkownika Kaggle — zaloguj się: python -m kaggle auth login")

meta = {
    "id": f"{user}/wm-act01-free-ai-test",
    "title": "WM act01 free AI test",
    "code_file": NB,
    "language": "python",
    "kernel_type": "notebook",
    "is_private": True,
    "enable_gpu": True,
    "enable_internet": True,
    "machine_shape": "NvidiaTeslaT4",
    "dataset_sources": [f"{user}/wm-act01-keyframes"] if "--keyframes-dataset" in sys.argv else [], "competition_sources": [], "kernel_sources": [], "model_sources": [],
}
(HERE / "kernel-metadata.json").write_text(json.dumps(meta, indent=2), encoding="utf-8")
rc, out = kaggle("kernels", "push", "-p", str(HERE), "--accelerator", "NvidiaTeslaT4")
print(out)
sys.exit(rc)
