"""Maakt het lichte 3D-gebied van een stad voor src/atelier/b3/stad.ts uit open kaartdata.

  python3 scripts/atelierstad.py <map met parquet uit Overture> <dem1.tif,dem2.tif> public/atelier/caracas-b3

Gebouwen, wegen, landingsbanen en terreinen: Overture Maps, uitgave 2026-12-16 (ODbL, met OpenStreetMap, Microsoft en Google Open Buildings).
Hoogte van het land: Copernicus DEM GLO-30. Groen betekent hier alleen: hoger gelegen land zonder bebouwing binnen 180 meter.
Van de meeste gebouwen is de hoogte niet bekend. Die krijgen een schatting uit hun oppervlak en dat staat in beeld.
"""
import json
import os
import sys
from pathlib import Path

import duckdb
import numpy as np
import rasterio
from PIL import Image, ImageDraw, ImageFilter
from rasterio.merge import merge
from scipy.ndimage import distance_transform_edt, gaussian_filter, zoom

Image.MAX_IMAGE_PIXELS = None
WIJD = (-67.25, 10.30, -66.62, 10.68)
FIJN = (-67.06, 10.395, -66.76, 10.635)
KLEUR = {"land": (251, 250, 248), "groen": (214, 222, 205), "stad": (241, 240, 237), "water": (168, 203, 228), "ondiep": (186, 214, 234), "huis": (206, 205, 202), "weg": (255, 255, 255), "rand": (190, 187, 181), "baan": (150, 160, 168), "plat": (222, 224, 225)}

bron, dems, uit = Path(sys.argv[1]), sys.argv[2].split(","), Path(sys.argv[3])
uit.mkdir(parents=True, exist_ok=True)
db = duckdb.connect()
lees = lambda n, kolommen, waar="true": [(*r[:-1], json.loads(r[-1])) for r in db.execute(f"select {kolommen}, g from '{bron}/{n}.parquet' where {waar}").fetchall()]


def ringen(g):
    t, c = g["type"], g["coordinates"]
    return [r for r in ([c] if t == "Polygon" else c if t == "MultiPolygon" else []) if r and len(r[0]) > 3]


def lijnen(g):
    t, c = g["type"], g["coordinates"]
    return [r for r in ([c] if t == "LineString" else c if t == "MultiLineString" else []) if len(r) > 1]


with rasterio.open(dems[0]) as a:
    hoog, tr = merge(list(dems), bounds=WIJD) if len(dems) > 1 else (a.read(), a.transform)
hoog = np.nan_to_num(hoog[0]).clip(0, 3000)
H, B = hoog.shape
print("hoogte", hoog.shape, hoog.max())
v = (hoog / 3000 * 65535).round().astype(np.uint16)
rgb = np.zeros((H, B, 3), np.uint8); rgb[..., 0] = v >> 8; rgb[..., 1] = v & 255
Image.fromarray(rgb).save(uit / "hoogte.png", optimize=True)

gebouwen = lees("buildings", "height, num_floors")
punten = np.array(db.execute(f"select x, y from '{bron}/punten.parquet'").fetchall())
wegen = lees("wegen", "class")
infra = lees("infra", "subtype, class, naam")
water = lees("water", "subtype, class")
gebruik = lees("landgebruik", "subtype, class, naam")


def teken(vak, breed, naam, huizen):
    w, z, o, n = vak; hoogte = round(breed * (n - z) * 110.6 / ((o - w) * 111.32 * np.cos(np.radians((z + n) / 2))))
    px = lambda p: ((p[0] - w) / (o - w) * breed, (n - p[1]) / (n - z) * hoogte)
    m = breed / ((o - w) * 111320 * np.cos(np.radians(10.5)))  # pixels per meter
    # Bebouwing op een grof raster geeft de tint van de stad en het groen.
    gb, gh = breed // 8, hoogte // 8; dicht = np.zeros((gh, gb), np.float32)
    i, j = ((punten[:, 0] - w) / (o - w) * gb).astype(int), ((n - punten[:, 1]) / (n - z) * gh).astype(int); ok = (i >= 0) & (i < gb) & (j >= 0) & (j < gh); np.add.at(dicht, (j[ok], i[ok]), 1)
    ver = distance_transform_edt(gaussian_filter(dicht, 2.2) < 0.045 * (1 if m > 0.3 else 6)) * 8 / m
    ruw = hoog[np.clip(((n - (np.arange(gh) + .5) / gh * (n - z)) - WIJD[3]) / (WIJD[1] - WIJD[3]) * H, 0, H - 1).astype(int)][:, np.clip(((w + (np.arange(gb) + .5) / gb * (o - w)) - WIJD[0]) / (WIJD[2] - WIJD[0]) * B, 0, B - 1).astype(int)]
    groen = gaussian_filter(((ver > 180) & (ruw > 25)).astype(np.float32), 5); stad = gaussian_filter((ver < 90).astype(np.float32), 3)
    k = np.ones((gh, gb, 1)) * np.array(KLEUR["land"]); k += (np.array(KLEUR["groen"]) - k) * groen[..., None]; k += (np.array(KLEUR["stad"]) - k) * (stad * 0.9)[..., None]
    im = Image.fromarray(k.clip(0, 255).astype(np.uint8)).resize((breed, hoogte), Image.BICUBIC); d = ImageDraw.Draw(im)
    for st, kl, *_, g in gebruik:
        if kl in ("airfield",):
            for r in ringen(g): d.polygon([px(p) for p in r[0]], fill=KLEUR["plat"])
    for st, kl, *_, g in infra:
        if kl in ("apron", "pier"):
            for r in ringen(g): d.polygon([px(p) for p in r[0]], fill=KLEUR["plat"])
            for r in lijnen(g): d.line([px(p) for p in r], fill=KLEUR["plat"], width=max(1, round(14 * m)))
    for st, kl, g in water:
        if st != "ocean":
            for r in ringen(g): d.polygon([px(p) for p in r[0]], fill=KLEUR["water"])
    breedte = {"motorway": 30, "trunk": 26, "primary": 20, "secondary": 13, "tertiary": 8}
    for laag in ("rand", "weg"):
        for kl, g in sorted(wegen, key=lambda r: breedte[r[0]]):
            if breedte[kl] < (13 if not huizen else 0): continue
            for r in lijnen(g): d.line([px(p) for p in r], fill=KLEUR[laag], width=max(1, round((breedte[kl] + (10 if laag == "rand" else 0)) * m)), joint="curve")
    for st, kl, *_, g in infra:
        if kl in ("runway", "taxiway"):
            for r in lijnen(g): d.line([px(p) for p in r], fill=KLEUR["baan"], width=max(1, round((48 if kl == "runway" else 16) * m)))
            if kl == "runway":
                for r in ringen(g): d.polygon([px(p) for p in r[0]], fill=KLEUR["baan"])
    if huizen:
        for *_, g in gebouwen:
            for r in ringen(g): d.polygon([px(p) for p in r[0]], fill=KLEUR["huis"])
    # De zee komt uit het hoogtemodel: nul meter en verbonden met de noordrand.
    zee = np.asarray(Image.fromarray(((hoog <= 0.5) * 255).astype(np.uint8)).crop(((w - WIJD[0]) / (WIJD[2] - WIJD[0]) * B, (WIJD[3] - n) / (WIJD[3] - WIJD[1]) * H, (o - WIJD[0]) / (WIJD[2] - WIJD[0]) * B, (WIJD[3] - z) / (WIJD[3] - WIJD[1]) * H)).resize((breed // 2, hoogte // 2), Image.BICUBIC).filter(ImageFilter.GaussianBlur(3)))
    masker = Image.fromarray((((zee.astype(float) - 110) / 30).clip(0, 1) * 255).astype(np.uint8)).resize((breed, hoogte), Image.BICUBIC)
    im.paste(Image.new("RGB", im.size, KLEUR["water"]), (0, 0), masker)
    im = im.resize((breed // 2, hoogte // 2), Image.LANCZOS); im.save(uit / naam, quality=90, method=5); print(naam, im.size, (uit / naam).stat().st_size // 1024, "kB")


if not (kind := os.fork()):
    teken(WIJD, 6144, "grond-wijd.webp", False); os._exit(0)
teken(FIJN, 14336, "grond-fijn.webp", True); os.waitpid(kind, 0)

# De grotere gebouwen komen overeind. Per gebouw: hoogte in meters en de hoekpunten in meters vanaf het midden van het fijne vak.
mx, my = (FIJN[0] + FIJN[2]) / 2, (FIJN[1] + FIJN[3]) / 2; kx = 111320 * np.cos(np.radians(my)); rij = []
for hg, et, g in gebouwen:
    for r in ringen(g):
        p = np.array(r[0][:-1]); c = p.mean(0)
        if not (FIJN[0] < c[0] < FIJN[2] and FIJN[1] < c[1] < FIJN[3]): continue
        q = np.stack([(p[:, 0] - mx) * kx, (p[:, 1] - my) * 110600], 1); opp = abs(np.dot(q[:, 0], np.roll(q[:, 1], 1)) - np.dot(q[:, 1], np.roll(q[:, 0], 1))) / 2
        bekend = hg or (et * 3.2 if et else None); h = bekend or (7 if opp < 900 else 10)
        if opp < 380 and h < 24: continue
        rij.append([round(h)] + q.round().astype(int).flatten().tolist())
print("gebouwen overeind", len(rij))
vlakken = {}
for st, kl, naam, g in gebruik:
    if naam in ("Fuerte Tiuna", "Base Arérea La Carlota"): vlakken[naam] = [[round(x, 5) for p in r[0] for x in p] for r in ringen(g)]
havens = [(naam, [[round(x, 5) for p in r[0] for x in p] for r in ringen(g)]) for st, kl, naam, g in gebruik if kl in ("industrial", "port", "harbour") and any(-66.96 < r[0][0][0] < -66.91 and r[0][0][1] > 10.59 for r in ringen(g))]
print("haven", [(n, len(r[0]) // 2, r[0][:2]) for n, r in havens])
(uit / "gebouwen.json").write_text(json.dumps({"vak": FIJN, "wijd": WIJD, "midden": [mx, my], "gebouwen": rij, "vlakken": vlakken, "haven": [r for _, r in havens]}, separators=(",", ":")), encoding="utf-8")
print((uit / "gebouwen.json").stat().st_size // 1024, "kB")
