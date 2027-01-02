"""Maakt de kaartbeelden voor src/atelier: python3 scripts/atelierkaart.py aarde|hoogte --bron <map>

De bronbestanden staan niet in de repository, want ze zijn groot. Zet ze zelf in de map van --bron:
  nacht.jpg, dag.jpg      NASA Black Marble 2016 en Blue Marble, hele aarde (publiek domein)
  dem_*.tif               Copernicus DEM GLO-30, de tegels die het gebied dekken
De hoogte staat in twee kanalen: rood is de hoge byte, groen de lage, over 0 tot 3000 meter. `src/atelier/terrein.ts` leest dat terug.
"""
import argparse
from pathlib import Path

import numpy as np
from PIL import Image

Image.MAX_IMAGE_PIXELS = None
UIT = Path(__file__).resolve().parent.parent / "public" / "atelier"
AMERIKA = (-95, -5, -50, 50)  # west, zuid, oost, noord: hier is de nachtkaart scherper


def aarde(bron, _):
    nacht, dag = (Image.open(bron / f).convert("RGB") for f in ("nacht.jpg", "dag.jpg"))
    nacht.resize((4096, 2048), Image.LANCZOS).save(UIT / "aarde-nacht.webp", quality=82)
    dag.resize((4096, 2048), Image.LANCZOS).save(UIT / "aarde-dag.webp", quality=80)
    west, zuid, oost, noord = AMERIKA
    p = nacht.size[0] / 360
    nacht.crop((int((west + 180) * p), int((90 - noord) * p), int((oost + 180) * p), int((90 - zuid) * p))).save(UIT / "amerika-nacht.webp", quality=88)


def hoogte(bron, a):
    import rasterio
    from rasterio.merge import merge

    data, _ = merge([rasterio.open(f) for f in sorted(bron.glob("dem_*.tif"))], bounds=tuple(a.vak))
    data = np.clip(np.nan_to_num(data[0]), 0, None).astype(np.float32)
    h = np.array(Image.fromarray(data).resize((1024, int(1024 * data.shape[0] / data.shape[1])), Image.BILINEAR))
    q = np.clip(h / 3000 * 65535, 0, 65535).astype(np.uint32)
    uit = np.zeros((*h.shape, 3), np.uint8)
    uit[..., 0], uit[..., 1] = q >> 8, q & 255
    Image.fromarray(uit).save(UIT / f"{a.naam}-hoogte.png", optimize=True)


if __name__ == "__main__":
    p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    p.add_argument("wat", choices=("aarde", "hoogte"))
    p.add_argument("--bron", type=Path, required=True)
    p.add_argument("--naam", default="caracas")
    p.add_argument("--vak", type=float, nargs=4, default=(-67.167, 10.0, -66.6101, 10.8425), metavar=("WEST", "ZUID", "OOST", "NOORD"))
    a = p.parse_args()
    {"aarde": aarde, "hoogte": hoogte}[a.wat](a.bron, a)
