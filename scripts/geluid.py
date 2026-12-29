"""Maakt korte montagegeluiden en mengt ze zacht onder de stem.

Alles is opgewekt uit tonen en ruis, dus zonder opnames of rechten. De klanken zijn bewust grafisch. Ze mogen
nooit klinken als een opname van de gebeurtenis zelf. Dezelfde aflevering geeft steeds hetzelfde geluid.
Los beluisteren kan met: python scripts/geluid.py <uitvoer.wav>
"""
import re
import sys
import wave
from pathlib import Path

import numpy as np

HZ = 48000
# Zoveel decibel blijft een effect onder de stem op hetzelfde moment.
AFSTAND = 14
# Hoogste piek van stem en effecten samen, zodat er niets vervormt.
PIEK = 0.87


def _tijd(duur):
    return np.arange(int(duur * HZ)) / HZ


def _ruis(n, laag, hoog):
    """Ruis tussen twee frequenties, met een vaste toevalsreeks."""
    f = np.fft.rfft(np.random.default_rng(60).standard_normal(n))
    hz = np.fft.rfftfreq(n, 1 / HZ)
    f *= np.exp(-((np.log(np.maximum(hz, 1)) - np.log(np.sqrt(laag * hoog))) ** 2) / (2 * (np.log(hoog / laag) / 2) ** 2))
    r = np.fft.irfft(f, n)
    return r / np.abs(r).max()


def _veeg(t, van, naar):
    f = van * (naar / van) ** (t / t[-1])
    return np.sin(2 * np.pi * np.cumsum(f) / HZ)


def klank(soort: str) -> np.ndarray:
    if soort == "overgang":
        t = _tijd(0.42)
        g = _ruis(len(t), 500, 2600) * np.sin(np.pi * t / t[-1]) ** 2
    elif soort == "detail":
        t = _tijd(0.22)
        g = np.sin(2 * np.pi * 1320 * t) * np.exp(-t * 26) + 0.4 * np.sin(2 * np.pi * 1980 * t) * np.exp(-t * 34)
    elif soort == "onthulling":
        t = _tijd(0.5)
        g = np.sin(2 * np.pi * 392 * t) * np.exp(-t * 9)
        na = t >= 0.09
        g[na] += 0.8 * np.sin(2 * np.pi * 587 * (t[na] - 0.09)) * np.exp(-(t[na] - 0.09) * 9)
    elif soort == "stilval":
        t = _tijd(0.6)
        g = _veeg(t, 520, 90) * np.exp(-t * 3.2) + 0.25 * _veeg(t, 1040, 180) * np.exp(-t * 5)
    elif soort == "herstart":
        t = _tijd(0.5)
        g = _veeg(t, 180, 560) * np.sin(np.pi * np.minimum(1, t / t[-1])) ** 0.7
    else:
        raise ValueError(soort)
    rand = int(0.006 * HZ)
    g[:rand] *= np.linspace(0, 1, rand)
    g[-4 * rand:] *= np.linspace(1, 0, 4 * rand)
    return g / np.abs(g).max()


def moment(scene: dict, tekst: str) -> float:
    """Zelfde regels als zoekMoment in src/aflevering.ts."""
    if tekst == "begin":
        return scene["begin"]
    if tekst == "eind":
        return scene["eind"]
    kaal = lambda s: re.sub(r"^\W+|\W+$", "", s).lower()
    woorden = [w for z in scene["zinnen"] for w in z["woorden"]]
    doel = [kaal(d) for d in tekst.split()]
    for i in range(len(woorden) - len(doel) + 1):
        if all(kaal(woorden[i + k]["woord"]) == d for k, d in enumerate(doel)):
            return woorden[i]["begin"]
    raise SystemExit(f"Het woord \"{tekst}\" voor een geluid komt niet voor in scène {scene['id']}.")


def niveau(x: np.ndarray) -> float:
    return 20 * np.log10(np.sqrt(np.mean(x**2)) + 1e-9) if len(x) else -180


def lees(pad: Path) -> np.ndarray:
    with wave.open(str(pad), "rb") as f:
        return np.frombuffer(f.readframes(f.getnframes()), np.int16).astype(np.float32) / 32768


def schrijf(pad: Path, x: np.ndarray):
    with wave.open(str(pad), "wb") as f:
        f.setnchannels(1)
        f.setsampwidth(2)
        f.setframerate(HZ)
        f.writeframes((np.clip(x, -0.98, 0.98) * 32767).astype(np.int16).tobytes())


def meng(aflevering: dict, scenes: list[dict], stem: Path, doel: Path) -> int:
    """Schrijft stem met effecten. Elk effect blijft onder de stem en overstemt dus geen woord."""
    x = lees(stem)
    spraak = np.concatenate([x[int(z["begin"] * HZ):int(z["eind"] * HZ)] for s in scenes for z in s["zinnen"]])
    norm = niveau(spraak)
    laag = np.zeros_like(x)
    aantal = 0
    for s, t in zip(aflevering["scenes"], scenes):
        for g in s.get("geluiden", []):
            k = klank(g["soort"])
            a = max(0, int((moment(t, g["bij"]) - g.get("eerder", 0)) * HZ))
            k = k[:max(0, len(x) - a)]
            k = k * 10 ** ((norm - AFSTAND - niveau(k)) / 20) * min(1.5, g.get("sterkte", 1))
            laag[a:a + len(k)] += k
            aantal += 1
    # Alleen waar de stem zelf al hard is, zakt het effect even mee. Per stukje van 10 milliseconden.
    stuk = HZ // 100
    n = -(-len(x) // stuk)
    vul = lambda a: np.pad(np.abs(a), (0, n * stuk - len(a))).reshape(n, stuk).max(axis=1)
    ruimte = np.clip((PIEK - vul(x)) / np.maximum(vul(laag), 1e-6), 0, 1)
    ruimte = np.minimum(ruimte, np.minimum(np.roll(ruimte, 1), np.roll(ruimte, -1)))
    schrijf(doel, x + laag * np.interp(np.arange(len(x)), (np.arange(n) + 0.5) * stuk, ruimte))
    return aantal


if __name__ == "__main__":
    stukken = []
    for naam in ("overgang", "detail", "onthulling", "stilval", "herstart"):
        stukken += [klank(naam) * 0.25, np.zeros(HZ // 2)]
    schrijf(Path(sys.argv[1]), np.concatenate(stukken))
