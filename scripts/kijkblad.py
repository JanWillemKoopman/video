"""Zet stilstaande beelden uit de echte film op één blad, zodat de eindredacteur de export zelf beoordeelt.

    python scripts/kijkblad.py <naam> [map]

Eerste rij: de eerste twee seconden. Daarna per bericht elk moment uit het draaiboek, vlak nadat het woord klinkt, het
antwoord aan de kijker en het slotbeeld. De tijden en gesproken woorden staan in de uitvoer, in dezelfde volgorde.
Meldt ook waar in een bericht lang niets nieuws bijkomt.
"""
import json
import subprocess
import sys
from pathlib import Path

from geluid import moment
from thema import lees

BASIS = Path(__file__).resolve().parent.parent
RIJ = 8
# Zoveel seconden zonder nieuw beeldmoment is een passage die de kijker kan overslaan.
LANG = 4.0

args, _, bestand = lees(sys.argv[1:])
naam = args[0]
uit = Path(args[1]) if len(args) > 1 else BASIS / "uitvoer" / bestand
a = json.loads((BASIS / "afleveringen" / f"{naam}.json").read_text(encoding="utf-8"))
if "proefscene" in a:
    raise SystemExit("Een losse proefscène heeft geen kijkblad.")
tijdlijn = json.loads((BASIS / "public" / "werk" / naam / "tijdlijn.json").read_text(encoding="utf-8"))
rijen = [("de eerste twee seconden", [(t, "") for t in (0, 0.25, 0.5, 0.75, 1, 1.25, 1.5, 2)])]
for s, t in zip(a["scenes"], tijdlijn["scenes"]):
    if not s.get("kop"):
        continue
    momenten = {round(moment(t, r["op"]) + 0.35, 2): r["kijker"] for r in s.get("draaiboek", [])}
    if not s.get("draaiboek"):
        # Het verhaaltemplate heeft geen los draaiboek. Elke handeling op de kaart is dan een moment.
        for o in s.get("objecten", []) + s.get("kaartjes", []) + s.get("vensters", []) + s.get("visuals", []):
            # Een luchtfoto ligt er gewoon en heeft geen eigen woord, tenzij ze over een oudere schuift.
            woord = o.get("raakBij") or o.get("bij") or o.get("onthulBij")
            if not woord:
                continue
            tijd = round(moment(t, woord) + 0.6, 2)
            if all(abs(tijd - m) > 0.7 for m in momenten):
                momenten[tijd] = o.get("vorm") or o.get("beeld") or o["soort"]
    antwoord = s.get("verhaal", {}).get("antwoordBij")
    if antwoord:
        momenten[round(moment(t, antwoord) + 0.35, 2)] = f"ANTWOORD op: {s['verhaal']['vraag']}"
    momenten[round(t["eind"] - 0.15, 2)] = "slotbeeld"
    # De kop die in beeld staat, niet de werktitel. Dezelfde keuze als schermkop in scripts/bronnenlijst.ts.
    rijen.append(((s.get("wissel") or {}).get("kop", s["kop"]).replace("\n", " "), sorted(momenten.items())))
    if antwoord:
        print(f"{s['id']}: antwoord na {moment(t, antwoord) - t['begin']:.1f} s")
    # Alles wat op een woord verandert telt mee, ook als het niet in het draaiboek staat.
    nieuw = {t["begin"], t["eind"]}
    for lijst in ("camera", "markeringen", "uitlichten", "kaartjes", "vensters", "visuals", "objecten"):
        for o in s.get(lijst, []):
            velden = [v for k, v in o.items() if k in ("op", "bij", "onthulBij", "dooftBij", "stilBij", "herstelBij", "overzichtBij", "onderregelBij", "tot")]
            velden += [x["bij"] for k in ("punten", "jaren") for x in o.get(k, []) if x.get("bij")] + ([o["naar"]["bij"]] if lijst in ("vensters", "visuals") and "naar" in o else [])
            if lijst == "visuals":
                # Elk los onderdeel van een grafiek of tijdlijn kan op zijn eigen woord verschijnen.
                velden += [x["bij"] for v in o.values() for x in (v if isinstance(v, list) else [v]) if isinstance(x, dict) and x.get("bij")]
            nieuw |= {moment(t, v) for v in velden}
    tijden = sorted(nieuw)
    for b, e in zip(tijden, tijden[1:]):
        if e - b > LANG:
            woorden = " ".join(w["woord"] for z in t["zinnen"] for w in z["woorden"] if b <= w["begin"] < e)
            print(f"LET OP {s['id']}: van {b:.1f} tot {e:.1f} s komt er geen nieuw beeld bij, bij \"{woorden}\". Voegt die passage iets toe?")

vakken = [(tijd, label, r) for r, (_, m) in enumerate(rijen) for tijd, label in m]
nr = 0
for kop, m in rijen:
    print(f"\n{kop}")
    for tijd, label in m:
        nr += 1
        print(f"  {nr:2}. {tijd:5.2f} s  {label}".rstrip())
doel = uit / f"{bestand}-kijkblad.jpg"
invoer = [x for tijd, _, _ in vakken for x in ("-ss", f"{min(tijd, tijdlijn['duur'] - 0.1):.3f}", "-i", str(uit / f"{bestand}.mp4"))]
n = len(vakken)
# Elk bericht begint op een nieuwe rij.
plekken, y, vorige, i = [], -1, None, 0
for _, _, r in vakken:
    if r != vorige or i == RIJ:
        y, i, vorige = y + 1, 0, r
    plekken.append(f"{i * 274}_{y * 484}")
    i += 1
keten = "".join(f"[{k}:v]trim=end_frame=1,scale=270:480,pad=274:484[v{k}];" for k in range(n)) + "".join(f"[v{k}]" for k in range(n)) + f"xstack=inputs={n}:layout={'|'.join(plekken)}:fill=black"
subprocess.run(["ffmpeg", "-v", "error", "-y", *invoer, "-filter_complex", keten, "-frames:v", "1", "-q:v", "3", str(doel)], check=True)
print(f"\nKijkblad: {doel}")
