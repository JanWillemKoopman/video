#!/usr/bin/env python3
"""Maakt public/kaart/atlas.json, de vectorkaart voor ontwerpstijlen zonder satellietbeeld.

    pip install -r requirements-kaart.txt
    python scripts/atlas.py [map met al opgehaalde zipbestanden]

Alle landen komen uit één dekkend net. Buurlanden delen daardoor exact dezelfde lijn, ook na het vereenvoudigen,
en elke grens staat er maar één keer in. Betwiste grenzen volgen de Nederlandse kijk van Natural Earth, net als wereld.json.
Coördinaten staan als hele getallen in duizendsten van een graad: eerst een punt, daarna alleen de stappen.
"""
import io
import json
import sys
import urllib.request
import zipfile
from collections import defaultdict
from pathlib import Path

import shapefile
import shapely
from shapely.geometry import shape
from shapely.ops import linemerge

NE = "https://naciscdn.org/naturalearth"
UIT = Path("public/kaart/atlas.json")
SCHAAL = 1000
VAK = 5


def lees(pad: str, cache: Path | None):
    naam = pad.split("/")[-1]
    lokaal = cache / f"{naam}.zip" if cache else None
    if lokaal and lokaal.exists():
        ruw = lokaal.read_bytes()
    else:
        with urllib.request.urlopen(f"{NE}/{pad}.zip", timeout=180) as antwoord:
            ruw = antwoord.read()
    zipbestand = zipfile.ZipFile(io.BytesIO(ruw))
    deel = {e: io.BytesIO(zipbestand.read(f"{naam}.{e}")) for e in ("shp", "dbf", "shx")}
    lezer = shapefile.Reader(encoding="utf-8", **deel)
    return [(shape(r.shape.__geo_interface__), {k.lower(): v for k, v in r.record.as_dict().items()}) for r in lezer.iterShapeRecords() if r.shape.points]


def heel(punten):
    """Hele getallen zonder dubbele punten achter elkaar."""
    uit = []
    for x, y, *_ in punten:
        p = (round(x * SCHAAL), round(y * SCHAAL))
        if not uit or uit[-1] != p:
            uit.append(p)
    return uit


def stappen(punten):
    uit = [*punten[0]]
    for (a, b), (c, d) in zip(punten, punten[1:]):
        uit += [c - a, d - b]
    return uit


def delen(vorm, soort):
    return [d for d in getattr(vorm, "geoms", [vorm]) if d.geom_type == soort and not d.is_empty]


def kunstrand(a, b):
    """De naad op de datumgrens en de rand bij de zuidpool zijn geen kust."""
    return (abs(a[0]) >= 179.99 * SCHAAL and abs(b[0]) >= 179.99 * SCHAAL) or (a[1] <= -89.9 * SCHAAL and b[1] <= -89.9 * SCHAAL)


def net(landen, tol, klein):
    """Vlakken per land plus elke grens en kustlijn precies één keer."""
    vormen = shapely.coverage_simplify([v for v, _ in landen], tol) if tol else [v for v, _ in landen]
    vlak, wie = {}, defaultdict(set)
    for vorm, (_, eig) in zip(vormen, landen):
        code = eig["adm0_a3"]
        polygonen = sorted(delen(vorm, "Polygon"), key=lambda p: -p.area)
        ringen = []
        for i, p in enumerate(polygonen):
            if i and p.area < klein:
                break
            for ring in [p.exterior, *p.interiors]:
                r = heel(ring.coords)
                if len(r) > 3:
                    ringen.append(stappen(r))
                    for a, b in zip(r, r[1:]):
                        wie[(min(a, b), max(a, b))].add(code)
        vlak[code] = ringen
    lijnen = {"grens": [], "kust": []}
    for soort, test in (("grens", lambda n: n > 1), ("kust", lambda n: n == 1)):
        stukken = [s for s, codes in wie.items() if test(len(codes)) and not kunstrand(*s)]
        samen = linemerge(stukken)
        lijnen[soort] = [stappen(heel((x / SCHAAL, y / SCHAAL) for x, y in d.coords)) for d in delen(samen, "LineString")]
    return {"vlak": vlak, **lijnen}


def lijnlaag(rijen, tol, niveau, kort=0.03):
    """Lijnen in vakken van vijf graden, zodat alleen getekend wordt wat in beeld kan komen."""
    vakken = defaultdict(list)
    per_niveau = defaultdict(list)
    for vorm, eig in rijen:
        n = niveau(eig)
        if n is not None:
            per_niveau[n] += delen(vorm, "LineString")
    for n, stukken in per_niveau.items():
        samen = linemerge(stukken) if len(stukken) > 1 else stukken[0]
        for d in delen(samen, "LineString"):
            if d.length < kort:
                continue
            punten = heel(d.simplify(tol).coords)
            # Lange lijnen in stukken, met één gedeeld punt.
            for i in range(0, max(1, len(punten) - 1), 60):
                stuk = punten[i:i + 61]
                if len(stuk) > 1:
                    m = stuk[len(stuk) // 2]
                    vakken[f"{m[0] // (VAK * SCHAAL)},{m[1] // (VAK * SCHAAL)}"].append([n, *stappen(stuk)])
    return vakken


def vlaklaag(rijen, tol, klein):
    vakken = defaultdict(list)
    for vorm, eig in rijen:
        for d in delen(vorm.simplify(tol), "Polygon"):
            r = heel(d.exterior.coords)
            if d.area >= klein and len(r) > 3:
                m = d.representative_point()
                vakken[f"{int(m.x // VAK)},{int(m.y // VAK)}"].append(stappen(r))
    return vakken


def main():
    cache = Path(sys.argv[1]) if sys.argv[1:] else None
    landen = lees("10m/cultural/ne_10m_admin_0_countries_nld", cache)
    ankers = {}
    for vorm, e in landen:
        w, z, o, n = max(delen(vorm, "Polygon"), key=lambda p: p.area).bounds
        ankers[e["adm0_a3"]] = {"nl": e["name_nl"], "en": e["name_en"] if len(e["name_en"]) <= len(e["name"]) + 6 else e["name"], "plek": [round(e["label_x"], 2), round(e["label_y"], 2)], "rang": e["labelrank"], "maat": round((o - w) * 1.0 + (n - z), 1)}
    plaatsen = []
    for vorm, e in lees("10m/cultural/ne_10m_populated_places", cache):
        if e["min_zoom"] <= 7:
            plaatsen.append([e["name_en"] or e["name"], e["name_nl"] or e["name"], round(vorm.x, 3), round(vorm.y, 3), round(float(e["min_zoom"]), 1), 1 if e["featurecla"] == "Admin-0 capital" else 0, e["adm0_a3"]])
    # Alleen snelwegen en hoofdwegen, als context bij een beeld van een paar honderd kilometer.
    wegen = lijnlaag(lees("10m/cultural/ne_10m_roads", cache), 0.006, lambda e: 0 if e["featurecla"] == "Road" and e["type"] in ("Major Highway", "Beltway") else None, 0.05)
    rivieren = lijnlaag(lees("10m/physical/ne_10m_rivers_lake_centerlines", cache), 0.004, lambda e: 0 if e["scalerank"] <= 3 else 1 if e["scalerank"] <= 6 else 2)
    regio = lijnlaag([r for r in lees("10m/cultural/ne_10m_admin_1_states_provinces_lines", cache) if r[1]["featurecla"] == "Admin-1 boundary"], 0.006, lambda e: 0)
    atlas = {
        "schaal": SCHAAL, "vak": VAK, "landen": ankers,
        "grof": net(landen, 0.05, 0.02),
        "fijn": net(landen, 0.006, 0.00004),
        "meren": vlaklaag(lees("10m/physical/ne_10m_lakes", cache), 0.004, 0.004),
        "stad": vlaklaag([r for r in lees("10m/cultural/ne_10m_urban_areas", cache) if r[1]["area_sqkm"] >= 40], 0.004, 0.002),
        "rivieren": rivieren, "regio": regio, "wegen": wegen, "plaatsen": sorted(plaatsen, key=lambda p: (p[4], p[0])),
    }
    UIT.write_text(json.dumps(atlas, separators=(",", ":"), ensure_ascii=False), encoding="utf-8")
    print(f"{UIT}: {UIT.stat().st_size / 1e6:.1f} MB")
    for k, v in atlas.items():
        print(f"  {k}: {len(json.dumps(v, separators=(',', ':'))) / 1e6:.2f} MB")
    for t in ("grof", "fijn"):
        print(t, {k: len(v) for k, v in atlas[t].items()}, "punten", sum(len(r) // 2 for rr in atlas[t]["vlak"].values() for r in rr))


if __name__ == "__main__":
    main()
