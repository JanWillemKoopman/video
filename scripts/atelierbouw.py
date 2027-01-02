"""Zet het geluid en de clipframes van een scène of film uit src/atelier klaar: python3 scripts/atelierbouw.py venezuela [--kaal]

Leest src/atelier/inhoud/<film>-tijden.json, gemaakt met scripts/ateliertijden.ts, of <scène>.json bij de losse proefscènes. De clips staan in public/beeld/atelier/prive/bron en gaan nooit naar GitHub.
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
    u = t / duur
    def baan(x, f0, f1):  # ruis door een band die meeschuift, in stukjes met overlap
        uit = np.zeros_like(x); n = 2048; w = np.hanning(n)[:, None]
        for a in range(0, len(x) - n, n // 2):
            f = f0 * (f1 / f0) ** (a / len(x)); uit[a : a + n] += w * band(x[a : a + n], f * 0.7, min(f * 1.5, 20000))
        return uit
    if soort == "veeg":  # een camera die snel verplaatst: lucht, met de piek net voor de aankomst
        return rand(baan(ruis(duur, 21), 260, 1500) * (np.clip(u / 0.62, 0, 1) ** 2 * np.clip((1 - u) / 0.38, 0, 1) ** 1.5)[:, None] * 2.2, 0.01, 0.05)
    if soort == "val":  # van de bol naar de stad: lucht die steeds lager wordt
        return rand(baan(ruis(duur, 22), 1400, 150) * (np.sin(np.pi * u ** 1.5) ** 1.5)[:, None] * 2.6, 0.02, 0.08)
    if soort == "stoot":  # iets zwaars landt zacht. Geen knal, want dat lijkt op een explosie
        x = 0.5 * np.sin(2 * np.pi * (52 * t + 26 * (1 - np.exp(-t * 26)) / 26)) * np.exp(-t * 11); return rand(stereo(x) + band(ruis(duur, 23), 120, 500) * np.exp(-t * 46)[:, None] * 0.5, 0.004, 0.1)
    if soort == "tik":  # een naam of cijfer komt op zijn plek
        x = (np.sin(2 * np.pi * 620 * t) * 0.3 + np.sin(2 * np.pi * 930 * t) * 0.14) * np.exp(-t * 62); return rand(stereo(x) + band(ruis(duur, 24), 900, 3200) * np.exp(-t * 150)[:, None] * 0.3, 0.002, 0.05)
    if soort == "stijg":  # er wordt iets opgebouwd
        f = 110 * 2 ** (u * 1.0); x = (np.sin(2 * np.pi * np.cumsum(f) / HZ) + 0.4 * np.sin(4 * np.pi * np.cumsum(f) / HZ)) * 0.16 * u ** 1.4; return rand(stereo(x) + baan(ruis(duur, 25), 300, 1400) * (u ** 2)[:, None] * 0.5, 0.05, 0.08)
    if soort == "daal":  # iets verdwijnt of zakt in
        f = 196 * 2 ** (-u * 1.2); x = np.sin(2 * np.pi * np.cumsum(f) / HZ) * 0.22 * (1 - u) ** 1.2; return rand(stereo(x) + baan(ruis(duur, 26), 900, 200) * ((1 - u) ** 2)[:, None] * 0.35, 0.02, 0.1)
    if soort == "papier":  # een vel schuift over tafel
        x = band(ruis(duur, 27), 1200, 7000); g = np.random.default_rng(6).random(int(duur * 60) + 2); return rand(x * (np.interp(t * 60, np.arange(len(g)), g) ** 2 * np.sin(np.pi * u) ** 1.2)[:, None] * 0.9, 0.01, 0.06)
    if soort == "stift":  # een markeerstift over papier
        return rand(band(ruis(duur, 28), 1800, 5200) * (0.6 + 0.4 * np.sin(2 * np.pi * 9 * t))[:, None] * 0.28, 0.03, 0.05)
    if soort == "water":  # schepen op zee, heel zacht
        return rand(band(ruis(duur, 29), 160, 900) * (0.55 + 0.45 * np.sin(2 * np.pi * 0.42 * t + 1))[:, None] * 0.8 + stereo(0.05 * np.sin(2 * np.pi * 41 * t)), 0.4, 0.5)
    if soort == "reeks":  # een rij tikjes die versnelt, voor iets dat geteld wordt
        uit = np.zeros((len(t), 2)); rng = np.random.default_rng(8)
        for i in range(int(duur * 26)):
            j = int((i / (duur * 26)) * (duur - 0.08) * HZ); s = t[: min(len(t) - j, int(0.09 * HZ))]; f = 420 + 260 * i / (duur * 26); k = rng.uniform(0.35, 0.65); x = np.sin(2 * np.pi * f * s) * np.exp(-s * 75) * 0.16; uit[j : j + len(s)] += np.stack([x * k, x * (1 - k)], 1)
        return rand(uit * 2, 0.003, 0.05)
    raise SystemExit(f"Onbekend effect {soort}")


def main(naam, kaal):
    film = BASIS / "src/atelier/inhoud" / f"{naam}-tijden.json"
    m = json.loads((film if film.exists() else BASIS / "src/atelier/inhoud" / f"{naam}.json").read_text(encoding="utf-8"))
    if film.exists():
        naam = f"explainer-{naam}"  # zo heet de compositie, en daar zoekt scripts/atelier.ts het geluid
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
    kort = []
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
        nodig = int(np.ceil(duur * 30 - 1e-6)); er = len(list(doel.glob("*.jpg")))
        if er < nodig:
            kort.append(f"{c['id']}: {c['bestand']} heeft vanaf {c['van']} s nog {er / 30:.2f} s, nodig is {duur:.2f} s")
        if c.get("db") is not None:
            leg(mix, rand(lees(bron, c["van"], duur), 0.02, 0.12) * db(c["db"]), c["op"])
    if kort:
        raise SystemExit("Deze clips zijn te kort:\n  " + "\n  ".join(kort))
    for c in filter(None, [m.get("citaat"), *(m.get("citaten") or [])]):
        if c.get("clip"):
            x = lees(PRIVE / "bron" / c["clip"], c["van"], c["duur"] + 0.15); x *= db(-15.5) / max(1e-6, np.sqrt((x ** 2).mean())); leg(stemspoor, rand(np.clip(x, -0.8, 0.8), 0.02, 0.1), c["op"])
    # De stem gaat voor: alles eronder zakt zacht weg zolang er gesproken wordt.
    hard = np.abs(stemspoor).max(1); venster = int(0.18 * HZ); praat = np.convolve(hard > db(-38), np.ones(venster) / venster, "same"); praat = np.convolve(np.clip(praat * 3, 0, 1), np.ones(venster) / venster, "same")[:n]
    if not kaal:
        sfx = np.zeros((n, 2))
        for e in m["effecten"]:
            duur = (e["tot"] - e["op"]) if "tot" in e else {"cijfer": 1.3, "tik": 0.18, "stoot": 0.5, "veeg": 0.7, "val": 1.1, "papier": 0.5}.get(e["soort"], 1.5); leg(sfx, effect(e["soort"], duur, e.get("kruk", e["op"]), e.get("slag", 1.9)) * db(e["db"]), e["op"])
        mix += sfx * (1 - 0.45 * praat)[:, None]
    merk = np.zeros((n, 2))
    for plek, deel in (("orbit", "intro"), ("orbitUit", "outro")):
        if m.get(plek) is not None:
            baan = np.zeros((n, 2)); leg(baan, lees(BASIS / f"public/audio/branding/orbit/orbit-{deel}.wav") * np.array([1, -1]), m[plek]); merk = merk + baan * (1 - (1 - db(-8)) * praat)[:, None]
    uit = mix * (1 - 0.35 * praat)[:, None] + merk + stemspoor
    map_ = BASIS / "public/atelier/geluid"; map_.mkdir(parents=True, exist_ok=True); naam_uit = map_ / f"{naam}{'-kaal' if kaal else ''}.wav"; ruw = map_ / f"{naam}.ruw.wav"
    top = np.abs(uit).max(); schaal = min(1, 0.98 / top)
    with wave.open(str(ruw), "wb") as f:
        f.setnchannels(2); f.setsampwidth(2); f.setframerate(HZ); f.writeframes((np.clip(uit * schaal, -1, 1) * 32767).astype("<i2").tobytes())
    meet = subprocess.run(["ffmpeg", "-i", ruw, "-af", "ebur128", "-f", "null", "-"], capture_output=True, text=True).stderr; lufs = float(meet.rsplit("I:", 1)[1].split()[0])
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", ruw, "-af", f"volume={-14 - lufs:.2f}dB,aresample=192000,alimiter=limit=0.82:level=false,aresample=48000", "-c:a", "pcm_s16le", naam_uit], check=True); ruw.unlink()
    meet = subprocess.run(["ffmpeg", "-i", naam_uit, "-af", "ebur128=peak=true", "-f", "null", "-"], capture_output=True, text=True).stderr.rsplit("Summary:", 1)[1].split()
    print(naam_uit.relative_to(BASIS), " ".join(meet[2:5]), "piek", meet[meet.index("Peak:") + 1], "dBFS")


if __name__ == "__main__":
    main(sys.argv[1], "--kaal" in sys.argv)
