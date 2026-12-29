"""Controleert het renderresultaat. Stopt met een foutcode als iets niet klopt.

    python scripts/controle.py <naam> [map]
"""
import json
import re
import subprocess
import sys
from pathlib import Path

import numpy as np

from beweging import stiltes

BASIS = Path(__file__).resolve().parent.parent
naam = sys.argv[1]
uit = Path(sys.argv[2]) if len(sys.argv) > 2 else BASIS / "uitvoer" / naam
tijdlijn = json.loads((BASIS / "public" / "werk" / naam / "tijdlijn.json").read_text(encoding="utf-8"))
proef = json.loads((BASIS / "afleveringen" / f"{naam}.json").read_text(encoding="utf-8"))["soort"] == "proefshot"
film = uit / f"{naam}.mp4"
regels, goed = [], True


def toets(klopt, tekst):
    global goed
    goed &= bool(klopt)
    regels.append(f"{'OK  ' if klopt else 'FOUT'} {tekst}")


info = json.loads(subprocess.run(
    ["ffprobe", "-v", "error", "-show_streams", "-show_format", "-of", "json", film], capture_output=True, text=True, check=True).stdout)
beeld = next(s for s in info["streams"] if s["codec_type"] == "video")
geluid = next((s for s in info["streams"] if s["codec_type"] == "audio"), None)
duur = float(info["format"]["duration"])
toets(beeld["codec_name"] == "h264", f"videocodec {beeld['codec_name']}")
toets((beeld["width"], beeld["height"]) == (1080, 1920), f"beeld {beeld['width']} x {beeld['height']}")
toets(beeld["avg_frame_rate"] == "30/1", f"framerate {beeld['avg_frame_rate']}")
toets(abs(duur - tijdlijn["duur"]) < 0.1, f"duur {duur:.2f} s, voice-over {tijdlijn['duur']:.2f} s")
if not proef:
    toets(50 <= duur <= 75, "duur ligt rond een minuut (50 tot 75 s)")
toets(geluid and geluid["codec_name"] == "aac", f"audiostream {geluid['codec_name'] if geluid else 'ontbreekt'}")

if geluid:
    hz = 16000
    ruw = subprocess.run(["ffmpeg", "-v", "error", "-i", film, "-ac", "1", "-ar", str(hz), "-f", "f32le", "-"], capture_output=True, check=True).stdout
    golf = np.frombuffer(ruw, np.float32)
    zinnen = [z for s in tijdlijn["scenes"] for z in s["zinnen"]]
    niveaus = [20 * np.log10(np.sqrt(np.mean(golf[int(z["begin"] * hz):int(z["eind"] * hz)] ** 2)) + 1e-9) for z in zinnen]
    toets(min(niveaus) > -32, f"alle {len(zinnen)} zinnen hoorbaar, zachtste {min(niveaus):.1f} dBFS")
    toets(np.abs(golf).max() < 0.999, f"geen oversturing, piek {20 * np.log10(np.abs(golf).max()):.1f} dBFS")
    slot = zinnen[-1]
    toets(slot["eind"] + 0.25 <= duur, f"laatste zin eindigt op {slot['eind']:.2f} s, binnen de video")
    staart = golf[int((slot["eind"] + 0.2) * hz):]
    toets(np.abs(staart).max(initial=0) < 0.02, "na de laatste zin volgt stilte, er is niets afgekapt")

if proef:
    toets(len(list(uit.glob("controle-*.png"))) == 3, "drie controlebeelden aanwezig")
else:
    blokken = (uit / f"{naam}.srt").read_text(encoding="utf-8").strip().split("\n\n")
    sec = lambda t: sum(float(x) * f for x, f in zip(t.replace(",", ".").split(":"), (3600, 60, 1)))
    tijden = [tuple(sec(t) for t in b.split("\n")[1].split(" --> ")) for b in blokken]
    toets(tijden[-1][1] <= duur, f"laatste ondertitel eindigt op {tijden[-1][1]:.2f} s, binnen de video")
    toets(all(len(b.split("\n")) <= 4 for b in blokken), f"{len(blokken)} ondertitels, nooit meer dan twee regels")
    toets(all(a[1] <= b[0] + 0.001 for a, b in zip(tijden, tijden[1:])), "ondertitels overlappen niet")
    tekst = " ".join(" ".join(b.split("\n")[2:]) for b in blokken)
    toets(tekst == " ".join(z["tekst"] for z in zinnen), "ondertitels bevatten exact de uitgesproken tekst")
    bronnen = (uit / f"{naam}-bronnen.md").read_text(encoding="utf-8")
    toets(len(re.findall(r"\]\(https://", bronnen)) >= 3, "bronnenlijst met directe links aanwezig")
    aflevering = json.loads((BASIS / "afleveringen" / f"{naam}.json").read_text(encoding="utf-8"))
    if "afsluiting" in aflevering:
        toets(duur <= 60, f"hooguit 60 seconden, namelijk {duur:.2f} s")
    gekozen = {v["beeld"] for s in aflevering["scenes"] for v in s.get("vensters", [])}
    if gekozen:
        klaar = json.loads((BASIS / "public" / "werk" / naam / "beeld.json").read_text(encoding="utf-8"))
        lijst = json.loads((BASIS / "public" / "beeld" / naam / "beeld.json").read_text(encoding="utf-8")) if klaar else {}
        toets(all(lijst[b]["bronpagina"] in bronnen and lijst[b]["maker"] in bronnen for b in klaar), f"{len(klaar)} van {len(gekozen)} gekozen beelden gebruikt, elk met maker en herkomst in de bronnenlijst")
        for b in sorted(gekozen - set(klaar)):
            regels.append(f"LET OP beeld {b} was niet bruikbaar, de video toont het alternatief")
    if aflevering.get("regie"):
        nieuws = [s for s in aflevering["scenes"] if s.get("kop")]
        toets(4 <= len(nieuws) <= 5, f"{len(nieuws)} berichten")
        zonder = [s["id"] for s in nieuws if not any(v["beeld"] in klaar for v in s["vensters"])]
        toets(not zonder, "elk bericht heeft een echte foto of clip" if not zonder else f"geen echte foto of clip bij {', '.join(zonder)}")
        stil, _ = stiltes(film)
        toets(not stil, "er beweegt steeds iets buiten de ondertitels" if not stil else "alleen de ondertitel beweegt van " + ", ".join(f"{a:.1f} tot {b:.1f} s" for a, b in stil))
toets((uit / f"{naam}-voice-over.wav").exists(), "losse voice-over aanwezig")

verslag = "\n".join([f"Controle van {film.name}", *regels, "", "Alles klopt." if goed else "Er zijn fouten gevonden."])
(uit / "controle.txt").write_text(verslag + "\n", encoding="utf-8")
print(verslag)
sys.exit(0 if goed else 1)
