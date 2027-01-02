"""Maakt alles wat bij een film van The World Explained hoort, uit de film en haar bestanden: python3 scripts/filmoplevering.py kerncentrale [film.mp4] [--uit map] [--tekst]

--tekst geeft alleen de gesproken tekst, voor de toets Alleen luisteren. Dat kan zodra er een stem is, zonder film.
Anders schrijft dit in de map: de film, een versie voor de telefoon, een snelle preview, een kijkblad per hoofdstuk, het Engelse script, het storyboard
met tijdcodes, de bronnen, het beeldverslag en het geluidsverslag. Daarna meet het de film na: maat, duur, geluid en lichtflitsen.
Alles met nieuwsbeeld blijft in uitvoer/ of prive/ en komt nooit in git.
"""
import argparse
import json
import re
import shutil
import subprocess
import sys
import tempfile
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path

from PIL import Image, ImageDraw, ImageFont

BASIS = Path(__file__).resolve().parent.parent
INHOUD = BASIS / "src/atelier/inhoud"
LETTER = BASIS / "node_modules/@fontsource-variable/inter/files/inter-latin-standard-normal.woff2"
KLANK = {"cijfer": "lage toon bij een getal", "daal": "dalende toon", "duik": "lucht, de camera zakt", "papier": "papier", "pomp": "een draaiende machine", "pompstil": "een machine die stopt", "ruimte": "zachte ruis, een bol draait", "stift": "stift op papier",
         "stijg": "stijgende toon", "stoot": "iets landt zacht", "tik": "tik", "val": "lucht die lager wordt", "vaten": "dof metaal", "veeg": "een snelle camera", "water": "water", "reeks": "versnellende tikjes", "vloei": "stroming", "veld": "wind"}


def tc(t):
    return f"{int(t // 60)}:{t % 60:04.1f}".replace(".", ",")


def lees(naam):
    f = lambda n: json.loads((INHOUD / n).read_text(encoding="utf-8"))
    film, m = f(f"film-{naam}.json"), f(f"{naam}-tijden.json"); zinnen = f(f"{m['stem']['bestand']}-tijdlijn.json")["scenes"][0]["zinnen"]
    regels = [(z["op"], zinnen[z["nr"]]["tekst"], None) for z in m["stem"]["zinnen"]] + [(c["op"], c["tekst"], c) for c in m.get("citaten") or []]
    return film, m, sorted(regels, key=lambda r: r[0])


def hoofdstuk(m, t):
    return [h for h in m["hoofdstukken"] if h["op"] <= t + 0.3][-1]


def verslagen(film, m, regels, uit, redactie):
    spreker = lambda c: c.get("wie") or next((b["herkomst"]["toont"] for b in film["beelden"] if b["bestand"] == c.get("clip")), "betrokkene")
    r = [f"# {m['vraag']}", "", f"{sum(len(t.split()) for _, t, c in regels if not c)} woorden van de verteller. Cursief is een betrokkene met eigen stem."]; nu = None
    for op, tekst, c in regels:
        h = hoofdstuk(m, op)
        if h is not nu:
            r += ["", f"## {h['naam']}", ""]; nu = h
        r.append(f"- {tc(op)}  *“{tekst}”* ({spreker(c)}{', vertaald' if c.get('vertaald') else ''})" if c else f"- {tc(op)}  {tekst}")
    (uit / "1-script.md").write_text("\n".join(r) + "\n", encoding="utf-8")
    H = m["hoofdstukken"]; eind = [h["op"] for h in H[1:]] + [m["duur"]]
    r = ["# Storyboard en tijdcodes", "", "## Hoofdstukken", "", "| Begin | Hoofdstuk | Duur | Budget | Wat de kijker daarna begrijpt |", "| --- | --- | --- | --- | --- |"]
    r += [f"| {tc(h['op'])} | {h['naam']} | {f'{e - h['op']:.1f}'.replace('.', ',')} s | {h['budget']} s | {h.get('begrijpt', '')} |" for h, e in zip(H, eind)]
    r += ["", "## Elke onthulling", "", "Met de hand benoemd. Groot is een andere wereld of een ander standpunt.", "", "| Tijd | Wat verschijnt | Soort | Groot |", "| --- | --- | --- | --- |"]
    r += [f"| {tc(q['op'])} | {q['wat']} | {q.get('soort', '')} | {'ja' if q.get('groot') else ''} |" for q in m.get("onthullingen") or []]
    r += ["", "## Bewuste rust", "", *[f"- {tc(q['op'])} tot {tc(q['tot'])}: {q['waarom']}" for q in m.get("rust") or []]]
    (uit / "2-storyboard-en-tijdcodes.md").write_text("\n".join(r) + "\n", encoding="utf-8")
    tekst = redactie.read_text(encoding="utf-8") if redactie.exists() else ""
    deel = lambda kop: (re.split(rf"^## {kop}.*$", tekst, flags=re.M) + [""])[1].split("\n## ")[0].strip()
    peil = re.search(r"Peildatum[^\n]*", tekst)
    (uit / "3-bronnen.md").write_text(f"# Bronnen per bewering\n\n{peil.group(0).strip('* ') if peil else 'Geen peildatum vastgelegd.'}\n\n{deel('Beweringen') or 'Nog niet ingevuld.'}\n", encoding="utf-8")
    h = {b["id"]: b["herkomst"] for b in film["beelden"]}; r = ["# Gebruikt beeld", ""]
    vrij = [b for b in m["beelden"] if h[b["id"]]["toestemming"] == "vrijgegeven"]; r += [f"{len(vrij)} van de {len(m['beelden'])} fragmenten zijn vrijgegeven. De gebruiker regelt de toestemming vóór publicatie.", ""]
    for b in m["beelden"]:
        q = h[b["id"]]; r += [f"## {tc(b['op'])} tot {tc(b['tot'])}: {q['toont']}", "", f"- Bron: {q['url']}", f"- Maker: {q['maker']}", f"- Tijdcode in de bron: {q['tijdcode']}", f"- Opgenomen: {q['opname']}, {q['plaats']}", f"- Functie: {q['functie']}", f"- Zekerheid: {q['zekerheid']}", f"- Geluid: {q['geluid']}", f"- Toestemming: **{q['toestemming']}**", ""]
    (uit / "4-beeldverslag.md").write_text("\n".join(r), encoding="utf-8")
    bij = lambda c: next((q["herkomst"]["toestemming"] for q in film["beelden"] if q["bestand"] == c.get("clip")), "onbekend")
    r = ["# Gebruikt geluid", "", "## Stem", "", f"Lokaal gemaakt en vastgelegd in `src/atelier/inhoud/{m['stem']['bestand']}.flac`.", "", "## ORBIT", "", f"Intro op {tc(m['orbit'])} en outro op {tc(m['orbitUit'])}, zonder bewerking.", "", "## Uitspraken", "", "| Tijd | Wie | Woorden | Toestemming |", "| --- | --- | --- | --- |"]
    r += [f"| {tc(c['op'])} tot {tc(c['op'] + c['duur'])} | {spreker(c)} | “{c['tekst']}” | {bij(c)} |" for c in m.get("citaten") or []]
    r += ["", "## Omgevingsgeluid uit clips", "", "| Tijd | Beeld | Geluid | Toestemming |", "| --- | --- | --- | --- |"] + [f"| {tc(b['op'])} tot {tc(b['tot'])} | {h[b['id']]['toont']} | {h[b['id']]['geluid']} | {h[b['id']]['toestemming']} |" for b in m["beelden"] if b.get("db") is not None]
    r += ["", "## Grafische effecten", "", "Zelf opgewekt in `scripts/atelierbouw.py`.", "", "| Tijd | Effect |", "| --- | --- |"] + [f"| {tc(e['op'])} | {KLANK.get(e['soort'], e['soort'])} |" for e in m["effecten"]]
    (uit / "5-geluidsverslag.md").write_text("\n".join(r) + "\n", encoding="utf-8")


def momenten(m):
    """Per hoofdstuk een beeld kort na elke onthulling, niet dichter dan een seconde op elkaar."""
    H = m["hoofdstukken"]; eind = [h["op"] for h in H[1:]] + [m["duur"]]; uit = []
    for h, e in zip(H, eind):
        op = [q["op"] for q in m.get("onthullingen") or [] if h["op"] - 0.05 <= q["op"] < e - 0.1] or [h["op"]]; rij = []
        for a, b in zip(op, op[1:] + [e]):
            t = min(a + 0.75, (a + b) / 2 + 0.1)
            if b - a > 0.5 and (not rij or t - rij[-1] > 0.9):
                rij.append(t)
        uit.append((h, e - h["op"], rij))
    return uit


def kijkblad(film, m, pad):
    B, H, G, K = 216, 384, 14, 10; f = lambda n: ImageFont.truetype(str(LETTER), n)
    try:
        kop, klein = f(34), f(20)
    except OSError:
        kop = klein = ImageFont.load_default(24)
    delen = momenten(m); hoog = 40 + sum(64 + -(-len(r) // K) * (H + 44) for _, _, r in delen); blad = Image.new("RGB", (40 + K * (B + G), hoog), "#F7F8F9"); d = ImageDraw.Draw(blad); y = 24
    with tempfile.TemporaryDirectory() as tmp:
        def pak(t):
            p = f"{tmp}/{t:.2f}.png"; subprocess.run(["ffmpeg", "-v", "error", "-y", "-ss", f"{t:.3f}", "-i", film, "-frames:v", "1", "-vf", f"scale={B}:{H}:flags=lanczos", p], check=True); return t, p
        with ThreadPoolExecutor(4) as w:
            beelden = dict(w.map(pak, [t for _, _, r in delen for t in r]))
        for h, duur, rij in delen:
            d.text((26, y), f"{h['naam']}   {tc(h['op'])}, {duur:.0f} s", font=kop, fill="#181A1D"); y += 60
            for i, t in enumerate(rij):
                x = 26 + (i % K) * (B + G); blad.paste(Image.open(beelden[t]), (x, y + (i // K) * (H + 44))); d.text((x, y + (i // K) * (H + 44) + H + 6), tc(t), font=klein, fill="#52606B")
            y += -(-len(rij) // K) * (H + 44) + 4
    blad.save(pad, quality=90)


def klein(film, breed, crf, pad):
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", film, "-vf", f"scale={breed}:-2:flags=lanczos", "-c:v", "libx264", "-crf", str(crf), "-preset", "fast", "-c:a", "aac", "-b:a", "128k", "-movflags", "+faststart", pad], check=True)


def eindcontrole(film, m):
    """Wat te meten is aan het bestand zelf. Een fout hier betekent opnieuw renderen of mixen."""
    q = json.loads(subprocess.run(["ffprobe", "-v", "error", "-show_entries", "stream=codec_type,width,height,r_frame_rate,channels:format=duration", "-of", "json", film], capture_output=True, text=True, check=True).stdout)
    v = next(s for s in q["streams"] if s["codec_type"] == "video"); a = next((s for s in q["streams"] if s["codec_type"] == "audio"), None); duur = float(q["format"]["duration"]); uit = []
    zeg = lambda goed, tekst: uit.append((goed, tekst))
    zeg((v["width"], v["height"], v["r_frame_rate"]) == (1080, 1920, "30/1"), f"beeld {v['width']} x {v['height']}, {v['r_frame_rate']} per seconde"); zeg(abs(duur - m["duur"]) < 0.15, f"duur {duur:.1f} s, gepland {m['duur']:.1f} s")
    zeg(bool(a and a["channels"] == 2), "stereo geluid")
    if a:
        meet = subprocess.run(["ffmpeg", "-i", film, "-af", "ebur128=peak=true", "-f", "null", "-"], capture_output=True, text=True).stderr.rsplit("Summary:", 1)[1].split(); lufs, piek = float(meet[meet.index("I:") + 1]), float(meet[meet.index("Peak:") + 1])
        zeg(abs(lufs + 14) < 1, f"luidheid {lufs} LUFS"); zeg(piek <= -1, f"piek {piek} dBFS")
    f = subprocess.run([sys.executable, BASIS / "scripts/flitsen.py", film], capture_output=True, text=True); zeg(f.returncode == 0, "lichtflitsen: " + f.stdout.strip().splitlines()[-1].split(": ", 1)[-1])
    return uit


def main():
    p = argparse.ArgumentParser(); p.add_argument("naam"); p.add_argument("film", nargs="?"); p.add_argument("--uit"); p.add_argument("--tekst", action="store_true"); a = p.parse_args(); naam = a.naam.removeprefix("explainer-")
    if not (INHOUD / f"{naam}-tijden.json").exists():
        raise SystemExit(f"Van {naam} zijn nog geen tijden. Draai eerst node scripts/film.ts {naam}.")
    film, m, regels = lees(naam)
    if a.tekst:
        print("\n".join(f"[{'she or he speaks another language, on screen: ' if c.get('vertaald') else 'another voice: '}“{t}”]" if c else t for _, t, c in regels)); return
    bron = Path(a.film or BASIS / f"uitvoer/atelier/explainer-{naam}/explainer-{naam}.mp4"); uit = Path(a.uit or BASIS / f"uitvoer/explainer-{naam}")
    if not bron.exists():
        raise SystemExit(f"{bron} bestaat niet. Geef de gerenderde film mee.")
    uit.mkdir(parents=True, exist_ok=True); verslagen(film, m, regels, uit, BASIS / f"redactie/explainer-{naam}.md")
    with ThreadPoolExecutor(3) as w:
        taken = [w.submit(kijkblad, bron, m, uit / "kijkblad.jpg"), w.submit(klein, bron, 540, 23, uit / "telefoon.mp4"), w.submit(klein, bron, 360, 27, uit / "preview.mp4")]; controle = eindcontrole(bron, m); [t.result() for t in taken]
    shutil.copy2(bron, uit / "film.mp4")
    for goed, tekst in controle:
        print(("GOED " if goed else "FOUT ") + tekst)
    print(f"Klaar in {uit}"); sys.exit(0 if all(g for g, _ in controle) else 1)


if __name__ == "__main__":
    main()
