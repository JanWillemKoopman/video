"""Controleert het renderresultaat. Stopt met een foutcode als iets niet klopt.

    python scripts/controle.py <naam> [map]
    python scripts/controle.py <naam> [map] --publicatie   (eist ook dat elk beeld is vrijgegeven)
"""
import json
import math
import re
import subprocess
import sys
from pathlib import Path

import numpy as np

import branding
from beweging import band, stiltes
from formaat import berichten, formaat, grens as grens_van, is_uitleg, keur_duur
from thema import lees

BASIS = Path(__file__).resolve().parent.parent
publicatie = "--publicatie" in sys.argv
rest, thema, bestand = lees(sys.argv[1:])
args = [a for a in rest if not a.startswith("--")]
naam = args[0]
uit = Path(args[1]) if len(args) > 1 else BASIS / "uitvoer" / bestand
tijdlijn = json.loads((BASIS / "public" / "werk" / naam / "tijdlijn.json").read_text(encoding="utf-8"))
aflevering = json.loads((BASIS / "afleveringen" / f"{naam}.json").read_text(encoding="utf-8"))
proef = aflevering["soort"] == "proefshot"
# Zelfde regel als isStandaard in src/aflevering.ts: een vast aantal berichten met een grootste duur per werkwijze.
standaard = aflevering["soort"] == "nieuws" and aflevering.get("werkwijze", 1) >= 2 and "proefscene" not in aflevering
grens = grens_van(aflevering) if standaard else 75
if fragment := aflevering.get("proefscene"):
    # Alleen deze scène staat in de film. Tijden tellen dan vanaf het begin van het fragment.
    scene = next(s for s in tijdlijn["scenes"] if s["id"] == fragment["scene"])
    nul = max(0, scene["begin"] - fragment.get("aanloop", 2))
    for z in scene["zinnen"]:
        z["begin"], z["eind"] = z["begin"] - nul, z["eind"] - nul
    tijdlijn = {**tijdlijn, "duur": scene["eind"] - nul, "scenes": [scene]}
    aflevering["scenes"] = [s for s in aflevering["scenes"] if s["id"] == fragment["scene"]]
film = uit / f"{bestand}.mp4"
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
if standaard:
    if grens:
        toets(duur <= grens, f"hooguit {grens} seconden, namelijk {duur:.2f} s")
    elif regel := keur_duur(aflevering, duur):
        regels.append(f"     {regel}")
    eerste = tijdlijn["scenes"][0]["zinnen"][0]["begin"]
    if "intro" in aflevering:
        # Een korte serietitel, dan de vlucht. Het nieuws zelf moet er voor de vijfde seconde zijn.
        gesproken = tijdlijn["intro"]["zinnen"]
        if opening := aflevering["intro"].get("opening"):
            vrij = tijdlijn["intro"].get("venster", 0)
            toets(eerste <= 1.5, f"de stem begint na {eerste:.2f} s met het eerste bericht")
            toets(vrij >= formaat(aflevering)["vensterVrij"], f"de wereldbol is {vrij:.1f} s vrij van vensters, opening {opening}")
        elif aflevering["intro"].get("direct"):
            toets(eerste <= 1.5, f"de film opent meteen met nieuwsbeeld en de stem begint na {eerste:.2f} s")
        else:
            toets(gesproken and gesproken[0]["begin"] <= 0.6 and eerste <= 4.5, f"de stem noemt de serie na {gesproken[0]['begin'] if gesproken else 0:.2f} s en begint na {eerste:.2f} s met het nieuws")
        # Een explainer is één verhaal: tussen twee hoofdstukken zit een adem en geen vlucht.
        ruimte = formaat(aflevering)["overgang"]["adem"] if is_uitleg(aflevering) else 1.4
        krap = [f"{b['id']} {b['zinnen'][0]['begin'] - a['zinnen'][-1]['eind']:.2f} s" for a, b in zip(tijdlijn["scenes"], tijdlijn["scenes"][1:]) if b["zinnen"][0]["begin"] - a["zinnen"][-1]["eind"] < ruimte]
        toets(not krap, (f"tussen twee hoofdstukken zit steeds minstens {ruimte} s adem" if is_uitleg(aflevering) else "tussen twee berichten zit steeds rust en een vlucht zonder stem") if not krap else f"te weinig ruimte voor de wissel naar {', '.join(krap)}")
    else:
        toets(eerste <= 0.6, f"de stem begint na {eerste:.2f} s met het eerste bericht")
elif not proef and not fragment and aflevering["soort"] != "demo":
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
    if not fragment and aflevering.get("audiobranding"):
        # Hier klinkt de outro van de serie door na de laatste zin. In plaats van stilte telt dat hij er is, op tijd valt en helemaal uitklinkt.
        for klopt, tekst in branding.controle(naam, film):
            toets(klopt, tekst)
    elif not fragment:
        staart = golf[int((slot["eind"] + 0.2) * hz):]
        toets(np.abs(staart).max(initial=0) < 0.02, "na de laatste zin volgt stilte, er is niets afgekapt")

if proef:
    toets(len(list(uit.glob("controle-*.png"))) == 3, "drie controlebeelden aanwezig")
else:
    blokken = (uit / f"{bestand}.srt").read_text(encoding="utf-8").strip().split("\n\n")
    sec = lambda t: sum(float(x) * f for x, f in zip(t.replace(",", ".").split(":"), (3600, 60, 1)))
    tijden = [tuple(sec(t) for t in b.split("\n")[1].split(" --> ")) for b in blokken]
    toets(tijden[-1][1] <= duur, f"laatste ondertitel eindigt op {tijden[-1][1]:.2f} s, binnen de video")
    toets(all(len(b.split("\n")) <= 4 for b in blokken), f"{len(blokken)} ondertitels, nooit meer dan twee regels")
    toets(all(a[1] <= b[0] + 0.001 for a, b in zip(tijden, tijden[1:])), "ondertitels overlappen niet")
    if fragment:
        blokken = [b for b, t in zip(blokken, tijden) if t[0] >= zinnen[0]["begin"] - 0.06]
    tekst = " ".join(" ".join(b.split("\n")[2:]) for b in blokken)
    gesproken = ([] if fragment else tijdlijn.get("intro", {}).get("zinnen", [])) + zinnen
    # Vanaf versie 9 van het format staat een uitgesproken getal in cijfers. Alle andere woorden moeten nog steeds precies kloppen.
    cijfers = (formaat(aflevering) or {}).get("woordgroepen")
    verwacht = " ".join(z["tekst"] for z in gesproken)
    if cijfers:
        code = "import {inCijfers} from './src/woordgroepen.ts'; import {readFileSync} from 'node:fs'; console.log(readFileSync(0, 'utf8').trim().split('\\n').map((z) => inCijfers(z.split(' ').map((woord) => ({woord, begin: 0, eind: 1}))).map((w) => w.woord).join(' ')).join(' '));"
        verwacht = subprocess.run(["node", "--input-type=module", "-e", code], input="\n".join(z["tekst"] for z in gesproken), capture_output=True, text=True, check=True).stdout.strip()
    toets(tekst == verwacht, "ondertitels bevatten exact de uitgesproken tekst" + (", met getallen in cijfers" if cijfers else ""))
    bronnen = (uit / f"{bestand}-bronnen.md").read_text(encoding="utf-8")
    toets(len(re.findall(r"\]\(https://", bronnen)) >= (1 if fragment else 3) or aflevering["soort"] == "demo", "bronnenlijst met directe links aanwezig" if aflevering["soort"] != "demo" else "demo zonder nieuws, dus zonder bronnen")
    if "afsluiting" in aflevering and not fragment and not standaard:
        toets(duur <= 60, f"hooguit 60 seconden, namelijk {duur:.2f} s")
    gebruikt = lambda s: {v["beeld"] for v in s.get("vensters", [])} | {x["beeld"] for v in s.get("visuals", []) for x in (v, v.get("links"), v.get("rechts"), *v.get("knippen", [])) if isinstance(x, dict) and x.get("beeld")}
    gekozen = set().union(*(gebruikt(s) for s in aflevering["scenes"]))
    if gekozen:
        alles = json.loads((BASIS / "public" / "werk" / naam / "beeld.json").read_text(encoding="utf-8"))
        wacht = sorted(b for b in gekozen if alles.get(b, {}).get("soort") == "proef" or alles.get(b, {}).get("concept"))
        klaar = {b: v for b, v in alles.items() if b not in wacht and b in gekozen}
        lijst = {}
        for m in (aflevering.get("basis"), naam):
            pad = BASIS / "public" / "beeld" / str(m) / "beeld.json"
            lijst |= json.loads(pad.read_text(encoding="utf-8")) if pad.exists() else {}
        toets(all(lijst[b]["bronpagina"] in bronnen and lijst[b]["maker"] in bronnen for b in klaar), f"{len(klaar)} van {len(gekozen)} gekozen beelden gebruikt, elk met maker en herkomst in de bronnenlijst")
        for b in wacht:
            regels.append(f"WACHT beeld {b}: {alles[b]['concept']}. Het beeld staat er gemerkt als concept in" if alles[b].get("concept") else f"WACHT beeld {b}: {alles[b]['proef']['status']}. In deze testversie staat een proefvenster")
        if publicatie:
            toets(not wacht, "alle beelden zijn vrijgegeven voor publicatie")
        for b in sorted(gekozen - set(klaar) - set(wacht)):
            bewust = next((v.get("gebruikReden") for s in aflevering["scenes"] for v in s.get("vensters", []) if v["beeld"] == b and v.get("gebruik") == "alternatief"), None)
            regels.append(f"LET OP beeld {b} is bewust vervangen door het alternatief. {bewust}" if bewust else f"LET OP beeld {b} was niet bruikbaar, de video toont het alternatief")
    if aflevering.get("regie"):
        nieuws = [s for s in aflevering["scenes"] if s.get("kop")]
        if not fragment:
            toets(len(nieuws) == berichten(aflevering) if standaard or aflevering.get("werkwijze") == 3 else 4 <= len(nieuws) <= 5, f"{len(nieuws)} berichten")
        # Twee gedateerde satellietbeelden van de plek zelf, met de maker in beeld, zijn ook echt beeld van het nieuws. Een gewone kaartondergrond telt niet.
        opname = lambda s: any(o["soort"] == "luchtfoto" and all(o.get(k) for k in ("onthulBij", "voor", "na", "credit")) for o in s.get("objecten", [])) or any(g["soort"] == "satelliet" and len({b["tijd"] for b in g["beelden"]}) >= 2 and g["herkomst"]["aard"] == "gemeten" and g["herkomst"].get("bron") for g in s.get("geo", []))
        zonder = [s["id"] for s in nieuws if not opname(s) and not any(b in klaar or b in wacht for b in gebruikt(s))]
        if is_uitleg(aflevering):
            # Niet elk hoofdstuk hoeft gefilmd te zijn, wel genoeg om het geen presentatie te laten worden. Hoeveel hangt af van het onderwerp.
            nodig = {"gebeurtenis": math.ceil(len(nieuws) / 2), "ontwikkeling": 2, "proces": 1}[aflevering["uitleg"]["aard"]]
            toets(len(nieuws) - len(zonder) >= nodig, f"{len(nieuws) - len(zonder)} van de {len(nieuws)} hoofdstukken hebben een echte foto of clip, minstens {nodig}" + (f". Zonder: {', '.join(zonder)}" if zonder else ""))
        else:
            toets(not zonder, ("elk bericht heeft een echte foto of clip" if not wacht else "elk bericht heeft een gekozen foto of clip, waarvan een deel nog wacht") if not zonder else f"geen echte foto of clip bij {', '.join(zonder)}")
        stil, _ = stiltes(film, band(naam, thema))
        toets(not stil, "er beweegt steeds iets buiten de ondertitels" if not stil else "alleen de ondertitel beweegt van " + ", ".join(f"{a:.1f} tot {b:.1f} s" for a, b in stil))
if tijdlijn.get("mix"):
    from geluid import HZ, lees, moment, niveau
    stem, mix = (lees(BASIS / "public" / tijdlijn[k]) for k in ("audio", "mix"))
    heel = json.loads((BASIS / "public" / "werk" / naam / "tijdlijn.json").read_text(encoding="utf-8"))["scenes"]
    n = min(len(stem), len(mix))
    laag = mix[:n] - stem[:n]
    verschil = [niveau(stem[a:b]) - niveau(laag[a:b]) for s in heel for z in s["zinnen"] for w in z["woorden"] for a, b in [(int(w["begin"] * HZ), int(w["eind"] * HZ))] if b > a]
    toets(min(verschil) >= 6, f"stem blijft bij elk woord boven de effecten, kleinste afstand {min(verschil):.0f} dB")
if (BASIS / "public" / "werk" / naam / "geluid.json").exists():
    from geluid import MARGE, controle as geluidscontrole
    klopt, per_accent = geluidscontrole(naam)
    toets(klopt, f"stem blijft bij elk woord minstens {MARGE} dB boven de accenten" if klopt else f"een accent zit te dicht op een woord, de grens is {MARGE} dB")
    regels += ["     " + r for r in per_accent]
    regels.append("LET OP meten is geen luisteren. Laat iemand het karakter en de zachte woorden rond elk accent beoordelen")
if aflevering.get("cameravoering"):
    # Los van de camera en de plaatsing: wat stond er echt op het scherm? Zie scripts/schermcontrole.py.
    from schermcontrole import keur
    scherm = keur(naam, uit, bestand)
    if scherm is None:
        toets(aflevering["cameravoering"]["versie"] < 2, "geen meting van het scherm, want deze film is van voor die controle" if aflevering["cameravoering"]["versie"] < 2 else "er is geen meting van het scherm, render de hele film opnieuw")
    else:
        fouten = [r for r in scherm if r[0] == "FOUT"]
        toets(not fouten, "labels, beelden en satellietranden zitten elkaar op het scherm niet in de weg" if not fouten else f"{len(fouten)} keer zit er op het scherm iets in de weg")
        regels += [f"     {e} {b:.1f} s, {d:.1f} s lang, {t}" for e, b, d, t in scherm]
toets((uit / f"{bestand}-voice-over.wav").exists(), "losse voice-over aanwezig")

verslag = "\n".join([f"Controle van {film.name}", *regels, "", "Alles klopt." if goed else "Er zijn fouten gevonden."])
(uit / "controle.txt").write_text(verslag + "\n", encoding="utf-8")
print(verslag)
sys.exit(0 if goed else 1)
