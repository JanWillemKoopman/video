"""Meet of er buiten de ondertitels steeds iets beweegt. Meldt elke passage waarin het beeld stilstaat.

    python scripts/beweging.py <naam> [map] [--theme NOS]
"""
import json
import subprocess
import sys
from pathlib import Path

import numpy as np

from thema import lees

BASIS = Path(__file__).resolve().parent.parent
B, H, FPS = 108, 192, 10
# Ondertitels staan tussen 1300 en 1500 van de 1920 beeldlijnen, in het verhaaltemplate bovenaan tussen 250 en 370
# en in het thema NOS op de naad tussen kaart en beeld.
def band(naam: str, thema: str = "default") -> slice:
    a = json.loads((BASIS / "afleveringen" / f"{naam}.json").read_text(encoding="utf-8"))
    van, tot = (940, 1040) if thema == "NOS" else (250, 370) if a.get("werkwijze") == 3 else (1290, 1510)
    return slice(int(van / 1920 * H), int(tot / 1920 * H))


LANGST = 1.2



def stiltes(film: Path, ondertitel: slice) -> tuple[list[tuple[float, float]], np.ndarray]:
    """Periodes waarin minder dan anderhalf procent van het beeld duidelijk verandert. Geijkt op 2026-12-29-v2, die te stil was."""
    ruw = subprocess.run(["ffmpeg", "-v", "error", "-i", str(film), "-vf", f"fps={FPS},scale={B}:{H}:flags=area,format=gray", "-f", "rawvideo", "-"], capture_output=True, check=True).stdout
    f = np.frombuffer(ruw, np.uint8).reshape(-1, H, B).astype(np.int16)
    # Over een halve seconde vergelijken, zodat een rustige camerabeweging ook meetelt.
    stap = FPS // 2
    verschil = np.abs(f[stap:] - f[:-stap])
    verschil[:, ondertitel] = 0
    deel = (verschil > 8).mean(axis=(1, 2))
    uit, begin = [], None
    for i, stil in enumerate(np.append(deel < 0.015, False)):
        if stil and begin is None:
            begin = i
        elif not stil and begin is not None:
            uit.append((begin / FPS, (i - 1 + stap) / FPS))
            begin = None
    return [(a, b) for a, b in uit if b - a >= LANGST], deel


if __name__ == "__main__":
    args, thema, bestand = lees(sys.argv[1:])
    naam = args[0]
    uit = Path(args[1]) if len(args) > 1 else BASIS / "uitvoer" / bestand
    stil, deel = stiltes(uit / f"{bestand}.mp4", band(naam, thema))
    tijdlijn = json.loads((BASIS / "public" / "werk" / naam / "tijdlijn.json").read_text(encoding="utf-8"))
    for s in tijdlijn["scenes"]:
        d = deel[int(s["begin"] * FPS):int(s["eind"] * FPS)]
        print(f"{s['id']}: gemiddeld verandert {d.mean() * 100:.0f} procent van het beeld per halve seconde")
    for a, b in stil:
        print(f"LET OP van {a:.1f} tot {b:.1f} s beweegt alleen de ondertitel")
    print("Er is geen passage waarin alleen de ondertitel beweegt." if not stil else f"{len(stil)} passages om te verbeteren.")
