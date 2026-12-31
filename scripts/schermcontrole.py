"""Keurt de gerenderde film op wat er echt op het scherm staat. Weet niets van de camera, de plaatsing of het afleveringsplan.

    python scripts/schermcontrole.py <naam> [map]

Er zijn twee bronnen. De browser schrijft tijdens de render per frame waar elk label, elke kop en elke visual staat (src/Meting.tsx).
De beeldpunten komen uit de film zelf. FOUT stopt een oplevering, WAARSCHUWING vraagt om te kijken, BEWUST is in de aflevering
zelf zo gekozen. Wat dit niet ziet, staat in docs/camera.md.
"""
import json
import subprocess
import sys
from pathlib import Path

import numpy as np

BASIS = Path(__file__).resolve().parent.parent
# Alles in pixels van 1080 breed. Op een telefoon van 360 breed is dat een derde.
RAAKT = 2          # zoveel overlap is geen meetruis meer
KRAP = 9           # drie pixels op een telefoon, daaronder lijken twee labels aan elkaar vast te zitten
RAND = 12
KORT, LANG = 0.2, 0.5  # seconden: korter dan KORT ziet niemand, vanaf LANG is het een gewoon beeld
LABEL = {"naam", "getal"}
TEKST = LABEL | {"strook", "kop", "ondertitel"}
VOL = 0.5          # vanaf deze dekking telt een element mee


def reeksen(frames, fps):
    """Losse frames worden aaneengesloten stukken, met een gat van een paar frames."""
    rij = sorted(frames)
    uit = []
    for f in rij:
        if uit and f - uit[-1][1] <= 3:
            uit[-1][1] = f
        else:
            uit.append([f, f])
    return [(a / fps, (b - a + 1) / fps) for a, b in uit]


def tussen(p, q):
    """Overlap als dat er is, anders de afstand als negatief getal."""
    x = min(p[2], q[2]) - max(p[0], q[0])
    y = min(p[3], q[3]) - max(p[1], q[1])
    return min(x, y)


def keur_meting(meting):
    """Geeft een lijst van (ernst, begin in seconden, duur, tekst)."""
    fps, bewust = meting["fps"], set(meting.get("bewust", []))
    raak, krap, buiten, snij, stip = {}, {}, {}, {}, {}
    plek, gezien = {}, {}
    sprong = []
    for sleutel, rij in meting["frames"].items():
        f = int(sleutel)
        rij = [(r[0], r[1], r[2:6], r[6], len(r) > 7) for r in rij]
        vol = [r for r in rij if r[3] >= VOL]
        for i, (s, n, d, _, af) in enumerate(vol):
            if af:
                snij.setdefault((s, n), []).append(f)
            if s in TEKST and (d[0] < RAND or d[2] > 1080 - RAND or d[1] < 0 or d[3] > 1920):
                buiten.setdefault((s, n), []).append(f)
            for (t, m, e, _, _) in vol[i + 1:]:
                # Een naam en zijn eigen onderregel horen tegen elkaar.
                if "stip" in (s, t) or (s, n) == (t, m):
                    continue
                o = tussen(d, e)
                paar = tuple(sorted([(s, n), (t, m)]))
                if o > RAAKT:
                    raak.setdefault(paar, []).append(f)
                elif o > -KRAP and {s, t} & LABEL and {s, t} <= TEKST | {"omgeving"}:
                    krap.setdefault(paar, []).append(f)
        namen = {n for s, n, *_ in vol if s == "naam"}
        for (s, n, d, _, _) in vol:
            if s != "stip" or n not in namen:
                continue
            x, y = (d[0] + d[2]) / 2, (d[1] + d[3]) / 2
            for (t, m, e, _, _) in vol:
                if t != "stip" and m != n and e[0] < x < e[2] and e[1] < y < e[3]:
                    stip.setdefault((n, t, m), []).append(f)
        nu = {}
        for (s, n, d, op, _) in rij:
            if s in LABEL and (s, n) not in nu and op > 0.9:
                nu[(s, n)] = ((d[0] + d[2]) / 2, (d[1] + d[3]) / 2)
        for k, p in nu.items():
            plek.setdefault(k, {})[f] = p
        for (s, n, *_) in vol:
            if s in LABEL:
                gezien.setdefault((s, n), []).append(f)
    # De camera beweegt vloeiend. Een label dat in één frame ineens anders beweegt dan ervoor en erna, verspringt.
    for (s, n), p in plek.items():
        for f in p:
            if not all(f + i in p for i in (-1, 1, 2)):
                continue
            v = [np.subtract(p[f + i + 1], p[f + i]) for i in (-1, 0, 1)]
            if np.hypot(*(v[1] - (v[0] + v[2]) / 2)) > 14:
                sprong.append((f, n))
    uit = []

    def meld(verz, tekst, ernst, minst=KORT):
        for k, frames in verz.items():
            for begin, duur in reeksen(frames, fps):
                if duur >= minst:
                    uit.append((ernst(k, duur), begin, duur, tekst(k)))
    wat = lambda q: f'"{q[1]}"' if q[0] not in ("visual", "ondertitel") else ("de ondertitel" if q[0] == "ondertitel" else f"het beeld ({q[1]})")

    def ernst_raak(k, duur):
        soorten = {k[0][0], k[1][0]}
        if any(q[1] in bewust for q in k):
            return "BEWUST"
        # Twee beelden over elkaar is een gekozen compositie, en die heeft haar eigen controle.
        return "FOUT" if soorten & LABEL and "omgeving" not in soorten else "WAARSCHUWING"
    meld({k: v for k, v in raak.items() if {k[0][0], k[1][0]} != {"visual"}}, lambda k: f"{wat(k[0])} en {wat(k[1])} lopen over elkaar", ernst_raak)
    meld(krap, lambda k: f"{wat(k[0])} en {wat(k[1])} staan bijna tegen elkaar", lambda k, d: "WAARSCHUWING", LANG)
    meld(buiten, lambda k: f"{wat(k)} valt deels buiten beeld", lambda k, d: "FOUT")
    meld(snij, lambda k: f"tekst in {wat(k)} is afgesneden", lambda k, d: "FOUT")
    meld(stip, lambda k: f'de plek van "{k[0]}" ligt achter {wat(k[1:])}', lambda k, d: "BEWUST" if k[0] in bewust else "WAARSCHUWING", LANG)
    # Zonder meting is een frame niet gekeurd. Een enkel gat kan, meer niet.
    leeg = [f for f in range(meting["van"], meting["tot"]) if str(f) not in meting["frames"]]
    if leeg:
        uit.append(("FOUT" if len(leeg) > 0.01 * (meting["tot"] - meting["van"]) else "WAARSCHUWING", leeg[0] / fps, len(leeg) / fps, f"{len(leeg)} frames zijn niet gemeten"))
    for f, n in sprong:
        uit.append(("FOUT", f / fps, 1 / fps, f'"{n}" verspringt'))
    for (s, n), frames in gezien.items():
        delen = reeksen(frames, fps)
        for (a, da), (b, _) in zip(delen, delen[1:]):
            if b - a - da < 0.6:
                uit.append(("WAARSCHUWING", a + da, b - a - da, f'"{n}" knippert'))
    return sorted(uit, key=lambda r: r[1])


# De film wordt bekeken in blokken van tien bij tien pixels op een kwart van de maat.
W, H, BLOK = 270, 480, 10


def blokken(beeld):
    """
    Waar lijkt het beeld op satellietbeeld? Donker, of niet al te licht en vol kleine verschillen. De kaart zelf is licht en vlak.
    Een rood gekleurd land is even donker als een satellietbeeld en kreeg daarom vals alarm. Dat rood is veel feller dan wat een
    satelliet van de aarde ziet, dus een blok dat voor het grootste deel zo rood is, telt als kaart.
    """
    rood = (beeld[..., 0] - np.maximum(beeld[..., 1], beeld[..., 2]) > 70).reshape(H // BLOK, BLOK, W // BLOK, BLOK).mean((1, 3)) > 0.5
    licht = beeld @ np.array([0.299, 0.587, 0.114], np.float32)
    v = licht.reshape(H // BLOK, BLOK, W // BLOK, BLOK).transpose(0, 2, 1, 3).reshape(H // BLOK, W // BLOK, -1)
    return ~rood & ((v.mean(-1) < 90) | ((v.mean(-1) < 165) & (v.std(-1) > 5)))


def strook(sat, vrij):
    """
    Een stempel op de kaart is een vlakke strook van hooguit twee blokken hoog met gewone kaart erboven en eronder. Dat is
    vormgeving en geen satellietbeeld. Ligt er een visual tegenaan, dan kan het wel de rand van een beeld zijn en telt het mee.
    """
    kaart = np.pad(vrij & ~sat, ((1, 1), (0, 0)))
    weg = np.zeros_like(sat)
    for hoog in (1, 2):
        for y in range(sat.shape[0] - hoog + 1):
            weg[y:y + hoog] |= sat[y:y + hoog].all(0) & kaart[y] & kaart[y + hoog + 1]
    return weg


def zwevend(sat, vrij):
    """Ligt er in het midden satellietbeeld terwijl een buitenrand van het scherm kaart is? Dan is de rand van het beeld te zien."""
    if vrij.sum() < 0.25 * vrij.size:
        return False
    sat = sat & ~strook(sat, vrij)
    midden = np.zeros_like(vrij)
    midden[10:38, 6:21] = True
    m = midden & vrij
    if m.sum() < 40 or sat[m].mean() < 0.35:
        return False
    zijden = [np.s_[:3, :], np.s_[-3:, :], np.s_[:, :2], np.s_[:, -2:]]
    return any(vrij[z].sum() >= 8 and sat[z][vrij[z]].mean() < 0.12 for z in zijden)


def keur_beeld(film, meting):
    fps, van = meting["fps"], meting["van"]
    lezer = subprocess.Popen(["ffmpeg", "-v", "error", "-i", str(film), "-vf", f"scale={W}:{H}:flags=area", "-f", "rawvideo", "-pix_fmt", "rgb24", "-"], stdout=subprocess.PIPE)
    fout, nr = [], 0
    while len(ruw := lezer.stdout.read(W * H * 3)) == W * H * 3:
        f, nr = van + nr, nr + 1
        vrij = np.ones((H // BLOK, W // BLOK), bool)
        # Alles wat over de kaart ligt, telt niet mee.
        for r in meting["frames"].get(str(f), []):
            if r[0] != "stip":
                x0, y0, x1, y1 = (int(np.floor(v / 40)) for v in (r[2] - 16, r[3] - 16, r[4] + 56, r[5] + 56))
                vrij[max(0, y0):max(0, y1), max(0, x0):max(0, x1)] = False
        if zwevend(blokken(np.frombuffer(ruw, np.uint8).reshape(H, W, 3).astype(np.float32)), vrij):
            fout.append(f)
    lezer.wait()
    return [("FOUT", a, d, "de rand van een satellietbeeld is te zien boven de kaart") for a, d in reeksen(fout, fps) if d >= 0.09]


def keur(naam, uit, bestand):
    pad = uit / f"{bestand}-meting.json"
    if not pad.exists():
        return None
    meting = json.loads(pad.read_text(encoding="utf-8"))
    nodig = meting["tot"] - meting["van"]
    if len(meting["frames"]) < nodig:
        return [("FOUT", 0, 0, f"de browser heeft {len(meting['frames'])} van de {nodig} frames gemeten")]
    return keur_meting(meting) + keur_beeld(uit / f"{bestand}.mp4", meting)


if __name__ == "__main__":
    if sys.argv[1] == "--meting":
        # Alleen een losse meting, voor de tests.
        rij = keur_meting(json.loads(Path(sys.argv[2]).read_text(encoding="utf-8")))
    elif sys.argv[1] == "--film":
        # Een losse film met zijn meting, voor de demonstraties.
        m = json.loads(Path(sys.argv[3]).read_text(encoding="utf-8"))
        rij = keur_meting(m) + keur_beeld(sys.argv[2], m)
    else:
        from thema import lees
        rest, _, bestand = lees(sys.argv[1:])
        rij = keur(rest[0], Path(rest[1]) if len(rest) > 1 else BASIS / "uitvoer" / bestand, bestand)
        if rij is None:
            raise SystemExit("Er is geen meting bij deze film. Alleen een film met de automatische camera heeft er een. Render hem opnieuw.")
    for ernst, begin, duur, tekst in rij:
        print(f"{ernst.ljust(12)} {begin:6.2f} s  {duur:4.2f} s  {tekst}")
    telling = {e: sum(r[0] == e for r in rij) for e in ("FOUT", "WAARSCHUWING", "BEWUST")}
    print(f"{telling['FOUT']} fouten, {telling['WAARSCHUWING']} waarschuwingen, {telling['BEWUST']} bewuste keuzes.")
    sys.exit(1 if telling["FOUT"] else 0)
