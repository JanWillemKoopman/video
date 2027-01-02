"""Zoekt snelle lichtflitsen in een film of clip: python3 scripts/flitsen.py <bestand.mp4> [meer bestanden]

Volgt de drempels van WCAG 2.3.1: een flits is een paar tegengestelde sprongen in helderheid van 10 procent of meer, waarbij het donkerste beeld
onder 0,8 ligt, over minstens een kwart van een tiende deel van het scherm. Meer dan drie in een seconde is te veel. Rood telt apart mee.
Het is een zorgvuldige benadering en geen officiële test. Stopt met een fout als er te veel flitsen zijn.
"""
import subprocess, sys
import numpy as np

B, H = 72, 128; FPS = 30

def lees(pad):
    ruw = subprocess.run(["ffmpeg", "-v", "error", "-i", pad, "-vf", f"fps={FPS},scale={B}:{H}:flags=area", "-f", "rawvideo", "-pix_fmt", "rgb24", "-"], capture_output=True, check=True).stdout
    x = np.frombuffer(ruw, np.uint8).reshape(-1, H, B, 3) / 255.0
    return np.where(x <= 0.03928, x / 12.92, ((x + 0.055) / 1.055) ** 2.4)

def sprongen(w, drempel, donker):
    """Per punt: op welk beeld keert de helderheid om met genoeg verschil? Geeft +1 en -1 per beeld en punt."""
    uit = np.zeros(w.shape, np.int8); anker = w[0].copy(); richting = np.zeros(w[0].shape, np.int8)
    for i in range(1, len(w)):
        d = w[i] - anker; op = (d >= drempel) & (anker < donker); neer = (d <= -drempel) & (w[i] < donker)
        uit[i][op & (richting <= 0)] = 1; uit[i][neer & (richting >= 0)] = -1
        anker = np.where(op | neer, w[i], anker); richting = np.where(op, 1, np.where(neer, -1, richting)).astype(np.int8)
        anker = np.where((richting > 0) & (w[i] > anker), w[i], np.where((richting < 0) & (w[i] < anker), w[i], anker))
    return uit

def meet(pad):
    x = lees(pad); licht = x @ [0.2126, 0.7152, 0.0722]; rood = np.clip(x[..., 0] - x[..., 1] - x[..., 2], 0, 1) * (x[..., 0] / np.maximum(x.sum(-1), 1e-6) >= 0.8)
    ergste = (0, 0.0, "")
    for naam, w, dr, dk in (("licht", licht, 0.1, 0.8), ("rood", rood, 0.2, 9)):
        s = sprongen(w, dr, dk)
        # Het vlak dat telt is een kwart van een blik van tien graden. Op een telefoon is dat ongeveer een veertiende van het scherm.
        vlak = [max((s[i] == r).mean() for r in (1, -1)) >= 1 / 14 for i in range(len(s))]; teken = [1 if (s[i] == 1).mean() >= (s[i] == -1).mean() else -1 for i in range(len(s))]
        momenten = []; vorig = 0
        for i, v in enumerate(vlak):
            if v and teken[i] != vorig: momenten.append(i); vorig = teken[i]
        for i, m in enumerate(momenten):
            n = sum(1 for k in momenten[i:] if k < m + FPS) // 2
            if n > ergste[0]: ergste = (n, m / FPS, naam)
    return ergste, np.abs(np.diff(licht.mean((1, 2)))).max()

fout = False
for pad in sys.argv[1:]:
    (n, t, soort), sprong = meet(pad); mis = n > 3; fout |= mis
    print(f"{'FOUT' if mis else 'GOED'} {pad}: hooguit {n} flitsen in een seconde{f' ({soort}, rond {t:.1f} s)' if n else ''}, grootste sprong in helderheid {sprong:.2f}")
sys.exit(1 if fout else 0)
