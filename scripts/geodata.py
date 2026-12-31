"""Haalt geodata voor één aflevering op en legt die vast in public/geo/<aflevering>/.

De render leest alleen die bestanden en vraagt nooit iets op bij een kaartserver.

    pip install -r requirements-kaart.txt
    python scripts/geodata.py luchtfoto  <aflevering> <id> --vak west,zuid,oost,noord [--laag 2016_ortho25] [--pixels 2048]
    python scripts/geodata.py satelliet  <aflevering> <id> --vak west,zuid,oost,noord   (scherper beeld van een plek in het buitenland)
    python scripts/geodata.py opname     <aflevering> <id> --vak west,zuid,oost,noord --scene S2C_49QEU_20261224_0_L2A [--zonder-zee]   (één gedateerde dag, voor een plek die zelf verandert)
    python scripts/geodata.py ruim       <aflevering> <id>   (een ruimer beeld om een opname heen, uit dezelfde opname. Een nieuwe opname krijgt dat vanzelf)
    python scripts/geodata.py gebouwen   <aflevering> <id> --vak west,zuid,oost,noord --adres "Parnassusweg 280, Amsterdam"
    python scripts/geodata.py gemeenten  <aflevering> <id> --namen "Oss,Raalte,Almelo"
    python scripts/geodata.py provincies <aflevering> <id> --namen "Drenthe,Overijssel"
    python scripts/geodata.py verbinding <aflevering> <id> --van 4.764,52.309 --naar=-0.454,51.470
    python scripts/geodata.py spoor      <aflevering> <id> --via "Den Haag Centraal,Leiden Centraal"
    python scripts/geodata.py lijn       <aflevering> <id> --foto <id van luchtfoto> --pixels "412,300 430,355 ..."
    python scripts/geodata.py zeeroute   <aflevering> <id> --via=-4.02,5.25;4.1,52.4 [--dicht suez]   (schematische vaarweg die alleen over water loopt)
    python scripts/geodata.py vlak       <aflevering> <id> --vak west,zuid,oost,noord --scene S2C_... --meet water|rivier|land|brand [--raak lon,lat]   (gemeten omtrek uit een gedateerde opname, met oppervlakte)
    python scripts/geodata.py geojson    <aflevering> <id> --bestand /pad/kaart.geojson --bron "..." [--naamveld name] [--grof 0.001]   (vlakken, lijnen of punten van een officiële bron)
    python scripts/geodata.py betwist    <aflevering> <id> --namen "W. Sahara"   (omtrek van een betwist gebied uit Natural Earth, --namen ? toont de lijst)
    python scripts/geodata.py bevingen   <aflevering> <id> --van 2026-01-01 --tot 2026-12-30 --kracht 5 [--vak ...]   (plekken uit de catalogus van de USGS)
    python scripts/geodata.py zoek       "Koninginnegracht 2 Den Haag"

Bronnen: luchtfoto's van Beeldmateriaal Nederland via PDOK, satellietbeeld uit 2016 van Sentinel-2 cloudless door EOX, gedateerde
opnamen van Copernicus Sentinel-2 via het open archief op AWS, gebouwen uit 3DBAG, gemeentegrenzen van
CBS en Kadaster, spoorlijnen van ProRail, aardbevingen van de USGS en betwiste gebieden van
Natural Earth (publiek domein). Alles is CC BY 4.0 of vrijer en vraagt geen
sleutel. Een zeeroute is berekend op onze eigen kaart en dus altijd schematisch.
"""
import argparse
import heapq
import io
import json
import math
import re
import urllib.parse
import urllib.request
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

import numpy as np
from PIL import Image, ImageChops, ImageDraw, ImageFilter

BASIS = Path(__file__).resolve().parent.parent
KOPPEN = {"User-Agent": "NederlandIn60Seconden/1.0 (geodata)"}
LUCHTFOTO = "https://service.pdok.nl/hwh/luchtfotorgb/wms/v1_0"
SENTINEL = "https://tiles.maps.eox.at/wms"
OPNAMES = "https://sentinel-cogs.s3.us-west-2.amazonaws.com/sentinel-s2-l2a-cogs"
SPOOR = "https://service.pdok.nl/prorail/spoorwegen/wfs/v1_0"
CBS = "https://service.pdok.nl/cbs/gebiedsindelingen/2025/wfs/v1_0"
BAG3D = "https://api.3dbag.nl/collections/pand/items"
BAG = "https://service.pdok.nl/lv/bag/wfs/v2_0"
ADRES = "https://api.pdok.nl/bzk/locatieserver/search/v3_1/free"


def haal(url: str, **vraag) -> bytes:
    if vraag:
        url += "?" + urllib.parse.urlencode(vraag)
    for poging in range(4):
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers=KOPPEN), timeout=60) as antwoord:
                return antwoord.read()
        except OSError as fout:
            if poging == 3:
                raise SystemExit(f"{urllib.parse.urlparse(url).netloc} is niet bereikbaar: {fout}")
    raise AssertionError


def wfs(basis: str, laag: str, **extra) -> list[dict]:
    return json.loads(haal(basis, service="WFS", version="2.0.0", request="GetFeature", typeName=laag, outputFormat="application/json", srsName="EPSG:4326", **extra))["features"]


def naar_rd(lon: float, lat: float) -> tuple[float, float]:
    """WGS84 naar Rijksdriehoek, benadering van Schreutelkamp en Strang van Hees (kleiner dan een meter)."""
    f, l = 0.36 * (lat - 52.15517440), 0.36 * (lon - 5.38720621)
    x = {(0, 1): 190094.945, (1, 1): -11832.228, (2, 1): -114.221, (0, 3): -32.391, (1, 0): -0.705, (3, 1): -2.340, (1, 3): -0.608, (0, 2): -0.008, (2, 3): 0.148}
    y = {(1, 0): 309056.544, (0, 2): 3638.893, (2, 0): 73.077, (1, 2): -157.984, (3, 0): 59.788, (0, 1): 0.433, (2, 2): -6.439, (1, 1): -0.032, (0, 4): 0.092, (1, 4): -0.054}
    return 155000 + sum(c * f**p * l**q for (p, q), c in x.items()), 463000 + sum(c * f**p * l**q for (p, q), c in y.items())


def naar_wgs(x, y):
    dx, dy = (np.asarray(x) - 155000) * 1e-5, (np.asarray(y) - 463000) * 1e-5
    f = {(0, 1): 3235.65389, (2, 0): -32.58297, (0, 2): -0.24750, (2, 1): -0.84978, (0, 3): -0.06550, (2, 2): -0.01709, (1, 0): -0.00738, (4, 0): 0.00530, (2, 3): -0.00039, (4, 1): 0.00033, (1, 1): -0.00012}
    l = {(1, 0): 5260.52916, (1, 1): 105.94684, (1, 2): 2.45656, (3, 0): -0.81885, (1, 3): 0.05594, (3, 1): -0.05607, (0, 1): 0.01199, (3, 2): -0.00256, (1, 4): 0.00128, (0, 2): 0.00022, (2, 0): -0.00022, (5, 0): 0.00026}
    return 5.38720621 + sum(c * dx**p * dy**q for (p, q), c in l.items()) / 3600, 52.15517440 + sum(c * dx**p * dy**q for (p, q), c in f.items()) / 3600


def bewaar(a, inhoud: dict):
    pad = BASIS / "public" / "geo" / a.aflevering / f"{a.id}.json"
    pad.parent.mkdir(parents=True, exist_ok=True)
    pad.write_text(json.dumps(inhoud, separators=(",", ":"), ensure_ascii=False), encoding="utf-8")
    print(f"{pad.relative_to(BASIS)}: {pad.stat().st_size / 1e3:.0f} kB")


def satelliet(a):
    """Een jaargemiddelde uit 2016 en dus nooit bewijs van wat er nu op die plek te zien is."""
    luchtfoto(a, SENTINEL, "s2cloudless", "Satellietbeeld buiten Nederland: Sentinel-2 cloudless 2016 door EOX, bevat bewerkte Copernicus-gegevens, CC BY 4.0, https://cloudless.eox.at")


def luchtfoto(a, dienst=LUCHTFOTO, laag=None, bron=None):
    w, z, o, n = a.vak
    verhouding = (n - z) / ((o - w) * math.cos(math.radians((n + z) / 2)))
    breed, hoog = (a.pixels, round(a.pixels * verhouding)) if verhouding <= 1 else (round(a.pixels / verhouding), a.pixels)
    delen = 2
    doek = Image.new("RGB", (breed, hoog))

    def tegel(ij):
        i, j = ij
        x0, x1, y0, y1 = breed * i // delen, breed * (i + 1) // delen, hoog * j // delen, hoog * (j + 1) // delen
        vak = (w + (o - w) * x0 / breed, n - (n - z) * y1 / hoog, w + (o - w) * x1 / breed, n - (n - z) * y0 / hoog)
        ruw = haal(dienst, service="WMS", version="1.1.1", request="GetMap", layers=laag or a.laag, styles="", srs="EPSG:4326", format="image/jpeg", width=x1 - x0, height=y1 - y0, bbox=",".join(map(str, vak)))
        return x0, y0, Image.open(io.BytesIO(ruw)).convert("RGB")

    with ThreadPoolExecutor(4) as pool:
        for x0, y0, beeld in pool.map(tegel, [(i, j) for i in range(delen) for j in range(delen)]):
            doek.paste(beeld, (x0, y0))
    # Buiten Nederland levert de dienst wit. Dat witte vlak, vanaf de rand gezien, wordt doorzichtig.
    klein = doek.resize((breed // 4, hoog // 4)).convert("L").point(lambda v: 255 if v > 250 else 0)
    rand = [(x, y) for x in range(0, klein.width, 8) for y in (0, klein.height - 1)] + [(x, y) for y in range(0, klein.height, 8) for x in (0, klein.width - 1)]
    for p in rand:
        if klein.getpixel(p) == 255:
            ImageDraw.floodfill(klein, p, 128)
    dekking = klein.point(lambda v: 0 if v == 128 else 255).resize(doek.size, Image.BILINEAR)
    if bron:
        # Diep water heeft hier een andere kleur dan de wereldkaart. Dat deel wordt doorzichtig, zodat er geen vlak in zee ligt.
        k = np.asarray(doek, np.float32)
        zee = (k[..., 2] > np.maximum(k[..., 0], k[..., 1]) + 6) & (k.mean(-1) < 62)
        masker = Image.fromarray(np.where(zee, 0, 255).astype(np.uint8)).filter(ImageFilter.MedianFilter(7)).filter(ImageFilter.GaussianBlur(a.pixels / 340))
        dekking = ImageChops.multiply(dekking, masker)
    doek.putalpha(dekking)
    pad = BASIS / "public" / "geo" / a.aflevering / f"{a.id}.webp"
    pad.parent.mkdir(parents=True, exist_ok=True)
    doek.save(pad, quality=84, method=4)
    bewaar(a, {"soort": "luchtfoto", "bestand": f"{a.id}.webp", "vak": a.vak, "bron": bron or f"Luchtfoto {re.sub('_.*', '', a.laag).replace('Actueel', 'meest recente opname')}: Beeldmateriaal Nederland via PDOK, CC BY 4.0, https://www.pdok.nl"})


def scenedelen(scene: str):
    delen = [(s, re.fullmatch(r"S2[ABCD]_(\d{1,2})([A-Z])([A-Z]{2})_(\d{4})(\d\d)(\d\d)_\d_L2A", s)) for s in scene.split(",")]
    if not all(m for _, m in delen):
        raise SystemExit("Geef --scene als naam van een L2A-opname, bijvoorbeeld S2C_49QEU_20261224_0_L2A. Zoek met https://earth-search.aws.element84.com/v1.")
    if len({m.groups()[3:] for _, m in delen}) > 1:
        raise SystemExit("Alle opnamen in --scene horen van dezelfde dag te zijn. Anders klopt de datum in beeld niet.")
    return delen


def lees_kanaal(delen, naam: str, vak, breed: int, hoog: int):
    """Eén kleur van een opname, uitgesneden op een vak. Buiten de opname staat nul."""
    import os
    import rasterio
    from rasterio.enums import Resampling
    from rasterio.vrt import WarpedVRT
    os.environ.setdefault("GDAL_DISABLE_READDIR_ON_OPEN", "EMPTY_DIR")
    vorm = rasterio.transform.from_bounds(*vak, breed, hoog)
    uit = np.zeros((hoog, breed), np.float32)
    # Ligt de plek op de rand van twee opnamen, dan vult de tweede alleen wat de eerste niet heeft.
    for scene, m in delen:
        zone, band, vierkant, jaar, maand, _ = m.groups()
        with rasterio.open(f"{OPNAMES}/{zone}/{band}/{vierkant}/{jaar}/{int(maand)}/{scene}/{naam}.tif") as r, WarpedVRT(r, crs="EPSG:4326", transform=vorm, width=breed, height=hoog, resampling=Resampling.cubic) as v:
            uit = np.where(uit > 0, uit, v.read(1).astype(np.float32))
    return uit


def kleurbeeld(delen, vak, breed: int, licht: float) -> Image.Image:
    w, z, o, n = vak
    hoog = round(breed * (n - z) / ((o - w) * math.cos(math.radians((n + z) / 2))))
    with ThreadPoolExecutor(3) as pool:
        k = np.stack(list(pool.map(lambda naam: lees_kanaal(delen, naam, vak, breed, hoog), ("B04", "B03", "B02"))), -1)
    return Image.fromarray((np.clip((k - 40) / licht, 0, 1) ** 0.52 * 255).astype(np.uint8))


def ruimste_vak(delen, vak):
    """Het grootste staande vak rond de plek dat helemaal door dezelfde opname gevuld is. Geeft None als er nauwelijks meer is dan het beeld zelf."""
    w, z, o, n = vak
    cos = math.cos(math.radians((n + z) / 2))
    half = 0.75
    zoek = ((w + o) / 2 - half / cos, (z + n) / 2 - half, (w + o) / 2 + half / cos, (z + n) / 2 + half)
    N = 600
    # Diep water kan in één kleur nul zijn. Een echt gat is in blauw én groen leeg en groter dan een spikkel.
    vol = np.maximum(lees_kanaal(delen, "B02", zoek, N, N), lees_kanaal(delen, "B03", zoek, N, N)) > 0
    vol = np.asarray(Image.fromarray(vol.astype(np.uint8) * 255).filter(ImageFilter.MedianFilter(5))) > 0
    leeg = np.pad(np.cumsum(np.cumsum(~vol, 0), 1), ((1, 0), (1, 0)))
    x, y = (lambda lon: (lon - zoek[0]) / (zoek[2] - zoek[0]) * N), (lambda lat: (zoek[3] - lat) / (zoek[3] - zoek[1]) * N)
    binnen = (x(w), y(n), x(o), y(z))
    for hoog in range(N, 0, -10):
        breed = hoog * 9 // 16
        plekken = [(abs(i + breed / 2 - N / 2) + abs(j + hoog / 2 - N / 2), i, j) for i in range(0, N - breed + 1, 5) for j in range(0, N - hoog + 1, 5)
                   if i <= binnen[0] and j <= binnen[1] and i + breed >= binnen[2] and j + hoog >= binnen[3]
                   and leeg[j + hoog, i + breed] - leeg[j, i + breed] - leeg[j + hoog, i] + leeg[j, i] == 0]
        if plekken:
            _, i, j = min(plekken)
            lon, lat = (lambda v: zoek[0] + v / N * (zoek[2] - zoek[0])), (lambda v: zoek[3] - v / N * (zoek[3] - zoek[1]))
            ruim = [round(v, 4) for v in (lon(i), lat(j + hoog), lon(i + breed), lat(j))]
            return ruim if (ruim[3] - ruim[1]) > 1.4 * (n - z) else None
    return None


def leg_ruim(a, delen, vak, licht: float) -> dict:
    """Legt om het beeld heen een ruimer beeld uit dezelfde opname. Zo houdt de camera bij het in- en uitzoomen langer echt satellietbeeld onder zich, zonder rand en zonder een andere dag."""
    ruim = ruimste_vak(delen, vak)
    if not ruim:
        print("Geen ruimer beeld, want de opname houdt hier op. De film lost het beeld op tijd op in de gewone kaart.")
        return {}
    bestand = f"{a.id}-ruim.webp"
    kleurbeeld(delen, ruim, 1600, licht).save(BASIS / "public" / "geo" / a.aflevering / bestand, quality=82, method=4)
    return {"ruim": {"bestand": bestand, "vak": ruim}}


def ruim(a):
    """Voegt het ruimere beeld toe aan een gedateerde opname die er al is. De opname zelf verandert niet."""
    pad = BASIS / "public" / "geo" / a.aflevering / f"{a.id}.json"
    d = json.loads(pad.read_text(encoding="utf-8"))
    scene = re.search(r"opname (\S+?),? https", d["bron"])
    if not scene:
        raise SystemExit("Dit beeld is geen gedateerde Sentinel-2-opname, dus er is geen ruimer beeld van dezelfde dag.")
    bewaar(a, {**d, **leg_ruim(a, scenedelen(scene[1]), d["vak"], a.licht)})


def opname(a):
    """Eén gedateerde Sentinel-2-opname, voor nieuws waarbij de plek zelf verandert. Twee dagen met dezelfde --licht zijn eerlijk te vergelijken."""
    delen = scenedelen(a.scene)
    jaar, maand, dag = delen[0][1].groups()[3:]
    doek = kleurbeeld(delen, a.vak, a.pixels, a.licht)
    hoog = doek.height
    if a.zonder_zee:
        # Alleen het grootste lichte vlak blijft over, met een lagune erin. Open zee en losse wolken worden doorzichtig, het vlak zelf verandert niet.
        from rasterio.features import rasterize, shapes
        from shapely.geometry import Polygon, shape
        licht = Image.fromarray(np.where(np.asarray(doek).max(-1) > 92, 255, 0).astype(np.uint8)).filter(ImageFilter.MedianFilter(5))
        grootst = max((shape(g) for g, v in shapes(np.asarray(licht)) if v == 255), key=lambda g: g.area)
        vlak = rasterize([Polygon(grootst.exterior).buffer(a.pixels / 150)], out_shape=(hoog, a.pixels), fill=0, default_value=255, dtype="uint8")
        dekking = Image.fromarray(vlak).filter(ImageFilter.GaussianBlur(a.pixels / 260))
        doek.putalpha(dekking)
    pad = BASIS / "public" / "geo" / a.aflevering / f"{a.id}.webp"
    pad.parent.mkdir(parents=True, exist_ok=True)
    doek.save(pad, quality=88, method=4)
    bewaar(a, {"soort": "luchtfoto", "bestand": f"{a.id}.webp", "vak": a.vak, "bron": f"Satellietbeeld {int(dag)}-{int(maand)}-{jaar}: bevat bewerkte Copernicus Sentinel-gegevens {jaar}, opname {a.scene}, https://dataspace.copernicus.eu", **({} if a.zonder_zee else leg_ruim(a, delen, a.vak, a.licht))})


def zoek_adres(tekst: str) -> list[dict]:
    return json.loads(haal(ADRES, q=tekst, rows=5, fl="weergavenaam,type,centroide_ll,adresseerbaarobject_id"))["response"]["docs"]


def gebouwen(a):
    import mapbox_earcut

    adres = next((d for d in zoek_adres(a.adres) if d.get("adresseerbaarobject_id")), None)
    if not adres:
        raise SystemExit(f"Adres niet gevonden: {a.adres}")
    filter_ = f"<Filter><PropertyIsEqualTo><PropertyName>identificatie</PropertyName><Literal>{adres['adresseerbaarobject_id']}</Literal></PropertyIsEqualTo></Filter>"
    hoofd = {f["properties"]["pandidentificatie"] for f in wfs(BAG, "bag:verblijfsobject", filter=filter_)}
    x0, y0 = naar_rd(a.vak[0], a.vak[1])
    x1, y1 = naar_rd(a.vak[2], a.vak[3])
    url = f"{BAG3D}?bbox={x0:.0f},{y0:.0f},{x1:.0f},{y1:.0f}&limit=100"
    panden, gezien = [], set()
    while url:
        d = json.loads(haal(url))
        schaal, schuif = np.array(d["metadata"]["transform"]["scale"]), np.array(d["metadata"]["transform"]["translate"])
        for f in d["features"]:
            if f["id"] in gezien:
                continue
            gezien.add(f["id"])
            punten = np.array(f["vertices"]) * schaal + schuif
            maaiveld = next((o["attributes"].get("b3_h_maaiveld") for o in f["CityObjects"].values() if o["type"] == "Building"), None) or 0
            lon, lat = naar_wgs(punten[:, 0], punten[:, 1])
            hoog = np.maximum(punten[:, 2] - maaiveld, 0)
            driehoeken = []
            for o in f["CityObjects"].values():
                for g in o.get("geometry", []):
                    if str(g["lod"]) != "2.2":
                        continue
                    for vlak in (v for schil in g["boundaries"] for v in schil):
                        ringen = [np.array(r) for r in vlak]
                        p = punten[ringen[0]]
                        normaal = np.sum(np.cross(p, np.roll(p, -1, 0)), 0)
                        lengte = np.linalg.norm(normaal)
                        if lengte < 1e-6 or normaal[2] / lengte < -0.9:
                            continue  # te klein, of de onderkant
                        normaal /= lengte
                        as1 = np.cross(normaal, [0, 0, 1.0] if abs(normaal[2]) < 0.9 else [1.0, 0, 0])
                        as1 /= np.linalg.norm(as1)
                        as2 = np.cross(normaal, as1)
                        alle = np.concatenate(ringen)
                        plat = np.stack([punten[alle] @ as1, punten[alle] @ as2], 1)
                        plat -= plat.mean(0)
                        einden = np.cumsum([len(r) for r in ringen]).astype(np.uint32)
                        drie = alle[mapbox_earcut.triangulate_float64(plat, einden)].reshape(-1, 3)
                        for t in drie:
                            n = np.cross(punten[t[1]] - punten[t[0]], punten[t[2]] - punten[t[0]])
                            driehoeken.append(t if n @ normaal >= 0 else t[::-1])
            if driehoeken:
                nummer = f["id"].split(".")[-1]
                panden.append({"id": nummer, "hoofd": nummer in hoofd,
                               "punten": [v for i in range(len(lon)) for v in (round(float(lon[i]), 7), round(float(lat[i]), 7), round(float(hoog[i]), 2))],
                               "driehoeken": np.array(driehoeken).flatten().tolist()})
        url = next((x["href"] for x in d["links"] if x["rel"] == "next"), None)
    if not any(p["hoofd"] for p in panden):
        raise SystemExit(f"Het gebouw op {adres['weergavenaam']} zit niet in de opgehaalde 3D-gebouwen.")
    print(f"{len(panden)} gebouwen, {sum(len(p['driehoeken']) for p in panden) // 3} driehoeken, hoofdgebouw {', '.join(p['id'] for p in panden if p['hoofd'])}, hoogte {max(max(p['punten'][2::3]) for p in panden if p['hoofd']):.0f} m")
    bewaar(a, {"soort": "gebouwen", "adres": adres["weergavenaam"], "panden": panden, "bron": "3D-gebouwen: 3DBAG van TU Delft en 3DGI, CC BY 4.0, https://3dbag.nl"})


def rond(ring, n=4):
    return [[round(x, n), round(y, n)] for x, y, *_ in ring]


def gemeenten(a):
    alle = {f["properties"]["statnaam"]: f["geometry"] for f in wfs(CBS, f"gebiedsindelingen:{a.wat[:-1] if a.wat == 'provincies' else 'gemeente'}_gegeneraliseerd")}
    uit = []
    for naam in a.namen.split(","):
        if naam not in alle:
            raise SystemExit(f"Onbekend gebied: {naam}")
        g = alle[naam]
        delen = [g["coordinates"]] if g["type"] == "Polygon" else g["coordinates"]
        ringen = [rond(d[0]) for d in delen]
        groot = np.array(max(ringen, key=len))
        x, y = groot[:, 0], groot[:, 1]
        k = x * np.roll(y, -1) - np.roll(x, -1) * y
        midden = [round(float(((x + np.roll(x, -1)) * k).sum() / (3 * k.sum())), 4), round(float(((y + np.roll(y, -1)) * k).sum() / (3 * k.sum())), 4)]
        uit.append({"naam": naam, "midden": midden, "ringen": ringen})
    bewaar(a, {"soort": "gebieden", "gebieden": uit, "bron": f"{'Provinciegrenzen' if a.wat == 'provincies' else 'Gemeentegrenzen'} 2025: CBS en Kadaster via PDOK, CC BY 4.0"})


def spoor(a):
    lijnen = [f["geometry"]["coordinates"] for f in wfs(SPOOR, "spoorwegen:trace", count=2000)]
    stations = {f["properties"]["naam"]: f["geometry"]["coordinates"][:2] for f in wfs(SPOOR, "spoorwegen:station", count=1000)}
    km = lambda p, q: math.hypot((p[0] - q[0]) * 68.3, (p[1] - q[1]) * 111.2)
    # Elk punt van elke lijn is een knoop. Uiteinden die vlak bij elkaar liggen zijn verbonden.
    knoop, buren = {}, {}
    sleutel = lambda p: (round(p[0], 5), round(p[1], 5))
    for lijn in lijnen:
        for p, q in zip(lijn, lijn[1:]):
            s, t = sleutel(p), sleutel(q)
            knoop[s], knoop[t] = p, q
            buren.setdefault(s, set()).add(t)
            buren.setdefault(t, set()).add(s)
    einden = [sleutel(p) for lijn in lijnen for p in (lijn[0], lijn[-1])]
    punten = np.array(list(knoop.values()))
    namen = list(knoop)
    for e in einden:
        d = np.hypot((punten[:, 0] - knoop[e][0]) * 68.3, (punten[:, 1] - knoop[e][1]) * 111.2)
        for i in np.flatnonzero(d < 0.06):
            if namen[i] != e:
                buren[e].add(namen[i])
                buren[namen[i]].add(e)
    dichtst = lambda p: namen[int(np.argmin(np.hypot((punten[:, 0] - p[0]) * 68.3, (punten[:, 1] - p[1]) * 111.2)))]
    route = []
    via = a.via.split(",")
    for v in via:
        if v not in stations:
            raise SystemExit(f"Onbekend station: {v}")
    for van, naar in zip(via, via[1:]):
        begin, doel = dichtst(stations[van]), dichtst(stations[naar])
        afstand, vorige, rij = {begin: 0.0}, {}, [(0.0, begin)]
        while rij:
            d, k = heapq.heappop(rij)
            if k == doel:
                break
            if d > afstand[k]:
                continue
            for b in buren[k]:
                nieuw = d + km(knoop[k], knoop[b])
                if nieuw < afstand.get(b, 1e9):
                    afstand[b], vorige[b] = nieuw, k
                    heapq.heappush(rij, (nieuw, b))
        if doel not in afstand:
            raise SystemExit(f"Geen spoor gevonden tussen {van} en {naar}.")
        stuk = [doel]
        while stuk[-1] != begin:
            stuk.append(vorige[stuk[-1]])
        route += [knoop[k] for k in reversed(stuk)][1 if route else 0:]
    print(f"{a.via}: {sum(km(p, q) for p, q in zip(route, route[1:])):.1f} km, {len(route)} punten")
    bewaar(a, {"soort": "route", "punten": rond(route, 5), "stations": {v: rond([stations[v]], 5)[0] for v in via}, "bron": "Spoorlijnen: ProRail via PDOK, CC BY 4.0"})


def verbinding(a):
    """Kortste lijn over de aardbol. Geeft aan welke plaatsen verbonden zijn, niet welke route is gevaren of gevlogen."""
    f = lambda p: np.array([math.cos(math.radians(p[1])) * math.cos(math.radians(p[0])), math.cos(math.radians(p[1])) * math.sin(math.radians(p[0])), math.sin(math.radians(p[1]))])
    p, q = f(a.van), f(a.naar)
    hoek = math.acos(float(np.clip(p @ q, -1, 1)))
    punten = []
    for t in np.linspace(0, 1, 60):
        v = (math.sin((1 - t) * hoek) * p + math.sin(t * hoek) * q) / math.sin(hoek)
        punten.append([math.degrees(math.atan2(v[1], v[0])), math.degrees(math.asin(v[2]))])
    bewaar(a, {"soort": "route", "punten": rond(punten, 5), "stations": {}, "bron": "Verbindingslijn: kortste lijn tussen beide plaatsen, geen werkelijke route"})


def lijn(a):
    """Volgt een oever of andere rand op een vastgelegde luchtfoto. De pixels lees je zelf af op die foto, dus de lijn ligt er in de video precies op."""
    foto = json.loads((BASIS / "public" / "geo" / a.aflevering / f"{a.foto}.json").read_text(encoding="utf-8"))
    breed, hoog = Image.open(BASIS / "public" / "geo" / a.aflevering / foto["bestand"]).size
    w, z, o, n = foto["vak"]
    p = np.array([[float(v) for v in deel.split(",")] for deel in a.pixels.split()])
    if a.vlak:
        p = np.vstack([p, p[:1]])
    for _ in range(3):
        # Hoeken afronden volgens Chaikin, de eindpunten blijven staan.
        q = np.empty((2 * (len(p) - 1), 2))
        q[0::2], q[1::2] = 0.75 * p[:-1] + 0.25 * p[1:], 0.25 * p[:-1] + 0.75 * p[1:]
        p = np.vstack([p[:1], q, p[-1:]])
    punten = [[w + x / breed * (o - w), n - y / hoog * (n - z)] for x, y in p]
    if a.vlak:
        km2 = vierkante_km(punten)
        print(f"{km2:.2f} km²")
        return bewaar(a, {"soort": "gebieden", "gebieden": [{"naam": a.id, "midden": rond([np.mean(punten, axis=0)], 5)[0], "ringen": [rond(punten[:-1], 5)], "km2": round(float(km2), 1)}], "bron": f"Omtrek afgelezen op: {foto['bron']}"})
    midden = punten[len(punten) // 2]
    bewaar(a, {"soort": "gebieden", "gebieden": [{"naam": a.id, "midden": rond([midden], 5)[0], "ringen": [rond(punten, 5)], "open": True}], "bron": f"Lijn afgelezen op: {foto['bron']}"})


# Nauwe doorgangen die op het raster dicht zouden lopen. Een kanaal kan dicht zijn, daarom staat elke doorgang apart.
DOORGANGEN = {
    "suez": [(32.6, 31.5), (32.31, 31.2), (32.35, 30.6), (32.56, 29.95), (32.6, 29.5)],
    "panama": [(-79.95, 9.6), (-79.9, 9.3), (-79.6, 9.0), (-79.5, 8.7)],
    "kiel": [(9.0, 53.95), (9.15, 53.89), (9.7, 54.3), (10.15, 54.4), (10.3, 54.6)],
    "gibraltar": [(-6.3, 35.92), (-5.6, 35.95), (-5.0, 36.0)],
    "bosporus": [(29.1, 41.4), (29.05, 41.1), (28.9, 40.85), (27.6, 40.75), (26.7, 40.4), (26.1, 40.0), (25.7, 39.9)],
    "sont": [(12.4, 56.4), (12.65, 56.0), (12.75, 55.6), (12.5, 55.2)],
    "malakka": [(100.3, 4.0), (101.5, 2.6), (103.4, 1.15), (104.2, 1.25), (104.8, 1.6)],
    "hormuz": [(55.6, 26.3), (56.4, 26.6), (56.8, 26.2), (57.2, 25.5)],
    "bab-el-mandeb": [(42.8, 13.6), (43.3, 12.7), (43.6, 12.2), (44.5, 12.0)],
    "dover": [(2.5, 51.7), (1.5, 51.05), (0.6, 50.6)],
}


def zeeroute(a):
    """Zoekt de kortste weg over water op de landvormen van onze eigen kaart. Dit is een aanname over de weg, nooit een gevaren route."""
    from rasterio.features import rasterize
    from rasterio.transform import from_origin
    from scipy import ndimage
    from scipy.sparse import coo_matrix
    from scipy.sparse.csgraph import dijkstra
    from shapely.geometry import LineString, Polygon
    atlas = json.loads((BASIS / "public" / "kaart" / "atlas.json").read_text(encoding="utf-8"))
    S, VAK = atlas["schaal"], 0.1
    bx, by = 3600, 1700
    vorm = from_origin(-180, 85, VAK, VAK)
    ringen = [np.cumsum(np.array(r, np.float64).reshape(-1, 2), 0) / S for land in atlas["fijn"]["vlak"].values() for r in land]
    land = rasterize([(Polygon(r), 1) for r in ringen if len(r) > 3], out_shape=(by, bx), transform=vorm, all_touched=True, dtype="uint8") > 0
    dicht = set(a.dicht.split(",")) if a.dicht else set()
    if dicht - set(DOORGANGEN):
        raise SystemExit(f"Onbekende doorgang. Kies uit {', '.join(DOORGANGEN)}.")
    open_ = rasterize([(LineString(l), 1) for n, l in DOORGANGEN.items() if n not in dicht], out_shape=(by, bx), transform=vorm, all_touched=True, dtype="uint8") > 0
    toe = rasterize([(LineString(DOORGANGEN[n]).buffer(0.25), 1) for n in dicht], out_shape=(by, bx), transform=vorm, all_touched=True, dtype="uint8") > 0 if dicht else np.zeros_like(land)
    # De poolzee ligt het grootste deel van het jaar vol ijs. Alleen rond Noorwegen en de Barentszzee mag de lijn hoger.
    B, L = np.meshgrid(85 - (np.arange(by) + 0.5) * VAK, -180 + (np.arange(bx) + 0.5) * VAK, indexing="ij")
    ijs = ((B > 66.5) & ~((L > -10) & (L < 45) & (B < 74)) | (B < -62)) & (not a.poolzee)
    water = (~land | open_) & ~toe & ~ijs
    # Vlak langs de kust varen kost meer, zodat de lijn op een telefoon zichtbaar over zee loopt. Een doorgang houdt zijn gewone prijs.
    ver = ndimage.distance_transform_edt(~land)
    prijs = np.where(open_, 1.0, 1 + 1.6 * np.clip(1 - ver / a.ruim, 0, 1))
    nr = np.arange(by * bx).reshape(by, bx)
    lat = np.radians(85 - (np.arange(by) + 0.5) * VAK)
    rij, kol, w = [], [], []
    for dy, dx in [(0, 1), (1, 0), (1, 1), (1, -1), (1, 2), (1, -2), (2, 1), (2, -1)]:
        boven, onder = slice(0, by - dy), slice(dy, by)
        t = np.roll(water, -dx, 1)[onder]
        goed = water[boven] & t
        if abs(dx) == 2 or dy == 2:
            # Een paardensprong mag niet over een hoek van het land heen.
            for ty, tx in ((dy // 2, dx // 2 if abs(dx) == 2 else 0), (dy - dy // 2, dx - (dx // 2 if abs(dx) == 2 else 0))):
                goed &= np.roll(water, -tx, 1)[ty:ty + by - dy]
        km = np.hypot(dy * 11.12, dx * 11.12 * np.cos(lat[boven]))[:, None] * (prijs[boven] + np.roll(prijs, -dx, 1)[onder]) / 2
        rij.append(nr[boven][goed]); kol.append(np.roll(nr, -dx, 1)[onder][goed]); w.append(km[goed])
    net = coo_matrix((np.concatenate(w), (np.concatenate(rij), np.concatenate(kol))), shape=(by * bx, by * bx)).tocsr()

    def cel(p):
        x, y = int((p[0] + 180) / VAK) % bx, int((85 - p[1]) / VAK)
        h = 25
        ys, xs = np.mgrid[max(0, y - h):min(by, y + h), x - h:x + h]
        d = np.where(water[ys, xs % bx], np.hypot(ys - y, (xs - x) * math.cos(math.radians(p[1]))), 1e9)
        k = np.unravel_index(np.argmin(d), d.shape)
        if d[k] > 1e8:
            raise SystemExit(f"Er ligt geen zee binnen 2,5 graden van {p}.")
        return int(nr[ys[k], xs[k] % bx])
    via = [[float(v) for v in deel.split(",")] for deel in a.via.split(";")]
    cellen = [cel(p) for p in via]
    route = []
    for van, naar in zip(cellen, cellen[1:]):
        d, voor = dijkstra(net, directed=False, indices=van, return_predecessors=True)
        if not np.isfinite(d[naar]):
            raise SystemExit("Tussen deze plekken is geen weg over zee.")
        stuk = [naar]
        while stuk[-1] != van:
            stuk.append(int(voor[stuk[-1]]))
        route += stuk[::-1][1 if route else 0:]
    p = np.array([[-180 + (c % bx + 0.5) * VAK, 85 - (c // bx + 0.5) * VAK] for c in route])
    p[:, 0] = np.degrees(np.unwrap(np.radians(p[:, 0])))

    def vrij(q, r):
        n = max(2, int(np.hypot(*(r - q)) / VAK * 2.5))
        s = q + (r - q) * np.linspace(0, 1, n)[:, None]
        y, x = ((85 - s[:, 1]) / VAK).astype(int), np.floor((s[:, 0] + 180) / VAK).astype(int) % bx
        return water[y, x].all() and (open_[y, x] | (ver[y, x] >= min(a.ruim * 0.6, ver[y[0], x[0]], ver[y[-1], x[-1]]))).all()
    # Trek het touw strak: sla punten over zolang de rechte lijn over ruim water blijft. Daarna de hoeken licht afronden.
    vast = {i for c in cellen for i, r in enumerate(route) if r == c}
    recht, i = [0], 0
    while i < len(p) - 1:
        grens = min([v for v in vast if v > i] + [len(p) - 1])
        k = next((k for k in range(min(grens, i + 260), i, -1) if vrij(p[i], p[k])), i + 1)
        recht.append(k); i = k
    q = p[recht]
    for _ in range(3):
        r = np.empty((2 * (len(q) - 1), 2))
        r[0::2], r[1::2] = 0.8 * q[:-1] + 0.2 * q[1:], 0.2 * q[:-1] + 0.8 * q[1:]
        r = np.vstack([q[:1], r, q[-1:]])
        y, x = ((85 - r[:, 1]) / VAK).astype(int), np.floor((r[:, 0] + 180) / VAK).astype(int) % bx
        if not water[y, x].all():
            break
        q = r
    q[:, 0] = (q[:, 0] + 180) % 360 - 180
    lengte = sum(math.hypot(((v[0] - u[0] + 180) % 360 - 180) * 111.2 * math.cos(math.radians((u[1] + v[1]) / 2)), (v[1] - u[1]) * 111.2) for u, v in zip(q, q[1:]))
    print(f"{lengte:.0f} km over zee, {len(q)} punten")
    bewaar(a, {"soort": "route", "punten": rond(q, 3), "stations": {}, "over": "zee", "km": round(lengte), "bron": f"Zeeroute: door ons berekend als kortste weg over water op Natural Earth, schematisch en geen gevaren route{', ' + a.dicht + ' dicht' if a.dicht else ''}"})


def omtrek(masker, vorm, grof, minst):
    """Vlakken uit een masker, zonder ruis en zonder kleine gaten."""
    from rasterio.features import shapes
    from shapely.geometry import shape
    uit = []
    for g, v in shapes(masker.astype(np.uint8), transform=vorm):
        if v:
            s = shape(g).simplify(grof)
            if not s.is_empty:
                uit.append(s if s.geom_type == "Polygon" else max(s.geoms, key=lambda x: x.area))
    uit.sort(key=lambda s: -s.area)
    return [s for s in uit if s.area >= uit[0].area * minst][:40] if uit else []


def vierkante_km(ring):
    k = np.radians(np.array(ring))
    return abs(np.sum((np.roll(k[:, 0], -1) - k[:, 0]) * (2 + np.sin(k[:, 1]) + np.sin(np.roll(k[:, 1], -1)))) * 6371**2 / 2)


def vlak(a):
    """Meet water, land of verbrand gebied op een gedateerde opname en legt de omtrek vast. De maat komt dus uit het beeld zelf en niet uit een schatting."""
    import os
    import rasterio
    from rasterio.enums import Resampling
    from rasterio.vrt import WarpedVRT
    from scipy import ndimage
    os.environ.setdefault("GDAL_DISABLE_READDIR_ON_OPEN", "EMPTY_DIR")
    w, z, o, n = a.vak
    hoog = round(a.pixels * (n - z) / ((o - w) * math.cos(math.radians((n + z) / 2))))
    vorm = rasterio.transform.from_bounds(w, z, o, n, a.pixels, hoog)
    # Bruin water met veel slib kaatst nabij-infrarood terug en valt met B08 weg. Kortegolf-infrarood (B11) neemt ook dat water op.
    banden = {"water": ("B03", "B08"), "rivier": ("B03", "B11"), "land": ("B03", "B08"), "brand": ("B08", "B12")}[a.meet]
    som = np.zeros((hoog, a.pixels), np.float32)
    gezien = np.zeros((hoog, a.pixels), bool)
    data = []
    for scene in a.scene.split(","):
        m = re.fullmatch(r"S2[ABCD]_(\d{1,2})([A-Z])([A-Z]{2})_(\d{4})(\d\d)(\d\d)_\d_L2A", scene)
        if not m:
            raise SystemExit("Geef --scene als naam van een L2A-opname.")
        zone, band, vierkant, jaar, maand, dag = m.groups()
        data.append((int(jaar), int(maand), int(dag)))
        def kanaal(naam):
            with rasterio.open(f"{OPNAMES}/{zone}/{band}/{vierkant}/{jaar}/{int(maand)}/{scene}/{naam}.tif") as r, WarpedVRT(r, crs="EPSG:4326", transform=vorm, width=a.pixels, height=hoog, resampling=Resampling.average) as v:
                return v.read(1).astype(np.float32)
        with ThreadPoolExecutor(2) as pool:
            p, q = pool.map(kanaal, banden)
        nieuw = (p > 0) & ~gezien
        som[nieuw] = ((p - q) / np.maximum(p + q, 1))[nieuw]
        gezien |= nieuw
    # NDWI boven de drempel is water. Bij brand is het de NBR: lage waarden zijn verbrand.
    masker = {"water": som > a.drempel, "rivier": som > a.drempel, "land": som <= a.drempel, "brand": som < a.drempel}[a.meet] & gezien
    masker = ndimage.binary_opening(ndimage.median_filter(masker.astype(np.uint8), 5) > 0, iterations=1)
    if a.raak:
        delen, _ = ndimage.label(masker, np.ones((3, 3)))
        x, y = int((a.raak[0] - w) / (o - w) * a.pixels), int((n - a.raak[1]) / (n - z) * hoog)
        buurt = delen[max(0, y - 12):y + 12, max(0, x - 12):x + 12]
        if not buurt.any():
            raise SystemExit(f"Rond {a.raak} is geen {a.meet} gemeten.")
        masker = delen == np.bincount(buurt[buurt > 0]).argmax()
    cel = (o - w) / a.pixels * 111.32 * math.cos(math.radians((n + z) / 2)) * (n - z) / hoog * 110.57
    km2 = float(masker.sum() * cel)
    vormen = omtrek(masker, vorm, (o - w) / a.pixels * a.glad, a.minst)
    if not vormen:
        raise SystemExit("Er is niets gemeten. Kijk naar de drempel.")
    ringen = [rond(r.coords[:-1], 5) for v in vormen for r in (v.exterior, *[g for g in v.interiors if vierkante_km(np.array(g.coords)) > km2 * 0.004])]
    datum = min(data)
    if a.lijn:
        # De buitenste rand aan één kant, gemeten per kolom of rij. Voor een kust of oever die verschuift.
        lw, lz, lo, ln = a.lijn
        x0, x1, y0, y1 = int((lw - w) / (o - w) * a.pixels), int((lo - w) / (o - w) * a.pixels), int((n - ln) / (n - z) * hoog), int((n - lz) / (n - z) * hoog)
        deel = masker[y0:y1, x0:x1]
        staand = a.kant in ("west", "oost")
        deel = deel if staand else deel.T
        rijen = [(i, (r.argmax() if a.kant in ("west", "noord") else len(r) - 1 - r[::-1].argmax())) for i, r in enumerate(deel) if r.any()]
        if len(rijen) < len(deel) * 0.7:
            raise SystemExit("De rand is te vaak onderbroken om er een lijn van te maken.")
        plek = ndimage.median_filter(np.array([v for _, v in rijen], float), 15)
        paren = [((x0 + q, y0 + i) if staand else (x0 + i, y0 + q)) for (i, _), q in list(zip(rijen, plek))[::max(1, len(rijen) // 90)]]
        punten = rond([(w + (x + 0.5) / a.pixels * (o - w), n - (y + 0.5) / hoog * (n - z)) for x, y in paren], 5)
        bewaar(a, {"soort": "gebieden", "gebieden": [{"naam": a.id, "midden": punten[len(punten) // 2], "ringen": [punten], "open": True}], "bron": f"Oever door ons gemeten op Sentinel-2 van {datum[2]}-{datum[1]}-{datum[0]}: bevat bewerkte Copernicus Sentinel-gegevens {datum[0]}, opname {a.scene}, https://dataspace.copernicus.eu"})
        return
    print(f"{datum[2]}-{datum[1]}-{datum[0]}: {km2:.1f} km² {'water' if a.meet == 'rivier' else a.meet}, {len(ringen)} ringen, {sum(map(len, ringen))} punten")
    groot = vormen[0].representative_point()
    bewaar(a, {"soort": "gebieden", "gebieden": [{"naam": a.id, "midden": [round(groot.x, 4), round(groot.y, 4)], "ringen": ringen, "km2": round(km2, 1)}],
               "bron": f"{'Water' if a.meet == 'rivier' else a.meet.capitalize()} door ons gemeten op Sentinel-2 van {datum[2]}-{datum[1]}-{datum[0]}: bevat bewerkte Copernicus Sentinel-gegevens {datum[0]}, opname {a.scene}, https://dataspace.copernicus.eu"})


def geojson(a):
    from shapely.geometry import shape
    d = json.loads(Path(a.bestand).read_text(encoding="utf-8"))
    rij = d["features"] if d["type"] == "FeatureCollection" else [d]
    if a.namen:
        rij = [f for f in rij if str(f["properties"].get(a.naamveld)) in a.namen.split(",")]
    if not rij:
        raise SystemExit("Er staat niets in dit bestand dat past.")
    soort = rij[0]["geometry"]["type"]
    if soort == "Point":
        return bewaar(a, {"soort": "punten", "punten": rond([f["geometry"]["coordinates"] for f in rij], 4), "bron": a.bron})
    if "LineString" in soort:
        lijnen = [l for f in rij for l in ([f["geometry"]["coordinates"]] if f["geometry"]["type"] == "LineString" else f["geometry"]["coordinates"])]
        return bewaar(a, {"soort": "route", "punten": rond(shape({"type": "LineString", "coordinates": max(lijnen, key=len)}).simplify(a.grof).coords, 5), "stations": {}, "bron": a.bron})
    uit = []
    for f in rij:
        s = shape(f["geometry"]).simplify(a.grof)
        delen = sorted(s.geoms if hasattr(s, "geoms") else [s], key=lambda x: -x.area)
        delen = [x for x in delen if x.area > delen[0].area * a.minst]
        m = delen[0].representative_point()
        uit.append({"naam": str(f["properties"].get(a.naamveld, a.id)), "midden": [round(m.x, 4), round(m.y, 4)], "ringen": [rond(r.coords[:-1], 5) for x in delen for r in (x.exterior, *x.interiors)]})
    bewaar(a, {"soort": "gebieden", "gebieden": uit, "bron": a.bron})


def betwist(a):
    """Een omtrek zegt nog niet wie er gelijk heeft. Zoek de partijen en de peildatum altijd zelf na bij een nieuwsbron."""
    import zipfile
    import shapefile
    from shapely.geometry import shape
    from shapely.ops import unary_union
    ruw = zipfile.ZipFile(io.BytesIO(haal("https://naciscdn.org/naturalearth/10m/cultural/ne_10m_admin_0_disputed_areas.zip")))
    r = shapefile.Reader(encoding="utf-8", **{e: io.BytesIO(ruw.read(f"ne_10m_admin_0_disputed_areas.{e}")) for e in ("shp", "dbf", "shx")})
    rij = [(x.record.as_dict(), x.shape) for x in r.iterShapeRecords()]
    if a.namen == "?":
        return print("\n".join(sorted({f"{d['BRK_NAME']}: {d['NOTE_BRK']}" for d, _ in rij})))
    uit = []
    for naam in a.namen.split(","):
        delen = [shape(s.__geo_interface__) for d, s in rij if d["BRK_NAME"] == naam]
        if not delen:
            raise SystemExit(f"{naam} staat niet in de lijst. Kijk met --namen ?")
        s = unary_union([d.buffer(0.002) for d in delen])
        # Losse rotsen zijn op de kaart niet te zien. De omtrek om de groep wijst hem aan en is geen grens in zee.
        s = s.convex_hull.buffer(0.12).simplify(a.grof) if a.groep else s.simplify(a.grof)
        vlakken = sorted(getattr(s, "geoms", [s]), key=lambda x: -x.area)
        m = vlakken[0].representative_point()
        uit.append({"naam": naam, "midden": [round(m.x, 4), round(m.y, 4)], "ringen": [rond(v.exterior.coords[:-1]) for v in vlakken if v.area > vlakken[0].area * 0.001]})
    bewaar(a, {"soort": "gebieden", "gebieden": uit, "bron": "Omtrek betwist gebied: Natural Earth, publiek domein, https://www.naturalearthdata.com"})


def bevingen(a):
    vraag = {"format": "geojson", "starttime": a.van, "endtime": a.tot, "minmagnitude": a.kracht, "orderby": "time-asc", "limit": 20000}
    if a.vak:
        vraag |= dict(zip(("minlongitude", "minlatitude", "maxlongitude", "maxlatitude"), a.vak))
    rij = json.loads(haal("https://earthquake.usgs.gov/fdsnws/event/1/query", **vraag))["features"]
    print(f"{len(rij)} aardbevingen, de zwaarste {max(f['properties']['mag'] for f in rij)}")
    bewaar(a, {"soort": "punten", "punten": rond([f["geometry"]["coordinates"] for f in rij], 3), "kracht": [round(f["properties"]["mag"], 1) for f in rij], "bron": f"Aardbevingen van {a.van} tot {a.tot}, magnitude {a.kracht:g} en hoger: USGS Earthquake Catalog, publiek domein, https://earthquake.usgs.gov"})


def main():
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    s = p.add_subparsers(dest="wat", required=True)
    vak = lambda t: [float(x) for x in t.split(",")]
    for naam, doe in (("luchtfoto", luchtfoto), ("satelliet", satelliet), ("opname", opname), ("ruim", ruim), ("gebouwen", gebouwen), ("gemeenten", gemeenten), ("provincies", gemeenten), ("spoor", spoor), ("verbinding", verbinding), ("lijn", lijn), ("zeeroute", zeeroute), ("vlak", vlak), ("geojson", geojson), ("bevingen", bevingen), ("betwist", betwist)):
        o = s.add_parser(naam)
        o.set_defaults(doe=doe)
        o.add_argument("aflevering")
        o.add_argument("id")
        if naam in ("luchtfoto", "satelliet", "opname", "gebouwen"):
            o.add_argument("--vak", type=vak, required=True)
        if naam == "luchtfoto":
            o.add_argument("--laag", default="Actueel_orthoHR")
        if naam in ("luchtfoto", "satelliet", "opname"):
            o.add_argument("--pixels", type=int, default=2048)
        if naam == "opname":
            o.add_argument("--scene", required=True, help="een of meer opnamen van dezelfde dag, met komma's")
            o.add_argument("--licht", type=float, default=5960, help="helderheid die wit wordt, houd hem gelijk bij twee dagen die je vergelijkt")
            o.add_argument("--zonder-zee", action="store_true", help="open zee wordt doorzichtig, voor een eiland of rif")
        if naam == "ruim":
            o.add_argument("--licht", type=float, default=5960, help="dezelfde helderheid als bij de opname zelf")
        if naam == "gebouwen":
            o.add_argument("--adres", required=True)
        if naam in ("gemeenten", "provincies"):
            o.add_argument("--namen", required=True)
        if naam == "spoor":
            o.add_argument("--via", required=True)
        if naam == "lijn":
            o.add_argument("--foto", required=True)
            o.add_argument("--pixels", required=True)
            o.add_argument("--vlak", action="store_true", help="sluit de lijn tot een vlak en meet de oppervlakte")
        if naam == "zeeroute":
            o.add_argument("--via", required=True, help="lon,lat;lon,lat;... van vertrek naar aankomst, met tussenpunten als de weg bekend is")
            o.add_argument("--dicht", default="", help=f"doorgangen die dicht zijn, uit {', '.join(DOORGANGEN)}")
            o.add_argument("--poolzee", action="store_true", help="ook door het poolijs, alleen als het nieuws daarover gaat")
            o.add_argument("--ruim", type=float, default=9, help="zoveel vakken van 0,1 graad blijft de lijn liefst van de kust")
        if naam == "vlak":
            o.add_argument("--vak", type=vak, required=True)
            o.add_argument("--scene", required=True, help="een of meer opnamen van dezelfde dag, met komma's")
            o.add_argument("--meet", choices=("water", "rivier", "land", "brand"), required=True)
            o.add_argument("--drempel", type=float, default=0.0)
            o.add_argument("--raak", type=vak, help="alleen het vlak dat bij deze plek hoort")
            o.add_argument("--pixels", type=int, default=1200)
            o.add_argument("--lijn", type=vak, help="bewaar alleen de rand binnen dit vak als open lijn")
            o.add_argument("--kant", choices=("noord", "oost", "zuid", "west"), default="noord", help="welke buitenrand --lijn volgt")
            o.add_argument("--glad", type=float, default=1.2)
            o.add_argument("--minst", type=float, default=0.01, help="kleinste deel ten opzichte van het grootste")
        if naam == "geojson":
            o.add_argument("--bestand", required=True)
            o.add_argument("--bron", required=True)
            o.add_argument("--naamveld", default="name")
            o.add_argument("--namen")
            o.add_argument("--grof", type=float, default=0.001)
            o.add_argument("--minst", type=float, default=0.002)
        if naam == "betwist":
            o.add_argument("--namen", required=True)
            o.add_argument("--groep", action="store_true", help="één omtrek om een groep eilanden heen, geen grens in zee")
            o.add_argument("--grof", type=float, default=0.004)
        if naam == "bevingen":
            o.add_argument("--van", required=True)
            o.add_argument("--tot", required=True)
            o.add_argument("--kracht", type=float, default=5)
            o.add_argument("--vak", type=vak)
        if naam == "verbinding":
            o.add_argument("--van", type=vak, required=True)
            o.add_argument("--naar", type=vak, required=True)
    o = s.add_parser("zoek")
    o.add_argument("tekst")
    o.set_defaults(doe=lambda a: [print(d["type"], d["weergavenaam"], d["centroide_ll"]) for d in zoek_adres(a.tekst)])
    a = p.parse_args()
    a.doe(a)


if __name__ == "__main__":
    main()
