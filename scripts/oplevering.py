"""Zet alles wat bij een aflevering hoort bij elkaar en maakt er één zip van.

    python scripts/oplevering.py <naam>

Draai dit na render.ts, controle.py en kijkblad.py. Het maakt de kleine preview met geluid, schrijft de metingen en de gesproken
tekst weg en kopieert de nieuwskeuze uit redactie/. Alles komt in uitvoer/, dus buiten git. Het verandert niets aan de aflevering
en publiceert niets. Wat verplicht is en ontbreekt, staat in de uitvoer en geeft code 1.
"""
import json
import shutil
import subprocess
import sys
import zipfile
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

from thema import lees

BASIS = Path(__file__).resolve().parent.parent
args, _, bestand = lees(sys.argv[1:])
if not args:
    raise SystemExit("Geef de naam van een aflevering.")
naam = args[0]
uit = BASIS / "uitvoer" / bestand
film = uit / f"{bestand}.mp4"
if not film.exists():
    raise SystemExit(f"{film} bestaat nog niet. Draai eerst node scripts/render.ts {naam}.")
a = json.loads((BASIS / "afleveringen" / f"{naam}.json").read_text(encoding="utf-8"))
wereld = a.get("selectie", {}).get("bereik") == "wereld"

# Van elk onderdeel de opdracht. De uitkomst is altijd vers, dus hij hoort bij deze film.
METINGEN = {
    "gesproken-tekst.txt": ["scripts/gesproken.ts", naam],
    "metingen-beeld-en-kijktijd.txt": ["scripts/beeldverdeling.ts", naam],
    "metingen-regie-en-kaartanimaties.txt": ["scripts/regie.ts", naam, "--momenten"],
    "montage-en-duur.txt": ["scripts/overzicht.ts", naam],
}


def meet(regel):
    doel, opdracht = regel
    r = subprocess.run(["node", *opdracht], cwd=BASIS, capture_output=True, text=True)
    (uit / doel).write_text(r.stdout + (r.stderr if r.returncode else ""), encoding="utf-8")
    return None if r.returncode == 0 else f"{opdracht[0]} gaf een fout, zie {doel}"


def preview():
    r = subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(film), "-vf", "scale=540:-2", "-c:v", "libx264", "-crf", "27", "-preset", "veryfast",
                        "-c:a", "aac", "-b:a", "128k", "-movflags", "+faststart", str(uit / f"{bestand}-preview.mp4")], capture_output=True, text=True)
    return None if r.returncode == 0 else f"de preview is mislukt: {r.stderr[:200]}"


with ThreadPoolExecutor(3) as pool:
    klein = pool.submit(preview)
    mist = [m for m in [*pool.map(meet, METINGEN.items()), klein.result()] if m]

for deel in ["", "-ranglijst.md", "-longlist.json"]:
    bron = BASIS / "redactie" / (f"{naam}{deel}" if deel else f"{naam}.md")
    if bron.exists():
        shutil.copy(bron, uit / (bron.name if deel else f"{naam}-redactie.md"))
    elif wereld or not deel:
        mist.append(f"{bron.relative_to(BASIS)} ontbreekt")

for eind in [".srt", "-bronnen.md", "-beeldverslag.md", "-storyboard.md", "-voice-over.wav", "-kijkblad.jpg"]:
    if not (uit / f"{bestand}{eind}").exists():
        mist.append(f"{bestand}{eind} ontbreekt")
controle = uit / "controle.txt"
if not controle.exists() or controle.stat().st_mtime < film.stat().st_mtime:
    mist.append("controle.txt is ouder dan de film of ontbreekt. Draai python scripts/controle.py opnieuw")

zip_pad = uit.parent / f"{bestand}.zip"
# De ruwe schermmeting is groot en alleen voor de controle. Losse proefbeelden horen bij een eerdere stand.
inhoud = sorted(p for p in uit.iterdir() if p.is_file() and not p.name.endswith("-meting.json") and not p.name.startswith("beeld-"))
with zipfile.ZipFile(zip_pad, "w") as z:
    for p in inhoud:
        z.write(p, p.name, zipfile.ZIP_STORED if p.suffix in {".mp4", ".jpg", ".png"} else zipfile.ZIP_DEFLATED)
print(f"{zip_pad.relative_to(BASIS)}, {zip_pad.stat().st_size / 1e6:.0f} MB, {len(inhoud)} bestanden")
for p in inhoud:
    print(f"  {p.name}")
for m in mist:
    print(f"MIST {m}")
sys.exit(1 if mist else 0)
