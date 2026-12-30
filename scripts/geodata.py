"""Haalt geodata voor één aflevering op en legt die vast in public/geo/<aflevering>/.

De render leest alleen die bestanden en vraagt nooit iets op bij een kaartserver.

    pip install -r requirements-kaart.txt
    python scripts/geodata.py luchtfoto  <aflevering> <id> --vak west,zuid,oost,noord [--laag 2016_ortho25] [--pixels 2048]
    python scripts/geodata.py satelliet  <aflevering> <id> --vak west,zuid,oost,noord   (scherper beeld van een plek in het buitenland)
    python scripts/geodata.py opname     <aflevering> <id> --vak west,zuid,oost,noord --scene S2C_49QEU_20261224_0_L2A [--zonder-zee]   (één gedateerde dag, voor een plek die zelf verandert)
    python scripts/geodata.py gebouwen   <aflevering> <id> --vak west,zuid,oost,noord --adres "Parnassusweg 280, Amsterdam"
    python scripts/geodata.py gemeenten  <aflevering> <id> --namen "Oss,Raalte,Almelo"
    python scripts/geodata.py provincies <aflevering> <id> --namen "Drenthe,Overijssel"
    python scripts/geodata.py verbinding <aflevering> <id> --van 4.764,52.309 --naar=-0.454,51.470
    python scripts/geodata.py spoor      <aflevering> <id> --via "Den Haag Centraal,Leiden Centraal"
    python scripts/geodata.py lijn       <aflevering> <id> --foto <id van luchtfoto> --pixels "412,300 430,355 ..."
    python scripts/geodata.py zoek       "Koninginnegracht 2 Den Haag"

Bronnen: luchtfoto's van Beeldmateriaal Nederland via PDOK, satellietbeeld uit 2016 van Sentinel-2 cloudless door EOX, gedateerde
opnamen van Copernicus Sentinel-2 via het open archief op AWS, gebouwen uit 3DBAG, gemeentegrenzen van
CBS en Kadaster, spoorlijnen van ProRail. Alles is CC BY 4.0 of vrijer en vraagt geen sleutel.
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


def opname(a):
    """Eén gedateerde Sentinel-2-opname, voor nieuws waarbij de plek zelf verandert. Twee dagen met dezelfde --licht zijn eerlijk te vergelijken."""
    import os
    import rasterio
    from rasterio.enums import Resampling
    from rasterio.vrt import WarpedVRT
    os.environ.setdefault("GDAL_DISABLE_READDIR_ON_OPEN", "EMPTY_DIR")
    w, z, o, n = a.vak
    m = re.fullmatch(r"S2[ABCD]_(\d{1,2})([A-Z])([A-Z]{2})_(\d{4})(\d\d)(\d\d)_\d_L2A", a.scene)
    if not m:
        raise SystemExit("Geef --scene als naam van een L2A-opname, bijvoorbeeld S2C_49QEU_20261224_0_L2A. Zoek met https://earth-search.aws.element84.com/v1.")
    zone, band, vierkant, jaar, maand, dag = m.groups()
    basis = f"{OPNAMES}/{zone}/{band}/{vierkant}/{jaar}/{int(maand)}/{a.scene}"
    hoog = round(a.pixels * (n - z) / ((o - w) * math.cos(math.radians((n + z) / 2))))
    vorm = rasterio.transform.from_bounds(w, z, o, n, a.pixels, hoog)

    def kanaal(naam):
        with rasterio.open(f"{basis}/{naam}.tif") as r, WarpedVRT(r, crs="EPSG:4326", transform=vorm, width=a.pixels, height=hoog, resampling=Resampling.cubic) as v:
            return v.read(1).astype(np.float32)

    with ThreadPoolExecutor(3) as pool:
        k = np.stack(list(pool.map(kanaal, ("B04", "B03", "B02"))), -1)
    doek = Image.fromarray((np.clip((k - 40) / a.licht, 0, 1) ** 0.52 * 255).astype(np.uint8))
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
    bewaar(a, {"soort": "luchtfoto", "bestand": f"{a.id}.webp", "vak": a.vak, "bron": f"Satellietbeeld {int(dag)}-{int(maand)}-{jaar}: bevat bewerkte Copernicus Sentinel-gegevens {jaar}, opname {a.scene}, https://dataspace.copernicus.eu"})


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
    for _ in range(3):
        # Hoeken afronden volgens Chaikin, de eindpunten blijven staan.
        q = np.empty((2 * (len(p) - 1), 2))
        q[0::2], q[1::2] = 0.75 * p[:-1] + 0.25 * p[1:], 0.25 * p[:-1] + 0.75 * p[1:]
        p = np.vstack([p[:1], q, p[-1:]])
    punten = [[w + x / breed * (o - w), n - y / hoog * (n - z)] for x, y in p]
    midden = punten[len(punten) // 2]
    bewaar(a, {"soort": "gebieden", "gebieden": [{"naam": a.id, "midden": rond([midden], 5)[0], "ringen": [rond(punten, 5)], "open": True}], "bron": f"Lijn afgelezen op: {foto['bron']}"})


def main():
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    s = p.add_subparsers(dest="wat", required=True)
    vak = lambda t: [float(x) for x in t.split(",")]
    for naam, doe in (("luchtfoto", luchtfoto), ("satelliet", satelliet), ("opname", opname), ("gebouwen", gebouwen), ("gemeenten", gemeenten), ("provincies", gemeenten), ("spoor", spoor), ("verbinding", verbinding), ("lijn", lijn)):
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
            o.add_argument("--scene", required=True)
            o.add_argument("--licht", type=float, default=5960, help="helderheid die wit wordt, houd hem gelijk bij twee dagen die je vergelijkt")
            o.add_argument("--zonder-zee", action="store_true", help="open zee wordt doorzichtig, voor een eiland of rif")
        if naam == "gebouwen":
            o.add_argument("--adres", required=True)
        if naam in ("gemeenten", "provincies"):
            o.add_argument("--namen", required=True)
        if naam == "spoor":
            o.add_argument("--via", required=True)
        if naam == "lijn":
            o.add_argument("--foto", required=True)
            o.add_argument("--pixels", required=True)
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
