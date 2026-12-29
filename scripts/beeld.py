"""Zoekt herbruikbare foto's en videofragmenten en slaat ze op bij een aflevering.

    python scripts/beeld.py zoek "Ray-Ban Meta" "KNMI De Bilt" [--soort foto|video] [--aantal 8]
    python scripts/beeld.py haal 2026-12-29 bril-lens "File:Voorbeeld.jpg" --passage "..." --reden "..."
    python scripts/beeld.py haal 2026-12-29 clip "File:Voorbeeld.webm" --start 4 --duur 5 --passage "..." --reden "..."
    python scripts/beeld.py controleer 2026-12-29

Zoeken gaat via Wikimedia Commons, zonder sleutel. Films van Open Beelden staan daar ook, met hun nummer
in de titel. Haal die op met openbeelden:<nummer>, dan komt het origineel met de licentie van de beheerder.
Een bezette server vraagt geduld, een zoekopdracht kan dan minuten duren. Beeld van een andere site kan met --url, maar
alleen met --bronpagina, --maker, --licentie en --licentieUrl erbij. Alleen licenties die publiceren
en bewerken toestaan komen erdoor. Dezelfde naam opnieuw ophalen vervangt het beeld.
"""
import argparse
import hashlib
import html
import json
import re
import subprocess
import sys
import time
import urllib.error
import urllib.parse
import urllib.request
from datetime import date
from pathlib import Path

BASIS = Path(__file__).resolve().parent.parent
API = "https://commons.wikimedia.org/w/api.php"
KOP = {"User-Agent": "NederlandIn60Seconden/1.0 (nieuwsvideo, beeldresearch)"}
VIDEO = {".webm", ".ogv", ".ogg", ".mp4", ".mov", ".mpg", ".mpeg"}
FOTO = {".jpg", ".jpeg", ".png", ".webp", ".tif", ".tiff"}
# Publiceren en bewerken moet mogen. NC en ND vallen af, net als alles wat onduidelijk is.
VRIJ = re.compile(r"^(cc0|cc[ -]by([ -]sa)?([ -]\d(\.\d)?)?([ -][a-z]{2})?$|public domain|pd\b|no restrictions)", re.I)


def open_url(url: str, pogingen: int = 6) -> bytes:
    """Haalt een adres op en wacht rustig als de server vraagt om minder verzoeken."""
    for i in range(pogingen):
        wacht = 10 + 10 * i
        try:
            with urllib.request.urlopen(urllib.request.Request(url, headers=KOP), timeout=60) as r:
                data = r.read()
                if r.headers.get("mediawiki-api-error", "").endswith("too-busy-error"):
                    raise urllib.error.HTTPError(url, 429, "zoekmachine bezet", r.headers, None)
                return data
        except urllib.error.HTTPError as e:
            if e.code not in (429, 500, 502, 503, 504):
                raise SystemExit(f"Ophalen geblokkeerd door {urllib.parse.urlparse(url).netloc} (code {e.code}). Gebruik het alternatief.")
            wacht = max(wacht, int(e.headers.get("retry-after") or 0) if (e.headers.get("retry-after") or "0").isdigit() else 0)
        except (urllib.error.URLError, TimeoutError) as e:
            print(f"  {urllib.parse.urlparse(url).netloc}: {e}", file=sys.stderr)
        if i < pogingen - 1:
            if wacht > 60:
                print(f"  {urllib.parse.urlparse(url).netloc} vraagt om {wacht} s rust", file=sys.stderr)
            # Eerder opnieuw vragen verlengt de blokkade alleen maar.
            time.sleep(min(wacht, 1200) + 2)
    raise SystemExit(f"{urllib.parse.urlparse(url).netloc} blijft te druk of is niet bereikbaar. Gebruik voor deze editie het alternatief.")


def api(**p):
    url = API + "?" + urllib.parse.urlencode({"action": "query", "format": "json", "formatversion": 2, **p})
    kopie = BASIS / ".cache" / "beeld" / f"api-{hashlib.sha1(url.encode()).hexdigest()[:16]}.json"
    if kopie.exists() and time.time() - kopie.stat().st_mtime < 86400:
        return json.loads(kopie.read_text(encoding="utf-8")).get("query", {})
    d = json.loads(open_url(url))
    time.sleep(3)
    if "error" in d:
        raise SystemExit(f"Wikimedia Commons meldt: {d['error'].get('info')}")
    kopie.parent.mkdir(parents=True, exist_ok=True)
    kopie.write_text(json.dumps(d), encoding="utf-8")
    return d.get("query", {})


def eerder_gevonden(titel: str) -> dict | None:
    """Gegevens uit een zoekopdracht van de afgelopen dag. Dat scheelt een verzoek aan een drukke server."""
    for kopie in (BASIS / ".cache" / "beeld").glob("api-*.json"):
        if time.time() - kopie.stat().st_mtime < 86400:
            for p in json.loads(kopie.read_text(encoding="utf-8")).get("query", {}).get("pages", []):
                if p.get("title") == titel and p.get("imageinfo"):
                    return p
    return None


def plat(s) -> str:
    return re.sub(r"\s+", " ", html.unescape(re.sub(r"<[^>]+>", " ", str(s or "")))).strip()


def gegevens(pagina: dict) -> dict:
    i = pagina["imageinfo"][0]
    m = {k: plat(v.get("value")) for k, v in i.get("extmetadata", {}).items()}
    eis = m.get("AttributionRequired", "").lower() != "false"
    licentie = m.get("LicenseShortName", "")
    maker = plat(m.get("Attribution") or m.get("Artist") or "")
    return {
        "titel": pagina["title"], "bronpagina": i["descriptionurl"], "bestandsUrl": i["url"], "maker": maker,
        "licentie": licentie, "licentieUrl": m.get("LicenseUrl", ""), "naamsvermeldingVerplicht": eis,
        "omschrijving": m.get("ImageDescription", "")[:600], "datumOpname": m.get("DateTimeOriginal", ""),
        "beperkingen": m.get("Restrictions", ""), "mime": i.get("mime", ""),
        "breedte": i.get("width"), "hoogte": i.get("height"), "duur": i.get("duration"), "voorbeeld": i.get("thumburl"),
        "vrij": bool(VRIJ.match(licentie)) and not re.search(r"\b(nc|nd)\b", licentie, re.I),
    }


VELDEN = {"prop": "imageinfo", "iiprop": "url|size|mime|extmetadata", "iiurlwidth": 480}


def zoek(a):
    map_ = BASIS / ".cache" / "beeld"
    map_.mkdir(parents=True, exist_ok=True)
    for term in a.termen:
        filter_ = {"foto": " filetype:bitmap", "video": " filetype:video"}.get(a.soort, "")
        q = api(generator="search", gsrnamespace=6, gsrlimit=a.aantal, gsrsearch=term + filter_, **VELDEN)
        rij = [gegevens(p) for p in sorted(q.get("pages", []), key=lambda p: p.get("index", 0)) if p.get("imageinfo")]
        print(f"\n## {term} ({a.soort or 'alles'}), {len(rij)} resultaten")
        plaatjes = []
        for nr, g in enumerate(rij, 1):
            duur = f", {g['duur']:.0f} s" if g["duur"] else ""
            print(f"{nr}. {'BRUIKBAAR ' if g['vrij'] else 'NIET VRIJ '}{g['titel']}\n   {g['breedte']}x{g['hoogte']}{duur} | {g['licentie']} | {g['maker'][:80]} | {g['datumOpname'][:30]}\n   {g['omschrijving'][:200]}")
            if a.overzicht and g["voorbeeld"]:
                doel = map_ / f"{hashlib.sha1(g['titel'].encode()).hexdigest()[:12]}.jpg"
                if not doel.exists():
                    doel.write_bytes(open_url(g["voorbeeld"]))
                    time.sleep(0.4)
                plaatjes.append(doel)
        if plaatjes:
            blad = map_ / f"zoek-{re.sub(r'[^a-z0-9]+', '-', (term + ' ' + (a.soort or '')).lower()).strip('-')}.jpg"
            invoer = [x for p in plaatjes for x in ("-i", str(p))]
            n = len(plaatjes)
            vakken = "".join(f"[{i}:v]scale=360:270:force_original_aspect_ratio=decrease,pad=360:270:(ow-iw)/2:(oh-ih)/2,setsar=1,format=yuv420p[v{i}];" for i in range(n))
            plek = "|".join(f"{360 * (i % 4)}_{270 * (i // 4)}" for i in range(n))
            keten = vakken + ("".join(f"[v{i}]" for i in range(n)) + f"xstack=inputs={n}:layout={plek}:fill=black" if n > 1 else "[v0]null")
            subprocess.run(["ffmpeg", "-v", "error", "-y", *invoer, "-filter_complex", keten, "-frames:v", "1", str(blad)], check=True)
            print(f"   Overzicht (van links naar rechts, 4 per rij): {blad}")


def openbeelden(nummer: str) -> dict:
    """Leest een film van Beeld en Geluid op openbeelden.nl, met de licentie die de beheerder zelf vermeldt."""
    pagina = f"https://www.openbeelden.nl/media/{nummer}"
    t = open_url(pagina).decode("utf-8", "replace")
    vind = lambda patroon: plat((re.search(patroon, t, re.S) or [None, ""])[1])
    licentie = re.search(r'href="(https?://creativecommons\.org/[^"]+)"[^>]*rel="license"[^>]*>([^<]+)', html.unescape(t)) or re.search(r'rel="license"[^>]*href="(https?://creativecommons\.org/[^"]+)"[^>]*>([^<]+)', html.unescape(t))
    bestanden = re.findall(r"https?://[^\"'<> ;&]+\.(?:mpg|mpeg|mp4|ogv)", html.unescape(t))
    if not licentie or not bestanden:
        raise SystemExit(f"Op {pagina} staat geen duidelijke licentie of geen video. Overgeslagen.")
    adres, naam = licentie[1], plat(licentie[2])
    if "publicdomain" in adres:
        naam = "Public domain"
    elif m := re.search(r"/licenses/([a-z-]+)/([\d.]+)", adres):
        naam = f"CC {m[1].upper()} {m[2]}"
    return {
        "titel": vind(r"<title>(.*?)(?: - Open Beelden)?</title>"), "bronpagina": pagina, "maker": "Polygoon-Profilti, Beeld en Geluid" if "Polygoon" in t else "Beeld en Geluid",
        "bestandsUrl": sorted(bestanden, key=lambda b: (not re.search(r"\.mpe?g$", b), len(re.match(r"[\d.]*", b.rsplit("/", 1)[1])[0]), not b.endswith(".mp4")))[0], "licentie": naam, "licentieUrl": adres,
        "omschrijving": "", "datumOpname": "", "beperkingen": "", "vrij": bool(VRIJ.match(naam)) and not re.search(r"\b(nc|nd)\b", naam, re.I),
    }


def lijstpad(editie: str) -> Path:
    if not (BASIS / "afleveringen").is_dir() or not re.fullmatch(r"[\w-]+", editie):
        raise SystemExit("Onbekende editie.")
    return BASIS / "public" / "beeld" / editie / "beeld.json"


def meet(pad: Path) -> dict:
    s = json.loads(subprocess.run(["ffprobe", "-v", "error", "-select_streams", "v:0", "-show_entries", "stream=width,height:format=duration", "-of", "json", str(pad)], capture_output=True, text=True, check=True).stdout)
    return {"breedte": s["streams"][0]["width"], "hoogte": s["streams"][0]["height"], "duur": float(s["format"].get("duration", 0))}


def haal(a):
    pad = lijstpad(a.editie)
    if not re.fullmatch(r"[a-z0-9-]+", a.id):
        raise SystemExit("Gebruik voor de naam van het beeld alleen kleine letters, cijfers en streepjes.")
    if a.url:
        if not all((a.bronpagina, a.maker, a.licentie, a.licentieUrl)):
            raise SystemExit("Bij --url horen ook --bronpagina, --maker, --licentie en --licentieUrl.")
        g = {"titel": a.bestand, "bronpagina": a.bronpagina, "bestandsUrl": a.url, "maker": a.maker, "licentie": a.licentie, "licentieUrl": a.licentieUrl, "vrij": bool(VRIJ.match(a.licentie)), "datumOpname": "", "omschrijving": "", "beperkingen": ""}
    elif a.bestand.startswith("openbeelden:"):
        g = openbeelden(a.bestand.split(":")[1])
    else:
        titel = a.bestand if a.bestand.startswith("File:") else f"File:{a.bestand}"
        p = eerder_gevonden(titel) or api(titles=titel, **VELDEN).get("pages", [{}])[0]
        if not p.get("imageinfo"):
            raise SystemExit(f"{titel} bestaat niet op Wikimedia Commons.")
        g = gegevens(p)
    if not g["vrij"]:
        raise SystemExit(f"Overgeslagen, de licentie '{g['licentie'] or 'onbekend'}' staat publiceren en bewerken niet aantoonbaar toe.")
    ext = Path(urllib.parse.unquote(urllib.parse.urlparse(g["bestandsUrl"]).path)).suffix.lower()
    if ext not in VIDEO | FOTO:
        raise SystemExit(f"Bestandstype {ext} wordt niet ondersteund.")
    video = ext in VIDEO
    bron = BASIS / ".cache" / "beeld" / (hashlib.sha1(g["bestandsUrl"].encode()).hexdigest()[:16] + ext)
    bron.parent.mkdir(parents=True, exist_ok=True)
    if not bron.exists():
        print(f"Ophalen: {g['bestandsUrl']}")
        bron.write_bytes(open_url(g["bestandsUrl"]))
    pad.parent.mkdir(parents=True, exist_ok=True)
    doel = pad.parent / f"{a.id}{'.mp4' if video else '.jpg'}"
    uitsnede = f"crop={a.uitsnede}," if a.uitsnede else ""
    if video:
        # Eén vast fragment zonder geluid, zodat elke render exact dezelfde beelden gebruikt.
        starts, duren = [float(x) for x in a.start.split(",")], [float(x) for x in a.duur.split(",")]
        if len(starts) != len(duren):
            raise SystemExit("Geef bij meer stukken evenveel waarden voor --start als voor --duur.")
        invoer = [x for s_, d in zip(starts, duren) for x in ("-t", str(s_ + d + 1), "-i", str(bron))]
        n = len(starts)
        # Knippen op beeldtijd, want springen in oude MPEG-bestanden is niet nauwkeurig.
        # Oude video heeft vaak geen vierkante pixels, vandaar de correctie met sar.
        keten = "".join(f"[{i}:v:0]trim={starts[i]}:{starts[i] + duren[i]},setpts=PTS-STARTPTS,{uitsnede}scale='trunc(iw*sar/2)*2':ih,setsar=1,scale='min(1600,iw)':-2,fps=30,format=yuv420p[v{i}];" for i in range(n))
        keten += "".join(f"[v{i}]" for i in range(n)) + f"concat=n={n}:v=1:a=0[uit]"
        subprocess.run(["ffmpeg", "-v", "error", "-y", *invoer, "-an", "-filter_complex", keten, "-map", "[uit]", "-c:v", "libx264", "-crf", "18", "-g", "15", "-movflags", "+faststart", "-map_metadata", "-1", str(doel)], check=True)
        bewerking = "Fragment van " + " en van ".join(f"{s_:g} tot {s_ + d:g}" for s_, d in zip(starts, duren)) + " seconden, zonder geluid"
    else:
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", str(bron), "-vf", f"{uitsnede}scale='min(2400,iw)':-2,format=yuvj420p", "-frames:v", "1", "-q:v", "2", "-map_metadata", "-1", str(doel)], check=True)
        bewerking = "Verkleind"
    if a.uitsnede:
        bewerking += " en bijgesneden"
    lijst = json.loads(pad.read_text(encoding="utf-8")) if pad.exists() else {}
    credit = f"{a.maker or g['maker']}, {'publiek domein' if g['licentie'].lower().startswith('public') else g['licentie']}"
    lijst[a.id] = {
        "bestand": doel.name, "soort": "video" if video else "foto", **meet(doel), "titel": g["titel"], "bronpagina": g["bronpagina"],
        "bestandsUrl": g["bestandsUrl"], "maker": a.maker or g["maker"], "licentie": g["licentie"], "licentieUrl": g["licentieUrl"],
        "credit": a.credit or credit, "bewerking": f"{bewerking}. In de video bijgesneden tot het venster",
        "datumOpname": g["datumOpname"], "passage": a.passage, "reden": a.reden, "opgehaald": date.today().isoformat(),
        "sha256": hashlib.sha256(doel.read_bytes()).hexdigest(),
    }
    if not video:
        lijst[a.id].pop("duur")
    pad.write_text(json.dumps(lijst, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    print(f"Opgeslagen: {doel.relative_to(BASIS)} ({lijst[a.id]['breedte']}x{lijst[a.id]['hoogte']}), credit: {lijst[a.id]['credit']}")
    if re.search(r"by[ -]sa", g["licentie"], re.I):
        print("Let op, deze licentie vraagt dat een bewerking van het beeld onder dezelfde voorwaarden gedeeld mag worden. Kies liever CC0 of CC BY als dat er is.")
    if g["beperkingen"]:
        print(f"Let op, Commons noemt extra beperkingen: {g['beperkingen']}")


def controleer(a):
    pad = lijstpad(a.editie)
    lijst = json.loads(pad.read_text(encoding="utf-8")) if pad.exists() else {}
    fout = 0
    for naam, b in lijst.items():
        doel = pad.parent / b["bestand"]
        klopt = doel.exists() and hashlib.sha256(doel.read_bytes()).hexdigest() == b["sha256"]
        fout += not klopt
        print(f"{'OK  ' if klopt else 'FOUT'} {naam}: {b['licentie']}, {b['credit']}")
    print(f"{len(lijst)} beelden, {fout} met een probleem. De render gebruikt voor een beeld met een probleem het alternatief.")


p = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
s = p.add_subparsers(required=True)
z = s.add_parser("zoek")
z.add_argument("termen", nargs="+")
z.add_argument("--soort", choices=["foto", "video"])
z.add_argument("--aantal", type=int, default=8)
z.add_argument("--overzicht", action="store_true", help="maakt ook een blad met voorbeelden")
z.set_defaults(doe=zoek)
h = s.add_parser("haal")
h.add_argument("editie")
h.add_argument("id")
h.add_argument("bestand", help="titel op Wikimedia Commons, openbeelden:<nummer>, of een korte omschrijving bij --url")
h.add_argument("--passage", required=True, help="de gesproken passage waarvoor dit beeld is gekozen")
h.add_argument("--reden", required=True, help="waarom dit beeld klopt en past")
h.add_argument("--start", default="0", help="beginpunt in seconden, meer stukken met een komma")
h.add_argument("--duur", default="6")
h.add_argument("--uitsnede", help="breedte:hoogte:x:y in pixels van het origineel")
for naam in ("url", "bronpagina", "maker", "licentie", "licentieUrl", "credit"):
    h.add_argument(f"--{naam}")
h.set_defaults(doe=haal)
c = s.add_parser("controleer")
c.add_argument("editie")
c.set_defaults(doe=controleer)
if __name__ == "__main__":
    a = p.parse_args()
    a.doe(a)
