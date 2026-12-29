"""Meet aan de gemaakte stem of de speelrichting terug te horen is. Handig als je zelf niet kunt luisteren.

    python scripts/voordracht.py <naam>

Per zin: tempo, pauze ervoor, volume, hoeveel de toon beweegt en of de zin omhoog of omlaag eindigt. Dit zijn metingen
aan het geluid en geen oordeel. Of het prettig en geloofwaardig klinkt, blijft aan iemand die luistert.
"""
import json
import sys
from pathlib import Path

import numpy as np

from geluid import HZ, lees, niveau

BASIS = Path(__file__).resolve().parent.parent


def toonhoogte(x: np.ndarray) -> np.ndarray:
    """Grondtoon per 10 ms in halve tonen, alleen waar de stem echt klinkt."""
    x = x[::3]
    hz, breed = HZ // 3, 640
    uit = []
    drempel = 0.15 * np.sqrt(np.mean(x**2))
    for i in range(0, len(x) - 2 * breed, hz // 100):
        k = x[i:i + 2 * breed] - x[i:i + 2 * breed].mean()
        if np.sqrt(np.mean(k**2)) < drempel:
            continue
        f = np.fft.rfft(k * np.hanning(len(k)), 4 * breed)
        r = np.fft.irfft(np.abs(f) ** 2)
        laag, hoog = hz // 280, hz // 65
        p = laag + int(np.argmax(r[laag:hoog]))
        if r[p] > 0.45 * r[0]:
            uit.append(12 * np.log2(hz / p / 100))
    h = np.array(uit)
    # Een sprong van een octaaf is een meetfout en geen intonatie.
    return h[np.abs(h - np.median(h)) < 9] if len(h) else h


def lengte(tekst: str) -> int:
    """Letters zoals ze klinken. Een cijfer is uitgesproken ongeveer zes letters lang."""
    return len(tekst) + 5 * sum(t.isdigit() for t in tekst)


def meet(naam: str) -> list[dict]:
    tijdlijn = json.loads((BASIS / "public" / "werk" / naam / "tijdlijn.json").read_text(encoding="utf-8"))
    golf = lees(BASIS / "public" / tijdlijn["audio"])
    vorig, uit = 0.0, []
    for s in tijdlijn["scenes"]:
        for z in s["zinnen"]:
            x = golf[int(z["begin"] * HZ):int(z["eind"] * HZ)]
            h = toonhoogte(x)
            n = max(3, len(h) // 6)
            uit.append({"scene": s["id"], "tekst": z["tekst"], "tempo": lengte(z["tekst"]) / (z["eind"] - z["begin"]), "pauze": z["begin"] - vorig, "volume": niveau(x),
                        "spreiding": float(np.percentile(h, 95) - np.percentile(h, 5)) if len(h) > 9 else 0.0, "slot": float(np.median(h[-n // 2:]) - np.median(h[:-n])) if len(h) > 9 else 0.0})
            vorig = z["eind"]
    return uit


if __name__ == "__main__":
    naam = sys.argv[1]
    regie = {s["id"]: s.get("verhaal", {}) for s in json.loads((BASIS / "afleveringen" / f"{naam}.json").read_text(encoding="utf-8"))["scenes"]}
    rijen = meet(naam)
    midden = {k: float(np.median([r[k] for r in rijen])) for k in ("tempo", "volume", "spreiding")}
    vorige = None
    for r in rijen:
        if r["scene"] != vorige:
            v = regie[r["scene"]]
            print(f"\n{r['scene']}: {v.get('speelrichting', 'geen speelrichting')}" + (f" ({v['gevoel']})" if v.get("gevoel") else ""))
            vorige = r["scene"]
        eind = "omhoog" if r["slot"] > 1.5 else "omlaag" if r["slot"] < -1.5 else "vlak"
        print(f"  tempo {(r['tempo'] / midden['tempo'] - 1) * 100:+4.0f}%  pauze ervoor {r['pauze']:.2f} s  volume {r['volume'] - midden['volume']:+.1f} dB  toon beweegt {r['spreiding']:4.1f} halve tonen, eindigt {eind:6}  {r['tekst'][:70]}")
        if r["tekst"].endswith("?") and eind != "omhoog":
            print("    LET OP deze vraag eindigt niet omhoog. Probeer een kortere vraag of een andere woordvolgorde.")
    per = [np.median([r["tempo"] for r in rijen if r["scene"] == s]) for s in regie]
    if len(per) > 1 and max(per) / min(per) < 1.04:
        print("\nLET OP alle berichten hebben hetzelfde tempo. Klopt dat met de speelrichting?")
