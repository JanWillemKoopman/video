"""Haalt de kaartdata één keer op en zet er vaste bestanden van in public/kaart.

De video gebruikt daarna alleen die lokale bestanden. Draai dit script alleen
opnieuw als je de kaart zelf wilt vernieuwen (zie docs/kaartbronnen.md).

    pip install -r requirements-kaart.txt
    python scripts/kaartassets.py            (alles)
    python scripts/kaartassets.py wereld     (alleen de landen buiten Nederland, voor internationaal nieuws)
"""
import io
import json
import sys
import tempfile
import urllib.parse
import urllib.request
import zipfile
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import numpy as np
import shapefile
from PIL import Image, ImageDraw, ImageFilter
from shapely.geometry import box, mapping, shape
from shapely.ops import linemerge, unary_union
from shapely.strtree import STRtree

UIT = Path(__file__).resolve().parent.parent / "public" / "kaart"
GIBS = "https://gibs.earthdata.nasa.gov/wms/epsg4326/best/wms.cgi"
EOX = "https://tiles.maps.eox.at/wms"
NE = "https://naciscdn.org/naturalearth"
CBS = (
    "https://service.pdok.nl/cbs/gebiedsindelingen/2025/wfs/v1_0?service=WFS&version=2.0.0"
    "&request=GetFeature&typeName=gebiedsindelingen:provincie_gegeneraliseerd"
    "&outputFormat=application/json&srsName=EPSG:4326"
)
# west, zuid, oost, noord, breedte, hoogte. src/kaart/Globe.tsx gebruikt dezelfde grenzen.
WERELD = (-180, -90, 180, 90, 8192, 4096)
EUROPA = (-12, 36, 32, 66, 4400, 3000)
REGIO = (-3.0, 46.0, 14.0, 57.0, 4096, 4096)
NEDERLAND = (2.0, 50.0, 8.5, 54.2, 4096, 4096)


def haal(url: str) -> bytes:
    for poging in range(4):
        try:
            verzoek = urllib.request.Request(url, headers={"User-Agent": "kaartassets/1.0"})
            with urllib.request.urlopen(verzoek, timeout=50) as antwoord:
                return antwoord.read()
        except OSError:
            if poging == 3:
                raise
    raise RuntimeError(url)


def wms(basis: str, laag: str, vak: tuple, tegels: int = 2) -> Image.Image:
    west, zuid, oost, noord, breed, hoog = vak
    doek = Image.new("RGB", (breed, hoog))
    tb, th = breed // tegels, hoog // tegels

    def tegel(i: int, j: int):
        dx, dy = (oost - west) / tegels, (noord - zuid) / tegels
        grens = (west + i * dx, noord - (j + 1) * dy, west + (i + 1) * dx, noord - j * dy)
        vraag = urllib.parse.urlencode({
            "SERVICE": "WMS", "REQUEST": "GetMap", "VERSION": "1.1.1", "SRS": "EPSG:4326",
            "LAYERS": laag, "STYLES": "", "FORMAT": "image/jpeg", "WIDTH": tb, "HEIGHT": th,
            "BBOX": ",".join(map(str, grens)),
        })
        return i, j, Image.open(io.BytesIO(haal(f"{basis}?{vraag}"))).convert("RGB")

    with ThreadPoolExecutor(4) as pool:
        for i, j, beeld in pool.map(lambda ij: tegel(*ij), [(i, j) for i in range(tegels) for j in range(tegels)]):
            doek.paste(beeld, (i * tb, j * th))
    return doek


def natural_earth(pad: str):
    naam = pad.split("/")[-1]
    with tempfile.TemporaryDirectory() as map_:
        zipfile.ZipFile(io.BytesIO(haal(f"{NE}/{pad}.zip"))).extractall(map_)
        lezer = shapefile.Reader(f"{map_}/{naam}", encoding="utf-8")
        return [(shape(r.shape.__geo_interface__), r.record.as_dict()) for r in lezer.iterShapeRecords()]


def masker(vormen, vak, factor=2) -> Image.Image:
    west, zuid, oost, noord, breed, hoog = vak
    b, h = breed * factor, hoog * factor
    beeld = Image.new("L", (b, h), 0)
    teken = ImageDraw.Draw(beeld)
    punt = lambda c: ((c[0] - west) / (oost - west) * b, (noord - c[1]) / (noord - zuid) * h)
    for vorm in vormen:
        for deel in getattr(vorm, "geoms", [vorm]):
            if deel.geom_type != "Polygon" or deel.is_empty:
                continue
            teken.polygon([punt(c) for c in deel.exterior.coords], fill=255)
            for gat in deel.interiors:
                teken.polygon([punt(c) for c in gat.coords], fill=0)
    return beeld.resize((breed, hoog), Image.LANCZOS)


def rond(coords, n=4):
    return [[round(x, n), round(y, n)] for x, y, *_ in coords]


def ringen(vorm, klein=1e-5):
    delen = getattr(vorm, "geoms", [vorm])
    return [rond(d.exterior.coords) for d in delen if d.geom_type == "Polygon" and d.area > klein]


def vervaag(k: np.ndarray, straal: int, as_: int) -> np.ndarray:
    """Lopend gemiddelde langs één as."""
    rand = [(0, 0), (0, 0)]
    rand[as_] = (straal + 1, straal)
    som = np.cumsum(np.pad(k.astype(np.float64), rand, mode="edge"), axis=as_)
    n = 2 * straal + 1
    hoog, laag = np.take(som, range(n, som.shape[as_]), as_), np.take(som, range(som.shape[as_] - n), as_)
    return ((hoog - laag) / n).astype(np.float32)


def verfijn(s2: Image.Image, europa: Image.Image, landmasker: Image.Image, vak: tuple) -> Image.Image:
    """Geeft het scherpe Sentinel-beeld de kleuren van Blue Marble en een rustige zee."""
    w, z, o, n, b, h = vak
    ew, ez, eo, en, eb, eh = EUROPA
    uitsnede = europa.crop((
        round((w - ew) / (eo - ew) * eb), round((en - n) / (en - ez) * eh),
        round((o - ew) / (eo - ew) * eb), round((en - z) / (en - ez) * eh),
    )).resize((b, h), Image.BICUBIC)
    m = np.asarray(landmasker, np.float32)[..., None] / 255
    fijn, grof = np.asarray(s2, np.float32), np.asarray(uitsnede, np.float32)
    # Kleurmaat alleen uit het vak dat beide uitsneden delen, zodat ze op elkaar aansluiten.
    kern = m[..., 0] > 0.99
    x = np.linspace(w, o, b)[None, :]
    y = np.linspace(n, z, h)[:, None]
    kern &= (x > 3) & (x < 8) & (y > 50.3) & (y < 53.3) & (grof[..., 2] < grof[..., 1] + 12)
    gem_f, gem_g = fijn[kern].mean(0), grof[kern].mean(0)
    std_f, std_g = fijn[kern].std(0), grof[kern].std(0)
    land = (fijn - gem_f) * np.minimum(std_g / std_f * 1.35, 1.6) + gem_g * 1.06
    # Grote kleurvlakken volgen Blue Marble, fijne details komen uit Sentinel. Zo is er geen
    # zichtbare naad als de camera van de ene naar de andere uitsnede zakt.
    straal = round(0.35 / (o - w) * b)
    zacht = lambda k: vervaag(vervaag(k, straal, 0), straal, 1)
    gewicht = zacht(m[..., 0]) + 1e-3
    for i in range(3):
        verschil = (grof[..., i] * 1.06 - land[..., i]) * m[..., 0]
        land[..., i] += 0.75 * zacht(verschil) / gewicht
    zee = np.median(grof[(m[..., 0] < 0.01) & (grof[..., 2] > 90)], axis=0)
    helder = np.asarray(s2.convert("L").filter(ImageFilter.GaussianBlur(3)), np.float32)[..., None]
    water = zee + np.clip(helder - 43, 0, 45) * np.array([0.45, 0.6, 0.35])
    return Image.fromarray(np.clip(land * m + water * (1 - m), 0, 255).astype(np.uint8))


def wereld():
    """Landen met hun Nederlandse naam en de grenzen buiten het vak van Europa. Een apart bestand, dus grenzen.json blijft gelijk.

    Natural Earth heeft per land een eigen kijk op betwiste grenzen. Dit is de Nederlandse, waarin de Krim bij Oekraïne hoort.
    """
    landen = [(v.buffer(0), eig["NAME_NL"]) for v, eig in natural_earth("10m/cultural/ne_10m_admin_0_countries_nld")]
    europa_vak = box(-12, 36, 32, 66)
    boom = STRtree([v for v, _ in landen])
    lijnen = []
    for i, (v, _) in enumerate(landen):
        for j in boom.query(v, predicate="intersects"):
            if j <= i:
                continue
            deel = v.boundary.intersection(landen[j][0].boundary)
            stukken = [g for g in getattr(deel, "geoms", [deel]) if g.geom_type in ("LineString", "MultiLineString")]
            if not stukken:
                continue
            deel = unary_union(stukken)
            deel = (linemerge(deel) if deel.geom_type == "MultiLineString" else deel).difference(europa_vak).simplify(0.02)
            lijnen += [rond(d.coords, 2) for d in getattr(deel, "geoms", [deel]) if d.geom_type == "LineString" and d.length > 0.05]
    vlakken = {naam: ringen(v.simplify(0.015), klein=0.006) or ringen(v, klein=0) for v, naam in landen}
    vlakken = {naam: [[[round(x, 2), round(y, 2)] for x, y in r] for r in rr] for naam, rr in sorted(vlakken.items())}
    (UIT / "wereld.json").write_text(json.dumps({"grenzen": lijnen, "landen": vlakken}, separators=(",", ":"), ensure_ascii=False), encoding="utf-8")
    print(f"wereld.json: {len(vlakken)} landen, {len(lijnen)} grenslijnen, {(UIT / 'wereld.json').stat().st_size / 1e3:.0f} kB")


def main():
    UIT.mkdir(parents=True, exist_ok=True)
    with ThreadPoolExecutor(8) as pool:
        t_wereld = pool.submit(wms, GIBS, "BlueMarble_ShadedRelief_Bathymetry", WERELD)
        t_europa = pool.submit(wms, GIBS, "BlueMarble_ShadedRelief_Bathymetry", EUROPA)
        t_s2 = pool.submit(wms, EOX, "s2cloudless", NEDERLAND)
        t_regio = pool.submit(wms, EOX, "s2cloudless", REGIO)
        t_land = pool.submit(natural_earth, "10m/physical/ne_10m_land")
        t_grens = pool.submit(natural_earth, "10m/cultural/ne_10m_admin_0_boundary_lines_land")
        t_landen = pool.submit(natural_earth, "10m/cultural/ne_10m_admin_0_countries")
        t_cbs = pool.submit(haal, CBS)
        wereld, europa, s2 = t_wereld.result(), t_europa.result(), t_s2.result()
        land, landen, grens, cbs = t_land.result(), t_landen.result(), t_grens.result(), json.loads(t_cbs.result())

    provincies = [(f["properties"]["statnaam"], shape(f["geometry"]).buffer(0)) for f in cbs["features"]]
    nederland = unary_union([p.buffer(0.0003) for _, p in provincies])

    # Nederlandse kust uit CBS-data, zodat satellietbeeld en grenslijn exact samenvallen.
    # Andere landen lopen 1 km door tot onder Nederland, anders ontstaan kiertjes op de grens.
    vak = box(*NEDERLAND[:4])
    al_het_land = unary_union([v.buffer(0).intersection(vak) for v, _ in land if v.intersects(vak)])
    buren = unary_union([
        v.buffer(0).intersection(vak).buffer(0.012)
        for v, eig in landen if eig["ADM0_A3"] != "NLD" and v.intersects(vak)
    ]).intersection(al_het_land)
    landmasker = masker([buren, nederland], NEDERLAND).filter(ImageFilter.GaussianBlur(0.8))

    wereld.save(UIT / "wereld.jpg", quality=86)
    europa.save(UIT / "europa.jpg", quality=88)
    regiomasker = masker([v.buffer(0) for v, _ in land if v.intersects(box(*REGIO[:4]))], REGIO)
    verfijn(t_regio.result(), europa, regiomasker, REGIO).save(UIT / "regio.jpg", quality=86)
    verfijn(s2, europa, landmasker, NEDERLAND).save(UIT / "nederland.jpg", quality=88)

    europa_vak = box(-12, 36, 32, 66)
    lijnen = []
    for vorm, eig in grens:
        if "NLD" in (eig.get("ADM0_A3_L"), eig.get("ADM0_A3_R")) or not vorm.intersects(europa_vak):
            continue
        deel = vorm.intersection(europa_vak).simplify(0.004)
        for lijn in getattr(deel, "geoms", [deel]):
            if lijn.geom_type == "LineString" and lijn.length > 0.02:
                lijnen.append(rond(lijn.coords, 3))
    (UIT / "grenzen.json").write_text(json.dumps({
        # Zonder de havenhoofden van IJmuiden, die als dikke lijn een witte vlek geven.
        "nederland": ringen(nederland.difference(box(4.5, 52.44, 4.576, 52.48)).simplify(0.0008), klein=8e-4),
        "provincies": {naam: ringen(p.simplify(0.0012)) for naam, p in sorted(provincies)},
        "buitenland": lijnen,
    }, separators=(",", ":"), ensure_ascii=False))
    for bestand in sorted(UIT.iterdir()):
        print(f"{bestand.name}: {bestand.stat().st_size / 1e6:.1f} MB")


if __name__ == "__main__":
    if sys.argv[1:] != ["wereld"]:
        main()
    wereld()
