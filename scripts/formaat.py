"""Het vaste format uit config/format.json, voor de Python-scripts. src/format.ts leest hetzelfde bestand."""
import json
import math
from pathlib import Path

CONFIG = Path(__file__).resolve().parent.parent / "config"
TABEL = json.loads((CONFIG / "format.json").read_text(encoding="utf-8"))
UITLEG = json.loads((CONFIG / "explainer.json").read_text(encoding="utf-8"))
# Vanaf deze versie is het een explainer, zelfde getal als UITLEG_VANAF in src/formaten.ts.
UITLEG_VANAF = 101
# Per werkwijze, dezelfde getallen als FORMAT in src/aflevering.ts.
MAXDUUR = {2: 60, 3: 75}
# Rust en vlucht van een wissel zonder format, dezelfde getallen als WISSEL in src/aflevering.ts.
WISSEL = {"rust": 0.6, "vlucht": 1.5}


def formaat(aflevering: dict) -> dict | None:
    versie = aflevering.get("formaat")
    return None if versie is None else next(f for f in [*TABEL["wereld"], *UITLEG["uitleg"]] if f["versie"] == versie)


def is_uitleg(aflevering: dict) -> bool:
    """Het format staat vast vanaf het begin, zie src/formatkeuze.ts. Spreken twee velden elkaar tegen, dan stopt elke stap."""
    uitleg = (aflevering.get("formaat") or 0) >= UITLEG_VANAF
    vast = (aflevering.get("productie") or {}).get("format")
    if vast and (vast == "explainer") != uitleg:
        raise SystemExit(f'"productie" zegt {vast} en "formaat" {aflevering.get("formaat")} hoort bij het andere format. Zie docs/formatkeuze.md.')
    return uitleg


def stilte(aflevering: dict) -> float | None:
    """Seconden stilte voor de eerste zin als de serienaam niet wordt uitgesproken, zie src/opening.ts."""
    intro = aflevering.get("intro") or {}
    return formaat(aflevering)["openingen"][intro["opening"]]["stem"] if intro.get("opening") else intro.get("direct")


def grens(aflevering: dict) -> float | None:
    """Grootste duur in seconden. Een vraag van de gebruiker in selectie.duur gaat voor. Vanaf versie 5 van het format is er geen, zie keurDuur in src/format.ts."""
    f = formaat(aflevering)
    if is_uitleg(aflevering):
        return None
    if eigen := (aflevering.get("selectie") or {}).get("duur"):
        return eigen
    return MAXDUUR[aflevering["werkwijze"]] if not f else None if "ruim" in f["duur"] else f["duur"]["max"]


def keur_duur(aflevering: dict, duur: float) -> str | None:
    """Zelfde grenzen als keurDuur in src/format.ts, voor de regel bij de stem en de controle."""
    d, keuze = (formaat(aflevering) or {}).get("duur", {}), aflevering.get("selectie") or {}
    if is_uitleg(aflevering):
        f, wens = formaat(aflevering), keuze.get("duur")
        van, tot = (wens * (1 - f["wens"]), wens * (1 + f["wens"])) if wens else f["omvang"][(aflevering.get("uitleg") or {}).get("omvang", "gemiddeld")]
        if van - 1 <= duur <= tot + 1:
            return None
        zwaar = not wens and duur > d["max"]
        return f"{'WAARSCHUWING' if zwaar else 'LET OP'} {duur:.1f} s, {'gevraagd is ongeveer ' + str(wens) if wens else f'gewoon is {van} tot {tot}'} s. Zie Lengte in docs/explainer.md"
    if "ruim" not in d or keuze.get("duur") or duur <= d["max"]:
        return None
    reden = keuze.get("duurReden")
    if duur > d.get("uiterst", math.inf):
        return f"WAARSCHUWING {duur:.1f} s is langer dan {d['uiterst']} s. Beoordeel de tekst opnieuw en redigeer hem eerst" + (f", de reden is nu: {reden}" if reden else " en zet de reden in selectie.duurReden")
    if duur > d["ruim"]:
        return f"WAARSCHUWING {duur:.1f} s is langer dan {d['ruim']} s. Beoordeel de tekst opnieuw" + (f", de reden is nu: {reden}" if reden else " en zet de reden in selectie.duurReden")
    return f"Bewust langer dan {d['max']} s: {reden}" if reden else f"LET OP {duur:.1f} s. Boven {d['max']} s hoort een inhoudelijke reden in selectie.duurReden"


def berichten(aflevering: dict) -> int:
    """Aantal berichten, zelfde regel als formatVan in src/aflevering.ts."""
    f, keuze = formaat(aflevering), aflevering.get("selectie") or {}
    if is_uitleg(aflevering):
        # Het aantal hoofdstukken volgt uit het verhaal. Het schema bewaakt het minimum en het maximum.
        return len(aflevering["scenes"])
    zonder = 4 if aflevering.get("werkwijze") != 3 else 5 if keuze.get("bereik") == "wereld" else 6
    return keuze.get("berichten") or (f["berichten"] if f else zonder)


def afstand(a: list, b: list) -> float:
    """Kilometers over de aarde tussen twee plekken [lengte, breedte]."""
    (x1, y1), (x2, y2) = [[math.radians(v) for v in p] for p in (a, b)]
    h = math.sin((y2 - y1) / 2) ** 2 + math.cos(y1) * math.cos(y2) * math.sin((x2 - x1) / 2) ** 2
    return 2 * 6371 * math.asin(math.sqrt(h))


def plek(camera: dict) -> list:
    """Waar een camerastand naar kijkt. De twee vaste standen hebben alleen een naam, zie src/kaart/camera.ts."""
    naar = camera["naar"]
    return {"nederland": [5.3, 52.1], "europa": [10, 50]}[naar] if isinstance(naar, str) else naar["plaats"]


def wissel(aflevering: dict, nummer: int) -> dict:
    """Rust vóór en vlucht naar bericht `nummer`. Zonder eigen waarde volgt de vlucht uit de afstand die de camera aflegt."""
    scene = aflevering["scenes"][nummer]
    f = formaat(aflevering)
    if not f:
        return {k: scene["wissel"].get(k, v) for k, v in WISSEL.items()}
    o = f["overgang"]
    if nummer == 0:
        vlucht = o["eerste"]
    elif soort := scene["wissel"].get("soort"):
        # Vanaf versie 3 kiest de regie de vlucht en hoort daar een vaste duur bij.
        vlucht = o["soorten"][soort]
    elif not all(c and "naar" in c[0] and "naar" in c[-1] for c in (aflevering["scenes"][nummer - 1].get("camera"), scene.get("camera"))):
        # De camera is nog niet uitgerekend. Draai eerst scripts/camera.ts, dan weet de stem hoe ver de vlucht is.
        vlucht = o["min"]
    else:
        van, naar = plek(aflevering["scenes"][nummer - 1]["camera"][-1]), plek(scene["camera"][0])
        vlucht = round(o["min"] + (o["max"] - o["min"]) * min(1, afstand(van, naar) / 12000), 1)
    return {"rust": scene["wissel"].get("rust", o["rust"]), "vlucht": scene["wissel"].get("vlucht", vlucht)}
