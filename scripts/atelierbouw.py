"""Zet het geluid en de clipframes van een scène uit src/atelier klaar: python3 scripts/atelierbouw.py proef-b [--kaal]

Leest src/atelier/inhoud/<scène>.json. De clips staan in public/beeld/atelier/prive/bron en gaan nooit naar GitHub.
De stem komt uit de vaste opname in src/atelier/inhoud/, ORBIT uit de bestaande bestanden zonder bewerking. De effecten zijn hier zelf opgewekt
en illustratief: ze klinken alleen onder getekende beelden. Onder echt nieuwsbeeld klinkt alleen het geluid van die clip.
--kaal maakt dezelfde mix zonder die effecten, om te vergelijken.
"""
import json
import shutil
import subprocess
import sys
import wave
from pathlib import Path

import numpy as np
from scipy.signal import butter, sosfilt

BASIS = Path(__file__).resolve().parent.parent
HZ = 48000
PRIVE = BASIS / "public" / "beeld" / "atelier" / "prive"


def lees(pad, ss=None, duur=None):
    extra = (["-ss", str(ss)] if ss is not None else []) + (["-t", str(duur)] if duur else [])
    ruw = subprocess.run(["ffmpeg", "-v", "error", *extra, "-i", pad, "-f", "f32le", "-ac", "2", "-ar", str(HZ), "-"], check=True, capture_output=True).stdout
    return np.frombuffer(ruw, np.float32).reshape(-1, 2).copy()


def band(x, laag, hoog):
    return sosfilt(butter(2, [laag, hoog], "band", fs=HZ, output="sos"), x, axis=0)


def ruis(duur, zaad):
    return np.random.default_rng(zaad).standard_normal((int(duur * HZ), 2)) * 0.25


def rand(x, op=0.02, uit=0.05):
    n, m = min(len(x), max(1, int(op * HZ))), min(len(x), max(1, int(uit * HZ)))
    x[:n] *= np.linspace(0, 1, n)[:, None] ** 2; x[-m:] *= np.linspace(1, 0, m)[:, None] ** 2
    return x


def stereo(x):
    return np.stack([x, x], 1)


def effect(soort, duur, op=0.0, slag=1.9):
    """Elk geluid is zacht, laag en zonder scherpe aanslag."""
    t = np.arange(int(duur * HZ)) / HZ
    if soort == "veld":  # wind over een open veld, met een lage dreun van de installatie
        x = band(ruis(duur, 3), 90, 420) * (0.7 + 0.3 * np.sin(2 * np.pi * 0.17 * t))[:, None]
        return rand(x * 1.4 + stereo(0.06 * np.sin(2 * np.pi * 49 * t) + 0.03 * np.sin(2 * np.pi * 98.4 * t)), 0.6, 0.8)
    if soort in ("pomp", "pompstil"):  # één slag per omwenteling van de kruk, met staal dat meebuigt
        uit = np.zeros((len(t), 2)); hoek = 2.36 + slag * (t + op)  # gelijk aan `slag` en `fase` in het plan van de scène
        if soort == "pompstil":
            u = np.clip((t - 0.2) / 1.9, 0, 1); hoek = 2.36 + 1.9 * (op + np.minimum(t, 0.2) + 1.9 * (u - u * u / 2))
        snel = np.gradient(hoek, 1 / HZ) / 1.9
        motor = sum(a * np.sin(f * np.cumsum(2 * np.pi * snel / HZ)) for f, a in ((58, 0.10), (116, 0.05), (174, 0.025)))
        kraak = band(ruis(duur, 8), 260, 900) * (np.clip(np.sin(hoek * 1), 0, 1) ** 6 * snel)[:, None] * 0.55
        uit += stereo(motor * snel) + kraak
        for k in range(20):
            for fase, f, a in ((np.pi / 2, 74, 0.5), (1.5 * np.pi, 61, 0.36)):
                j = np.searchsorted(hoek, fase + 2 * np.pi * k)
                if 0 < j < len(t) - 100:
                    s = t[: len(t) - j]; uit[j:] += stereo(a * np.sin(2 * np.pi * f * s * (1 - 0.1 * np.exp(-s * 20))) * np.exp(-s * 13))
        return rand(uit * 0.8, 0.35, 0.5)
    if soort == "duik":  # de camera zakt: lucht wordt dof en laag
        u = t / duur; x = ruis(duur, 5); a = band(x, 180, 900) * (np.sin(np.pi * np.clip(u * 1.5, 0, 1)) ** 2)[:, None]; b = band(x, 45, 150) * (np.sin(np.pi * u) ** 2)[:, None]
        return rand(a * 0.5 + b * 2.1, 0.1, 0.3)
    if soort == "vaten":  # veel dof staal tegelijk, als één beweging
        rng = np.random.default_rng(4); uit = np.zeros((len(t), 2))
        for i in range(34):
            j = int((i / 34) ** 0.9 * (duur - 0.3) * HZ); s = t[: len(t) - j]; f = rng.uniform(150, 260); k = rng.uniform(0.25, 0.75)
            x = (np.sin(2 * np.pi * f * s) * np.exp(-s * 34) + 0.35 * np.sin(2 * np.pi * f * 2.76 * s) * np.exp(-s * 55)) * rng.uniform(0.05, 0.13); uit[j:] += np.stack([x * k, x * (1 - k)], 1)
        return rand(band(uit, 90, 2200), 0.005, 0.1)
    if soort == "cijfer":  # een lage, ronde toon onder een belangrijk getal
        x = sum(a * np.sin(2 * np.pi * f * t) * np.exp(-t * d) for f, a, d in ((82.4, 0.5, 3.4), (164.8, 0.22, 4.6), (247.2, 0.10, 6)))
        return rand(stereo(x), 0.012, 0.15)
    if soort == "vloei":  # dunne olie die door zand zakt
        x = band(ruis(duur, 12), 500, 2400); g = np.random.default_rng(2).random(int(duur * 26) + 2); m = np.interp(t * 26, np.arange(len(g)), g)
        return rand(x * (m ** 2)[:, None] * 0.5, 0.15, 0.5)
    if soort == "ruimte":  # de bol draait weg, heel zacht
        u = t / duur; return rand(band(ruis(duur, 9), 120, 600) * (np.sin(np.pi * u) ** 2)[:, None] * 0.9, 0.2, 0.3)
    raise SystemExit(f"Onbekend effect {soort}")


def main(naam, kaal):
    m = json.loads((BASIS / "src/atelier/inhoud" / f"{naam}.json").read_text(encoding="utf-8"))
    n = int(m["duur"] * HZ); mix = np.zeros((n, 2)); stemspoor = np.zeros((n, 2))
    db = lambda v: 10 ** (v / 20)

    def leg(doel, x, op):
        a = int(round(op * HZ)); b = min(n, a + len(x))
        if b > a:
            doel[a:b] += x[: b - a]
    opname = BASIS / "src/atelier/inhoud"; stemnaam = m["stem"]["bestand"]
    lijn = json.loads((opname / f"{stemnaam}-tijdlijn.json").read_text(encoding="utf-8")); stem = lees(opname / f"{stemnaam}.flac")
    for z in m["stem"]["zinnen"]:
        k = lijn["scenes"][0]["zinnen"][z["nr"]]; x = stem[int((k["begin"] - 0.01) * HZ): int((k["eind"] + 0.06) * HZ)].copy()
        leg(stemspoor, rand(x, 0.008, 0.05), z["op"] - 0.01)
    for c in m["beelden"]:
        bron = PRIVE / "bron" / c["bestand"]; doel = PRIVE / c["id"]; duur = c["tot"] - c["op"]
        if bron.suffix == ".jpg":  # een foto staat stil en wordt rechtstreeks getoond
            continue
        merk = doel / "bron.json"; nu = json.dumps([c["bestand"], c["van"], round(duur, 3)])
        if not merk.exists() or merk.read_text() != nu:
            if doel.exists(): shutil.rmtree(doel)
            doel.mkdir(parents=True)
            subprocess.run(["ffmpeg", "-v", "error", "-y", "-ss", str(c["van"]), "-t", str(duur + 0.3), "-i", bron, "-vf", "fps=30", "-q:v", "2", doel / "%04d.jpg"], check=True)
            merk.write_text(nu)
        if c.get("db") is not None:
            leg(mix, rand(lees(bron, c["van"], duur), 0.02, 0.12) * db(c["db"]), c["op"])
    if c := m.get("citaat"):
        if c.get("clip"):
            x = lees(PRIVE / "bron" / c["clip"], c["van"], c["duur"] + 0.15); x *= db(-15.5) / max(1e-6, np.sqrt((x ** 2).mean())); leg(stemspoor, rand(np.clip(x, -0.8, 0.8), 0.02, 0.1), c["op"])
    # De stem gaat voor: alles eronder zakt zacht weg zolang er gesproken wordt.
    hard = np.abs(stemspoor).max(1); venster = int(0.18 * HZ); praat = np.convolve(hard > db(-38), np.ones(venster) / venster, "same"); praat = np.convolve(np.clip(praat * 3, 0, 1), np.ones(venster) / venster, "same")[:n]
    if not kaal:
        sfx = np.zeros((n, 2))
        for e in m["effecten"]:
            duur = (e["tot"] - e["op"]) if "tot" in e else {"cijfer": 1.3}.get(e["soort"], 1.5); leg(sfx, effect(e["soort"], duur, e.get("kruk", e["op"]), e.get("slag", 1.9)) * db(e["db"]), e["op"])
        mix += sfx * (1 - 0.45 * praat)[:, None]
    merk = np.zeros((n, 2))
    if m.get("orbit") is not None:
        orbit = lees(BASIS / "public/audio/branding/orbit/orbit-intro.wav") * np.array([1, -1]); baan = np.zeros((n, 2)); leg(baan, orbit, m["orbit"]); merk = baan * (1 - (1 - db(-8)) * praat)[:, None]
    uit = mix * (1 - 0.35 * praat)[:, None] + merk + stemspoor
    map_ = BASIS / "public/atelier/geluid"; map_.mkdir(parents=True, exist_ok=True); naam_uit = map_ / f"{naam}{'-kaal' if kaal else ''}.wav"; ruw = map_ / f"{naam}.ruw.wav"
    top = np.abs(uit).max(); schaal = min(1, 0.98 / top)
    with wave.open(str(ruw), "wb") as f:
        f.setnchannels(2); f.setsampwidth(2); f.setframerate(HZ); f.writeframes((np.clip(uit * schaal, -1, 1) * 32767).astype("<i2").tobytes())
    meet = subprocess.run(["ffmpeg", "-i", ruw, "-af", "ebur128", "-f", "null", "-"], capture_output=True, text=True).stderr; lufs = float(meet.rsplit("I:", 1)[1].split()[0])
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", ruw, "-af", f"volume={-14 - lufs:.2f}dB,alimiter=limit=0.84:level=false", "-c:a", "pcm_s16le", naam_uit], check=True); ruw.unlink()
    meet = subprocess.run(["ffmpeg", "-i", naam_uit, "-af", "ebur128=peak=true", "-f", "null", "-"], capture_output=True, text=True).stderr.rsplit("Summary:", 1)[1].split()
    print(naam_uit.relative_to(BASIS), " ".join(meet[2:5]), "piek", meet[meet.index("Peak:") + 1], "dBFS")


if __name__ == "__main__":
    main(sys.argv[1], "--kaal" in sys.argv)
