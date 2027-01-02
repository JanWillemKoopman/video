"""Maakt de texturen van de 3D-scènes in src/atelier: de doorsnede van de ondergrond, het maaiveld en de lucht.

Alles is zelf gerekend met een vast toevalsgetal. Er zit geen beeld van anderen in. Draai: python3 scripts/ateliertextuur.py
"""
from pathlib import Path

import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter, map_coordinates, zoom
from scipy.spatial import cKDTree

UIT = Path(__file__).resolve().parent.parent / "public" / "atelier"
rng = np.random.default_rng(11)


def ruis(h, b, cel, rondom=False):
    """Vloeiende ruis met cellen van `cel` pixels (hoog, breed). Met rondom loopt hij in de breedte door."""
    ch, cb = (cel, cel) if np.isscalar(cel) else cel
    n, m = int(np.ceil(h / ch)) + 3, max(2, int(round(b / cb)))
    r = rng.random((n, m))
    r = np.concatenate([r[:, -2:], r, r[:, :3]], 1) if rondom else rng.random((n, m + 5))
    y, x = np.mgrid[0:h, 0:b].astype(np.float32)
    return map_coordinates(r, [y / ch + 1, x / (b / m) + 2], order=3, mode="nearest").astype(np.float32)


def wolk(h, b, cel, n=5, rondom=False, val=0.5):
    uit, k, som = np.zeros((h, b), np.float32), 1.0, 0.0
    for i in range(n):
        c = (cel[0] / 2 ** i, cel[1] / 2 ** i) if not np.isscalar(cel) else cel / 2 ** i
        uit += k * ruis(h, b, c, rondom); som += k; k *= val
    return uit / som


def zacht(x, a, b):
    t = np.clip((x - a) / (b - a), 0, 1)
    return t * t * (3 - 2 * t)


def kleur(h):
    return np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)], np.float32) / 255


def ondergrond():
    """40 meter breed en 30 meter diep, 90 pixels per meter. De lagen buigen licht op, met een dichte laag boven het oliehoudende zandsteen."""
    PPM, B, H = 90, 40, 30
    b, h = B * PPM, H * PPM
    X = np.linspace(-B / 2, B / 2, b, dtype=np.float32)[None, :]
    D = np.linspace(0, H, h, dtype=np.float32)[:, None]
    golf = 0.55 * np.sin(X / 7.5 + 0.6) + 0.28 * np.sin(X / 3.1 + 2) - 0.9 * np.exp(-((X - 2.5) / 9) ** 2)
    rek = np.clip(D / 7, 0, 1)
    diep = D - golf * rek + 0.22 * (wolk(h, b, 260, 4) - 0.5)
    fijn, grof, korrel = wolk(h, b, 40, 4), wolk(h, b, 420, 5), rng.random((h, b)).astype(np.float32)
    korrel = gaussian_filter(korrel, 0.8); korrel = (korrel - 0.5) / korrel.std() * 0.18
    lijn = wolk(h, b, (14, 900), 3)
    grenzen = [0.42, 2.6, 4.8, 8.6, 15.2, 18.6, 99]
    kleuren = ["#3a2618", "#9c5a34", "#c49462", "#56606a", "#b98a52", "#47505a", "#5a4b40"]
    beeld, hoogte = np.zeros((h, b, 3), np.float32), np.zeros((h, b), np.float32)
    boven = -1.0
    for i, (g, c) in enumerate(zip(grenzen, kleuren)):
        m = (diep >= boven) & (diep < g)
        v = kleur(c)[None, None] * np.ones((h, b, 1), np.float32)
        licht = 1 + 0.34 * (grof - 0.5) + 0.3 * (fijn - 0.5) + 0.14 * korrel
        hoog = 0.5 * fijn + 0.06 * korrel
        if i in (3, 5):  # schalie: dunne bladen
            blad = np.sin(diep * 19 + 5 * (lijn - 0.5)) * 0.5 + 0.5
            licht *= 0.8 + 0.34 * blad * (0.6 + lijn); hoog += 0.55 * blad
        if i in (1, 2, 6):
            licht *= 1 + 0.3 * (lijn - 0.5); hoog += 0.4 * lijn
        beeld[m] = (v * licht[..., None])[m]; hoogte[m] = (hoog + [0.15, 0.1, 0.25, -0.1, 0.2, -0.1, 0.25][i])[m]
        boven = g
    # Grind in de derde laag en grotere stenen in de diepste laag.
    for (a, z), aantal, (r1, r2), tint in [((2.7, 4.7), 1500, (0.05, 0.19), (0.75, 1.25)), ((18.8, 30), 2600, (0.1, 0.5), (0.78, 1.2))]:
        px, pd = rng.uniform(-B / 2, B / 2, aantal), rng.uniform(a, z, aantal)
        r = rng.uniform(r1, r2, aantal) ** 1; t = rng.uniform(*tint, aantal)
        for x, d, s, k in zip(px, pd, r, t):
            i0, i1 = int((d - s * 1.5) * PPM), int((d + s * 1.5) * PPM); j0, j1 = int((x + B / 2 - s * 1.7) * PPM), int((x + B / 2 + s * 1.7) * PPM)
            i0, j0, i1, j1 = max(i0, 0), max(j0, 0), min(i1, h), min(j1, b)
            if i1 - i0 < 3 or j1 - j0 < 3: continue
            yy, xx = np.mgrid[i0:i1, j0:j1]
            hoek = np.arctan2(yy / PPM - d, xx / PPM - B / 2 - x)
            rr = np.hypot((xx / PPM - B / 2 - x) / 1.35, (yy / PPM - d)) / (s * (1 + 0.12 * np.sin(3 * hoek + x) + 0.07 * np.sin(5 * hoek + d)))
            m = zacht(1 - rr, 0, 0.12) * (diep[i0:i1, j0:j1] > a) * (diep[i0:i1, j0:j1] < z + 0.1)
            bol = np.sqrt(np.clip(1 - rr ** 2, 0, 1))
            basis = beeld[i0:i1, j0:j1]
            beeld[i0:i1, j0:j1] = basis * (1 - m[..., None]) + np.clip(basis.mean((0, 1)) * k * (0.72 + 0.42 * bol)[..., None], 0, 1) * m[..., None]
            hoogte[i0:i1, j0:j1] = hoogte[i0:i1, j0:j1] * (1 - m) + (0.3 + 0.7 * bol) * m
    # Het oliehoudende zandsteen: korrels met donkere olie ertussen. Geen meer, maar gesteente dat ermee doordrenkt is.
    zand = (diep >= 8.6) & (diep < 15.2)
    i0, i1 = np.where(zand.any(1))[0][[0, -1]]
    n = int((i1 - i0) * b / 15 ** 2)
    punten = np.stack([rng.uniform(i0, i1, n), rng.uniform(0, b, n)], 1)
    boom = cKDTree(punten); grootte = rng.uniform(0.75, 1.3, n); tint = rng.uniform(0.72, 1.3, n)
    yy, xx = np.mgrid[i0:i1, 0:b]
    afst, wie = boom.query(np.stack([yy.ravel(), xx.ravel()], 1), k=2, workers=-1)
    a1, a2 = afst[:, 0].reshape(yy.shape), afst[:, 1].reshape(yy.shape); w = wie[:, 0].reshape(yy.shape)
    naad = zacht((a2 - a1) * grootte[w], 1.0, 4.5).astype(np.float32)
    bol = np.clip(1 - (a1 / 11) ** 2, 0, 1)
    vlek = zacht(wolk(h, b, (150, 420), 5), 0.36, 0.56)[i0:i1] * zacht(diep[i0:i1], 8.7, 9.5) * (1 - zacht(diep[i0:i1], 14.2, 15.1))
    korl = kleur("#c99a5e") * (tint[w] * (0.72 + 0.4 * bol))[..., None]
    nat = korl * np.array([0.42, 0.33, 0.27])
    olie = kleur("#0b0706")
    v = korl * (1 - vlek[..., None]) + nat * vlek[..., None]
    tussen = kleur("#6d4c2c") * (1 - vlek[..., None]) + olie * vlek[..., None]
    v = v * naad[..., None] + tussen * (1 - naad[..., None])
    m = zand[i0:i1]
    beeld[i0:i1][m] = v[m]; hoogte[i0:i1][m] = (0.25 + 0.5 * naad * (0.5 + 0.5 * bol))[m]
    # Scherpe laaggrenzen met een dunne schaduwlijn.
    for g in grenzen[:-1]:
        beeld *= (1 - 0.45 * np.exp(-((diep - g) / 0.045) ** 2))[..., None]
    # Wortels vlak onder het gras.
    beeld = np.clip(beeld, 0, 1)
    Image.fromarray((beeld * 255).astype(np.uint8)).save(UIT / "ondergrond.webp", quality=86, method=5)
    hg = gaussian_filter(hoogte, 1.0); dy, dx = np.gradient(hg)
    nz = 1 / np.sqrt(1 + (dx * 9) ** 2 + (dy * 9) ** 2)
    norm = np.stack([-dx * 9 * nz, dy * 9 * nz, nz], -1) * 0.5 + 0.5
    # De glans van natte olie: overal dof, in de doordrenkte laag glimmend.
    ruw = np.full((h, b), 0.95, np.float32); ruw[i0:i1] = np.where(m, 0.95 - 0.62 * vlek * (1 - 0.55 * naad), 0.95)
    Image.fromarray((np.clip(norm, 0, 1) * 255).astype(np.uint8)).resize((b // 2, h // 2), Image.LANCZOS).save(UIT / "ondergrond-normaal.webp", quality=88, method=5)
    Image.fromarray((ruw * 255).astype(np.uint8)).resize((b // 2, h // 2), Image.LANCZOS).save(UIT / "ondergrond-ruw.webp", quality=80)


def grond(n=2048):
    """Droge savanne met een aangereden werkplek in het midden, 60 meter in het vierkant."""
    y, x = np.mgrid[0:n, 0:n] / n * 60 - 30
    gras, zand = wolk(n, n, 90, 6), wolk(n, n, 160, 5)
    spriet = gaussian_filter(rng.random((n, n)), (1.6, 0.5)); spriet = (spriet - spriet.mean()) / spriet.std()
    a = kleur("#6f6a35") * (0.55 + 0.9 * gras + 0.13 * spriet)[..., None] * (1 - 0.35 * zacht(zand, 0.5, 0.7))[..., None] + kleur("#a8884f") * (0.5 * zacht(zand, 0.5, 0.7))[..., None]
    steen = (zoom(rng.random((n // 4, n // 4)), 4, order=1) - 0.5) * 0.18
    p = kleur("#a47a54") * (0.72 + 0.5 * zand + steen + 0.05 * spriet)[..., None]
    rand = np.maximum(np.abs(x + 1.5) - 13.5, np.abs(y + 2) - 9.5) + 3.5 * (wolk(n, n, 120, 4) - 0.5)
    weg = np.abs(y + 9 + 1.5 * np.sin(x / 9)) - 2 + 1.5 * (gras - 0.5)
    m = np.maximum(1 - zacht(rand, -0.5, 1.2), (1 - zacht(weg, -0.3, 0.6)) * 0.85)[..., None]
    beeld = a * (1 - m) + p * m
    for k in (-1, 1):
        beeld *= (1 - 0.22 * np.exp(-((np.abs(y + 9 + 1.5 * np.sin(x / 9) + k * 0.9)) / 0.28) ** 2) * (0.5 + gras))[..., None]
    Image.fromarray((np.clip(beeld, 0, 1) * 255).astype(np.uint8)).save(UIT / "grond.webp", quality=84, method=5)


def lucht(b=3072, h=1536):
    """De lucht rondom, kort na zonsopkomst. Links in het beeld de gloed, hoge sluierbewolking die oplicht."""
    hoogte = (0.5 - np.arange(h) / h)[:, None] * 180
    azi = (np.arange(b) / b * 360 - 180)[None, :]
    zon = -128  # graden in de kaart, zie src/atelier/olieveld.ts
    d = np.hypot((azi - zon + 180) % 360 - 180, (hoogte - 5) * 1.5)
    u = np.clip(hoogte / 70, 0, 1) ** 0.62
    top, mid, laag = kleur("#1d2b3f"), kleur("#6a6a78"), kleur("#e0a06c")
    v = laag * (1 - zacht(u, 0, 0.38))[..., None] + mid * (zacht(u, 0, 0.38) * (1 - zacht(u, 0.3, 0.95)))[..., None] + top * zacht(u, 0.3, 0.95)[..., None]
    v = v * (1 + 0 * d[..., None]) + kleur("#ffb066") * (0.75 * np.exp(-(d / 42) ** 2))[..., None] + kleur("#fff0cf") * (0.9 * np.exp(-(d / 13) ** 2))[..., None]
    sluier = wolk(h, b, (46, 340), 6, True, 0.55); banen = zacht(sluier, 0.47, 0.68) * zacht(hoogte, 2, 14) * (1 - 0.5 * zacht(hoogte, 45, 80))
    lichtkant = zacht(np.roll(sluier, -6, 0) - sluier, -0.012, 0.02)
    wk = kleur("#3e3f4e") * (1 - lichtkant[..., None]) + (kleur("#f5b98a") * (0.55 + 0.6 * np.exp(-(d / 80) ** 2))[..., None]) * lichtkant[..., None]
    v = v * (1 - 0.72 * banen[..., None]) + wk * 0.72 * banen[..., None]
    v = np.where(hoogte[..., None] < 0, kleur("#dba075") * np.exp(hoogte[..., None] / 40), v)
    Image.fromarray((np.clip(v, 0, 1) * 255).astype(np.uint8)).save(UIT / "lucht.webp", quality=88, method=5)


if __name__ == "__main__":
    import sys
    UIT.mkdir(parents=True, exist_ok=True)
    for f in (ondergrond, grond, lucht):
        if len(sys.argv) < 2 or f.__name__ in sys.argv[1:]:
            rng = np.random.default_rng(11); f()
