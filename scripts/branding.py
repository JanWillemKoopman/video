"""De audio-identiteit van de serie in Python: hoe lang de film moet zijn en of het merkgeluid er echt goed in zit.

    python scripts/branding.py <naam> [film.mp4]    (meet de mix, of de film als die erbij staat)

De instellingen staan in config/audio-branding.json, de uitleg in docs/audio-branding.md en het mengen in scripts/geluid.ts.
"""
import json
import re
import subprocess
import sys
from pathlib import Path

import numpy as np

from formaat import TABEL

BASIS = Path(__file__).resolve().parent.parent
CONFIG = json.loads((BASIS / "config" / "audio-branding.json").read_text(encoding="utf-8"))
FPS, HZ = 30, 48000
# Grenzen voor een film met merkgeluid. De stem ligt op -14 LUFS en tussen de zinnen is het stiller.
LUIDHEID = (-16.5, -13)
TRUE_PEAK = -1.0
# Zoveel decibel mag het merkgeluid verliezen als een telefoon links en rechts bij elkaar optelt.
MONO = 4.5
# Zoveel seconden mag het merkgeluid in de film naast het plan liggen.
NAAST = 0.03


def identiteit(aflevering: dict) -> dict | None:
    versie = aflevering.get("audiobranding")
    return None if versie is None else CONFIG["versies"][versie]


def einde(aflevering: dict, scenes: list[dict]) -> float:
    """Het eerste moment waarop de film mag stoppen zonder de outro af te kappen, in hele frames. Zelfde som als planBranding in src/branding.ts."""
    b = identiteit(aflevering)
    if not b:
        return 0
    kaal = lambda s: re.sub(r"^\W+|\W+$", "", s).lower()
    knop = aflevering["outro"]["knopBij"]
    follow = next((w["begin"] for z in scenes[-1]["zinnen"] for w in z["woorden"] if kaal(w["woord"]) == kaal(knop)), None)
    if follow is None:
        return 0
    druk = (int(follow * FPS + 0.5) + TABEL["volgknop"]["drukFrames"]) / FPS
    return float(np.ceil(round((druk - b["outro"]["ankerIn"] + b["outro"]["duur"]) * FPS, 3)) / FPS)


def lees(pad: Path) -> np.ndarray:
    """Elk geluid of elke film als twee kanalen op 48 kHz."""
    ruw = subprocess.run(["ffmpeg", "-v", "error", "-i", str(pad), "-ac", "2", "-ar", str(HZ), "-f", "f32le", "-"], capture_output=True, check=True).stdout
    return np.frombuffer(ruw, np.float32).reshape(-1, 2)


def niveau(x: np.ndarray) -> float:
    return float(10 * np.log10(np.mean(np.square(x, dtype=np.float64)) + 1e-12)) if len(x) else -120.0


def luidheid(pad: Path, mono: bool = False) -> dict:
    """Luidheid over de hele film, de hardste drie seconden en de echte piek, volgens EBU R128."""
    tekst = subprocess.run(["ffmpeg", "-hide_banner", "-nostats", "-i", str(pad), "-vn", "-af", f"{'pan=mono|c0=0.5*c0+0.5*c1,' if mono else ''}ebur128=peak=true", "-f", "null", "-"], capture_output=True, text=True).stderr
    slot = tekst[tekst.rindex("Summary:"):]
    pak = lambda patroon: float(re.search(patroon, slot).group(1))
    kort = [float(v) for v in re.findall(r" S:\s*(-?[\d.]+)", tekst[:tekst.rindex("Summary:")])]
    return {"lufs": pak(r"I:\s+(-?[\d.]+) LUFS"), "lra": pak(r"LRA:\s+(-?[\d.]+) LU"), "piek": pak(r"Peak:\s+(-?[\d.]+) dBFS"), "kort": max(kort)}


def controle(naam: str, film: Path) -> list[tuple[bool, str]]:
    """Zoekt intro en outro terug in het geluid van de film zelf. Zo valt ook een vergeten, verschoven of afgekapt stuk op."""
    werk = BASIS / "public" / "werk" / naam
    plan = json.loads((werk / "geluid.json").read_text(encoding="utf-8"))
    lijn = json.loads((werk / "tijdlijn.json").read_text(encoding="utf-8"))
    aflevering = json.loads((BASIS / "afleveringen" / f"{naam}.json").read_text(encoding="utf-8"))
    b, x, uit = identiteit(aflevering), lees(film), []
    stem = lees(BASIS / "public" / lijn["audio"])[:, 0]
    klanken = {k["deel"]: k for k in plan.get("branding", [])}
    for deel in ("intro", "outro"):
        if deel not in klanken:
            uit.append((False, f"{b['naam']} {deel} ontbreekt in de mix"))
            continue
        k = klanken[deel]
        bron = lees(BASIS / "public" / k["pad"]) * [1, -1 if k["rechtsOmkeren"] else 1]
        # Alleen het verschil tussen links en rechts is van het merkgeluid. Stem en clips staan in het midden en vallen daarin weg.
        zij, doel = bron[:, 0] - bron[:, 1], x[:, 0] - x[:, 1]
        van, rek = round(k["start"] * HZ), round(0.25 * HZ)
        vak = np.pad(doel, (rek, rek + len(zij)))[van:van + len(zij) + 2 * rek]
        n = len(vak) + len(zij)
        som = np.fft.irfft(np.fft.rfft(vak, n) * np.conj(np.fft.rfft(zij, n)), n)[:2 * rek]
        plek = int(np.argmax(som))
        raak = vak[plek:plek + len(zij)]
        gelijk = float(np.dot(raak, zij) / (np.linalg.norm(raak) * np.linalg.norm(zij) + 1e-12))
        naast = (plek - rek) / HZ
        uit.append((gelijk > 0.8 and abs(naast) <= NAAST, f"{b['naam']} {deel} klinkt van {k['start'] + naast:.2f} tot {k['eind'] + naast:.2f} s, {abs(naast) * 1000:.0f} ms naast het plan, gelijkenis {gelijk:.2f}"))
        verlies = niveau(bron) - niveau(bron.mean(axis=1))
        uit.append((verlies <= MONO, f"{deel} verliest {verlies:.1f} dB op één luidspreker, hooguit {MONO}"))
        if deel == "outro":
            uit.append((k["eind"] <= len(x) / HZ + 0.02, f"de outro klinkt helemaal uit, {len(x) / HZ - k['eind']:.2f} s voor het einde van de film"))
    # De laatste vijftig milliseconden zijn stil, dus er is geen tik of afgekapte klank.
    rand = float(np.abs(x[int((lijn["duur"] - 0.05) * HZ):]).max(initial=0))
    uit.append((rand < 0.01, f"de film eindigt in stilte, hoogste uitslag in de laatste 50 ms {rand:.4f}"))
    m = luidheid(film)
    uit.append((LUIDHEID[0] <= m["lufs"] <= LUIDHEID[1], f"luidheid {m['lufs']:.1f} LUFS, hardste drie seconden {m['kort']:.1f} LUFS, bereik {m['lra']:.1f} LU"))
    uit.append((m["piek"] <= TRUE_PEAK, f"true peak {m['piek']:.1f} dBTP, hooguit {TRUE_PEAK:.0f}"))
    eerste = lijn["scenes"][0]["zinnen"][0]["woorden"][:3]
    for groep, woorden in (("eerste woorden", eerste), ("slotzinnen", [w for z in lijn["scenes"][-1]["zinnen"][-2:] for w in z["woorden"]])):
        krap, laagst = [], 99.0
        for w in woorden:
            d = afstand(w, stem, x)
            laagst = min(laagst, d)
            krap += [w["woord"]] if d < 9 else []
        uit.append((not krap, f"{groep} blijven minstens {laagst:.0f} dB boven het merkgeluid" if not krap else f"{groep}: {', '.join(krap)} te dicht op het merkgeluid, {laagst:.0f} dB"))
    return uit


def afstand(woord: dict, stem: np.ndarray, x: np.ndarray) -> float:
    """Decibel tussen een woord en alles wat eronder ligt, alleen waar het woord hoorbaar is. De tijd van een woord loopt soms door in de stilte erna."""
    a, b, n = int(woord["begin"] * HZ), int(woord["eind"] * HZ), HZ // 50
    blokken = [(i, min(b, i + n)) for i in range(a, b, n)]
    luid = [(i, j) for i, j in blokken if niveau(stem[i:j]) > -35]
    if not luid:
        return 99.0
    spraak = np.concatenate([stem[i:j] for i, j in luid])
    onder = np.concatenate([x[i:j].mean(axis=1) - stem[i:j] for i, j in luid])
    return niveau(spraak) - niveau(onder)


if __name__ == "__main__":
    if len(sys.argv) < 2:
        raise SystemExit(__doc__)
    naam = sys.argv[1]
    plan = json.loads((BASIS / "public" / "werk" / naam / "geluid.json").read_text(encoding="utf-8"))
    uitslag = controle(naam, Path(sys.argv[2]) if len(sys.argv) > 2 else BASIS / "public" / plan["montage"])
    print(*(f"{'OK  ' if goed else 'FOUT'} {tekst}" for goed, tekst in uitslag), sep="\n")
    sys.exit(0 if all(goed for goed, _ in uitslag) else 1)
