"""De geluiden van het template. Alles is opgewekt uit tonen en ruis, dus zonder opnames of rechten.

    python scripts/geluid.py --maak               (schrijft de vaste geluiden opnieuw naar public/geluid/)
    python scripts/geluid.py --controle <naam>    (meet per accent hoe ver de stem erboven blijft)

De klanken zijn bewust grafisch en mogen nooit klinken als een opname van de gebeurtenis zelf. Nieuwe afleveringen gebruiken
de drie bestanden in public/geluid/. Waar en hoe hard die klinken staat in src/geluid.ts, het mengen gebeurt in scripts/geluid.ts.
De functies klank en meng horen bij de vijf eerste klanken en blijven staan voor afleveringen die ze al gebruiken.
"""
import json
import re
import sys
import wave
from pathlib import Path

import numpy as np

HZ = 48000
BASIS = Path(__file__).resolve().parent.parent
OUD = ("overgang", "detail", "onthulling", "stilval", "herstart")
# Zoveel decibel blijft elk woord boven een accent, over het hele geluid en in het gebied waar medeklinkers zitten.
MARGE = 9
# Zoveel decibel mag een uitspraak van een betrokkene zachter of harder zijn dan de stem.
ZACHTER, HARDER = 8, 5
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
        x = np.frombuffer(f.readframes(f.getnframes()), np.int16).astype(np.float32) / 32768
        # Een mix met merkgeluid heeft twee kanalen, met de stem per kanaal 3 dB zachter. Zo staat hij weer naast de losse stem.
        return x.reshape(-1, 2).mean(axis=1) * np.float32(2 ** 0.5) if f.getnchannels() == 2 else x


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
            if g["soort"] not in OUD:
                continue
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


def effect(naam: str) -> np.ndarray:
    """De vaste effecten. Piek op 0.7, zodat het volume in src/geluid.ts voor elk effect hetzelfde betekent."""
    if naam == "woosh":
        # Ruis die langzaam aanzwelt, langs het oor gaat en weer wegzakt. De toonhoogte loopt mee en blijft laag en zacht.
        t = _tijd(0.75)
        p = t / t[-1]
        g = np.zeros_like(t)
        midden = 230 + 330 * np.sin(np.pi * p ** 0.85) ** 1.5
        banden = np.geomspace(160, 900, 14)
        for nr, hz in enumerate(banden):
            band = np.random.default_rng(100 + nr).standard_normal(len(t))
            f = np.fft.rfft(band)
            f *= np.exp(-((np.log(np.maximum(np.fft.rfftfreq(len(t), 1 / HZ), 1) / hz)) ** 2) / (2 * 0.13 ** 2))
            band = np.fft.irfft(f, len(t))
            g += band / band.std() * np.exp(-(np.log(midden / hz) ** 2) / (2 * 0.34 ** 2))
        g *= np.where(p < 0.42, np.sin(np.pi / 2 * np.minimum(1, p / 0.42)) ** 2, np.cos(np.pi / 2 * np.clip((p - 0.42) / 0.58, 0, 1)) ** 2)
    elif naam in ("veeg", "diep"):
        # Twee zussen van de woosh. Een korte lichte voor een lage vlucht dichtbij en een trage donkere voor uitzoomen en weer in.
        t = _tijd(0.42 if naam == "veeg" else 1.05)
        p = t / t[-1]
        laag, hoog, piek = (420, 1500, 0.35) if naam == "veeg" else (110, 420, 0.5)
        g = np.zeros_like(t)
        midden = laag * (hoog / laag) ** (np.sin(np.pi * p) if naam == "diep" else p)
        for nr, hz in enumerate(np.geomspace(laag * 0.8, hoog * 1.2, 12)):
            band = _ruis(len(t), hz * 0.85, hz * 1.15) if nr % 2 else _ruis(len(t), hz * 0.8, hz * 1.2)[::-1]
            g += band / band.std() * np.exp(-(np.log(midden / hz) ** 2) / (2 * 0.36 ** 2))
        g *= np.where(p < piek, np.sin(np.pi / 2 * np.minimum(1, p / piek)) ** 2, np.cos(np.pi / 2 * np.clip((p - piek) / (1 - piek), 0, 1)) ** 2)
    elif naam == "tik":
        # Droog hout. Een heel korte aanslag en daarna meteen stil, zonder nagalm.
        t = _tijd(0.09)
        g = np.sin(2 * np.pi * 880 * t) * np.exp(-t * 95) + 0.5 * np.sin(2 * np.pi * 2090 * t) * np.exp(-t * 170)
        g += 0.35 * _ruis(len(t), 1200, 4200) * np.exp(-t * 700)
    elif naam == "puls":
        # Warme lage toon met een kwint erboven. De hogere tonen zorgen dat hij ook uit een telefoonluidspreker komt.
        t = _tijd(0.7)
        g = sum(sterk * np.sin(2 * np.pi * hz * t) * np.exp(-t * af) for hz, sterk, af in ((220, 1, 5.5), (330, 0.75, 6.5), (440, 0.5, 8), (660, 0.25, 11), (880, 0.1, 15)))
        g = np.tanh(1.3 * g * np.minimum(1, t / 0.028) ** 1.5)
    else:
        raise ValueError(naam)
    begin, eind = int(0.0008 * HZ), int(0.02 * HZ)
    g[:begin] *= np.linspace(0, 1, begin)
    g[-eind:] *= np.linspace(1, 0, eind)
    return 0.7 * g / np.abs(g).max()


def _helder(x: np.ndarray) -> np.ndarray:
    """Alleen het gebied van 1 tot 4 kilohertz, waar je medeklinkers aan herkent."""
    f = np.fft.rfft(x)
    hz = np.fft.rfftfreq(len(x), 1 / HZ)
    f[(hz < 1000) | (hz > 4000)] = 0
    return np.fft.irfft(f, len(x))


def controle(naam: str) -> tuple[bool, list[str]]:
    """Vergelijkt per accent de stem met alles wat eronder ligt, ook bij het woord ervoor en erna."""
    werk = BASIS / "public" / "werk" / naam
    plan = json.loads((werk / "geluid.json").read_text(encoding="utf-8"))
    lijn = json.loads((werk / "tijdlijn.json").read_text(encoding="utf-8"))
    stem, spoor = lees(BASIS / "public" / lijn["audio"]), lees(BASIS / "public" / plan["montage"])
    laag = spoor - stem
    helder = _helder(stem), _helder(laag)
    # De gesproken serienaam in de intro hoort er ook bij.
    woorden = [w for s in [lijn.get("intro", {"zinnen": []}), *lijn["scenes"]] for z in s["zinnen"] if "origineel" not in z for w in z["woorden"]]
    norm = np.median([niveau(stem[int(w["begin"] * HZ):int(w["eind"] * HZ)]) for w in woorden])
    goed, regels = True, []

    def afstand(w):
        a, b = int(w["begin"] * HZ), int(w["eind"] * HZ)
        return min(niveau(stem[a:b]) - niveau(laag[a:b]), niveau(helder[0][a:b]) - niveau(helder[1][a:b]))

    for g in plan["accenten"]:
        van = g["frame"] / 30
        duur = len(lees(BASIS / "public" / g["pad"])) / HZ
        onder = [i for i, w in enumerate(woorden) if w["eind"] > van and w["begin"] < van + duur]
        voor = [i for i, w in enumerate(woorden) if w["eind"] <= van][-1:]
        na = [i for i, w in enumerate(woorden) if w["begin"] >= van + duur][:1]
        delen = []
        for i in voor + onder + na:
            w = woorden[i]
            d, zacht = afstand(w), niveau(stem[int(w["begin"] * HZ):int(w["eind"] * HZ)]) - norm
            fout = i in onder and d < MARGE
            goed &= not fout
            delen.append(f"{w['woord']} {'vrij' if d > 40 else f'{d:.0f} dB'}{f', zacht woord {zacht:.0f} dB' if zacht < -5 else ''}{', TE DICHTBIJ' if fout else ''}")
        regels.append(f"{van:6.2f} s {g['soort']:5} volume {g['volume']:.2f}: " + " | ".join(delen))
    for b in plan["bronnen"]:
        over = [w for w in woorden if w["eind"] * 30 > b["frame"] and w["begin"] * 30 < b["tot"]]
        krap = [w["woord"] for w in over if afstand(w) < MARGE]
        goed &= not krap
        vrij = (b["tot"] - b["frame"]) / 30 - sum(e - s for s, e in ((max(s, b["frame"]) / 30, min(e, b["tot"]) / 30) for s, e in b["stem"]))
        regels.append(f"{b['frame'] / 30:6.2f} s origineel geluid van {b['beeld']}, {vrij:.1f} s vrij van de stem{f', te hard onder {chr(44).join(krap)}' if krap else ''}")
    # Een uitspraak van een betrokkene hoort ongeveer even hard te klinken als de nieuwslezer.
    for z in (z for s in lijn["scenes"] for z in s["zinnen"] if "origineel" in z):
        d = niveau(spoor[int(z["begin"] * HZ):int(z["eind"] * HZ)]) - norm
        mis = not -ZACHTER < d < HARDER
        goed &= not mis
        regels.append(f"{z['begin']:6.2f} s uitspraak \"{z['tekst']}\", {d:+.0f} dB ten opzichte van de stem{', TE VER VAN DE STEM' if mis else ''}")
    return goed, regels


if __name__ == "__main__":
    if sys.argv[1:] == ["--maak"]:
        (BASIS / "public" / "geluid").mkdir(exist_ok=True)
        for naam in ("woosh", "veeg", "diep", "tik", "puls"):
            schrijf(BASIS / "public" / "geluid" / f"{naam}.wav", effect(naam))
            print(f"public/geluid/{naam}.wav, {len(effect(naam)) / HZ:.2f} s")
    elif len(sys.argv) == 3 and sys.argv[1] == "--controle":
        goed, regels = controle(sys.argv[2])
        print("Afstand tussen de stem en het geluid eronder, per woord", *regels, sep="\n")
        print(f"Elk woord blijft minstens {MARGE} dB boven de geluiden." if goed else f"Niet elk woord blijft {MARGE} dB boven de geluiden. Zet het volume lager of kies een ander moment.")
        sys.exit(0 if goed else 1)
    else:
        raise SystemExit(__doc__)
