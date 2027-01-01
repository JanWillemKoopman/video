"""Maakt met Piper of Kokoro de voice-over en meet per woord wanneer het klinkt.

    python scripts/spraak.py afleveringen/<naam>.json

    python scripts/spraak.py afleveringen/<naam>.json --vast      (legt stem en woordtijden vast in opname/<naam>/)
    python scripts/spraak.py afleveringen/<naam>.json --opnieuw   (maakt een nieuwe stem, ook als er een vaste is)

Een vaste stem wordt bij elke volgende keer gebruikt zolang de gesproken tekst gelijk is, ook op een andere machine
en ook als de algemene stem of uitspraak later verandert.

Schrijft public/werk/<naam>/voice-over.wav en tijdlijn.json. De woordtijden komen
uit de duurvoorspelling van het stemmodel zelf (foneemuitlijning), dus uit de audio
zoals die echt is gegenereerd.
"""
import hashlib
import json
import re
import subprocess
import sys
import urllib.request
import wave
from pathlib import Path

import numpy as np

import geluid as montage
from branding import einde
from formaat import formaat, grens, keur_duur, stilte, wissel

BASIS = Path(__file__).resolve().parent.parent
# Tempo van een zin, als factor op de stem. De toon volgt uit de tekst. Gemeten bij deze stem: met een vraagteken stijgt
# het einde van de zin ongeveer vijf halve tonen, met een punt daalt het. Meer toeval in het model verandert de toon niet.
VOORDRACHT = {"vlot": 0.94, "rustig": 1.05, "gevolg": 1.07}
# Zoveel harder klinkt een woord met nadruk, in decibel.
NADRUK = 2.5
MODELLEN = BASIS / ".cache" / "piper"


def lees(pad: Path):
    return json.loads(pad.read_text(encoding="utf-8"))


def haal_stem(instelling: dict) -> Path:
    """Downloadt het stemmodel als het er nog niet is en controleert de inhoud."""
    stem = instelling["stem"]
    taal, naam, kwaliteit = stem.split("-")
    MODELLEN.mkdir(parents=True, exist_ok=True)
    for bestand in (f"{stem}.onnx", f"{stem}.onnx.json"):
        doel = MODELLEN / bestand
        if not doel.exists():
            url = f"{instelling['bron']}/{taal[:2]}/{taal}/{naam}/{kwaliteit}/{bestand}"
            print(f"Stem ophalen: {url}")
            tijdelijk = doel.with_suffix(".deel")
            urllib.request.urlretrieve(url, tijdelijk)
            tijdelijk.rename(doel)
        verwacht = instelling.get("sha256", {}).get(bestand)
        if verwacht and hashlib.sha256(doel.read_bytes()).hexdigest() != verwacht:
            raise SystemExit(f"{doel} heeft een onverwachte inhoud. Verwijder het bestand en probeer opnieuw.")
    return MODELLEN / f"{stem}.onnx"


def kaal(woord: str) -> str:
    return re.sub(r"^[^\w]+|[^\w]+$", "", woord)


def spreekvorm(woord: str, lijst: dict) -> str:
    """Vervangt een woord door de uitgesproken vorm, leestekens blijven staan."""
    kern = kaal(woord)
    if kern not in lijst:
        return woord
    vorm = woord.replace(kern, lijst[kern], 1)
    # Een losse dubbele punt na een eigen uitspraak leest espeak voor als "colon". Een komma geeft dezelfde adem.
    return re.sub(r"\]\][:;]$", "]],", vorm)


def foneemgroepen(uitlijning):
    """Splitst de uitlijning van één zin in woorden: (begin, eind, klanken), met begin en eind in samples."""
    groepen, plek, begin, klank = [], 0, None, ""
    eind = 0
    for deel in uitlijning:
        n = int(deel.num_samples)
        if deel.phoneme in ("^", "$", "_", ".", ",", "!", "?", ";", ":"):
            pass
        elif deel.phoneme == " ":
            if begin is not None:
                groepen.append((begin, eind, klank))
            begin, klank = None, ""
        else:
            begin = plek if begin is None else begin
            eind = plek + n
            klank += deel.phoneme
        plek += n
    if begin is not None:
        groepen.append((begin, eind, klank))
    return groepen


def klinkt(tekst: str) -> str:
    """Alleen de klanken, zonder klemtoon, lengte en leestekens."""
    return re.sub(r"[^\w]|[ˈˌːʲ]", "", tekst)


def verschil(a: str, b: str) -> int:
    """Hoeveel klanken er anders zijn."""
    rij = list(range(len(b) + 1))
    for i, x in enumerate(a, 1):
        vorige, rij[0] = rij[0], i
        for j, y in enumerate(b, 1):
            vorige, rij[j] = rij[j], min(rij[j] + 1, rij[j - 1] + 1, vorige + (x != y))
    return rij[-1]


def leg_naast(klanken: list[list[str]], groepen):
    """Legt de woorden naast de gemeten groepen. `klanken` bevat per woord zijn gesproken delen.

    Een woord krijgt één of meer groepen, of tot vier woorden delen er één omdat espeak ze aan elkaar plakt, zoals "of the".
    Alleen binnen zo'n gedeelde groep wordt geschat. Geeft (tijden, zeker) terug, of None als de zin niet past.
    """
    W, G = len(klanken), len(groepen)
    beste = {(0, 0): (0, None)}
    for i in range(W + 1):
        for j in range(G + 1):
            if (i, j) not in beste or i == W:
                continue
            kosten = beste[i, j][0]
            opties = [(1, n) for n in range(1, len(klanken[i]) + 1)] + [(k, 1) for k in range(2, 5)]
            for k, n in opties:
                if i + k > W or j + n > G:
                    continue
                nieuw = kosten + verschil("".join("".join(x) for x in klanken[i:i + k]), "".join(klinkt(g[2]) for g in groepen[j:j + n]))
                if (i + k, j + n) not in beste or nieuw < beste[i + k, j + n][0]:
                    beste[i + k, j + n] = (nieuw, (i, j))
    totaal = sum(len(x) for w in klanken for x in w)
    if (W, G) not in beste or beste[W, G][0] > totaal * 0.35:
        return None
    stappen, plek = [], (W, G)
    while plek != (0, 0):
        vorige = beste[plek][1]
        stappen.append((vorige, plek))
        plek = vorige
    tijden = []
    for (i, j), (i2, j2) in reversed(stappen):
        begin, eind = groepen[j][0], groepen[j2 - 1][1]
        maat = [max(1, sum(map(len, w))) for w in klanken[i:i2]]
        grens = begin + np.cumsum([0] + maat) / sum(maat) * (eind - begin)
        tijden += [(int(grens[q]), int(grens[q + 1])) for q in range(i2 - i)]
    return tijden


def verdeel(woorden: list[str], groepen, stem, vormen: list[str]):
    """Koppelt gesproken woorden aan schermwoorden.

    Een schermwoord kan uit meer gesproken woorden bestaan (BNG wordt 'bee en gee') en
    espeak plakt soms korte woorden aan elkaar. Dan verdelen we alleen binnen die groep naar
    het aantal klanken. Pas als dat ook niet past, wordt de hele zin geschat.
    """
    aantallen = [max(1, sum(1 for z in stem.phonemize(v) for f in "".join(z).split() if re.search(r"\w", f))) for v in vormen]
    if sum(aantallen) == len(groepen):
        uit, i = [], 0
        for n in aantallen:
            uit.append((groepen[i][0], groepen[i + n - 1][1]))
            i += n
        return uit, True
    naast = leg_naast([[klinkt(f) for z in stem.phonemize(v) for f in "".join(z).split() if klinkt(f)] or ["ə"] for v in vormen], groepen)
    if naast:
        return naast, True
    klanken = [max(1, sum(len(z) for z in stem.phonemize(v))) for v in vormen]
    begin, eind = groepen[0][0], groepen[-1][1]
    grens = begin + np.cumsum([0] + klanken) / sum(klanken) * (eind - begin)
    return [(int(grens[i]), int(grens[i + 1])) for i in range(len(woorden))], False


def vingerafdruk(aflevering: dict) -> str:
    """Alles in de aflevering zelf wat je hoort van de stem. Beeld, camera en geluidseffecten tellen niet mee."""
    zin = lambda z: {k: z[k] for k in ("tekst", "uitspraak", "pauze", "voordracht", "nadruk", "origineel") if k in z}
    # De tijd van een wissel zit in de stem zelf. Afleveringen zonder intro en wissels houden hun oude vingerafdruk.
    tijd = lambda i, s: {"wissel": list(wissel(aflevering, i).values())} if "wissel" in s else {}
    deel = {**{k: aflevering[k] for k in ("stem", "uitspraak", "aanloop", "uitloop", "taal", "audiobranding") if k in aflevering},
            **({"intro": aflevering["intro"].get("zegt")} if "intro" in aflevering else {}), **({"direct": stilte(aflevering)} if stilte(aflevering) else {}),
            "scenes": [{"id": s["id"], "pauzeNa": s.get("pauzeNa"), **tijd(i, s), "zinnen": [zin(z) for z in s["zinnen"]]} for i, s in enumerate(aflevering["scenes"])]}
    return hashlib.sha256(json.dumps(deel, sort_keys=True, ensure_ascii=False).encode()).hexdigest()


def standaard(aflevering: dict) -> bool:
    """Zelfde regel als isStandaard in src/aflevering.ts."""
    return aflevering["soort"] == "nieuws" and aflevering.get("werkwijze", 1) >= 2 and "proefscene" not in aflevering


def rond_af(invoer: Path, aflevering: dict, stemnaam: str, segmenten: list, duur: float, vast: bool, hergebruikt: bool, intro: dict | None = None):
    """Mengt de geluidseffecten, schrijft de tijdlijn en legt de stem vast als dat gevraagd is."""
    naam = invoer.stem
    werk = BASIS / "public" / "werk" / naam
    wav, mix, opname = werk / "voice-over.wav", werk / "mix.wav", BASIS / "opname" / naam
    mix.unlink(missing_ok=True)
    effecten = montage.meng(aflevering, segmenten, wav, mix) if any(g["soort"] in montage.OUD for s in aflevering["scenes"] for g in s.get("geluiden", [])) else 0
    (werk / "tijdlijn.json").write_text(json.dumps({
        "aflevering": naam,
        "stem": stemnaam,
        "audio": f"werk/{naam}/voice-over.wav",
        **({"mix": f"werk/{naam}/mix.wav"} if effecten else {}),
        "duur": duur,
        **({"intro": intro} if intro else {}),
        "scenes": segmenten,
    }, ensure_ascii=False, indent=1), encoding="utf-8")
    (werk / "aflevering.json").write_text(invoer.read_text(encoding="utf-8"), encoding="utf-8")
    spraak = sum(z["eind"] - z["begin"] for s in segmenten for z in s["zinnen"])
    print(f"{wav.relative_to(BASIS)}: {duur:.2f} s totaal, {spraak:.2f} s spraak{f', {effecten} geluidseffecten in mix.wav' if effecten else ''}{', vastgelegde stem gebruikt' if hergebruikt else ''}")
    if not standaard(aflevering):
        if vast:
            raise SystemExit("Alleen een gewone nieuwe aflevering krijgt een vaste stem.")
        return
    # De twee slotzinnen horen bij de outro en niet bij het laatste bericht, zoals in src/tijdsbudget.ts.
    slot = segmenten[-1]["eind"] if not formaat(aflevering) else segmenten[-1]["zinnen"][-2]["begin"] - (aflevering.get("volg") or {}).get("eerder", 0)
    print("Per bericht: " + ", ".join(f"{s['id']} {min(s['eind'], slot) - s['begin']:.1f} s" for s in segmenten) + (f", outro {duur - slot:.1f} s" if formaat(aflevering) else ""))
    if regel := keur_duur(aflevering, duur):
        print(regel)
    if (hooguit := grens(aflevering)) and duur > hooguit:
        raise SystemExit(f"Te lang, hooguit {hooguit} s. Schrap inhoud bij het bericht dat het minst verliest en verhoog niet het tempo.")
    if vast and not hergebruikt:
        opname.mkdir(parents=True, exist_ok=True)
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", wav, "-c:a", "flac", "-compression_level", "8", "-map_metadata", "-1", opname / "voice-over.flac"], check=True)
        (opname / "tijdlijn.json").write_text(json.dumps({"vingerafdruk": vingerafdruk(aflevering), "stem": stemnaam, "duur": duur, **({"intro": intro} if intro else {}), "scenes": segmenten}, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
        print(f"Stem en woordtijden vastgelegd in {opname.relative_to(BASIS)}/. Zet die map in git.")


def met_vaste_vlucht(aflevering: dict, bewaard: dict) -> dict:
    """Bij de automatische camera is de stem de baas over de vlucht: een iets andere aankomst mag de opname niet verouderen."""
    if "cameravoering" not in aflevering or len(aflevering["scenes"]) != len(bewaard["scenes"]):
        return aflevering
    scenes = []
    for nummer, (scene, oud) in enumerate(zip(aflevering["scenes"], bewaard["scenes"])):
        if "wissel" in scene and "vlucht" not in scene["wissel"]:
            gemeten = round(oud["zinnen"][0]["begin"] - oud["begin"], 1)
            scene = {**scene, "wissel": {"rust": wissel(aflevering, nummer)["rust"], **scene["wissel"], "vlucht": gemeten}}
        scenes.append(scene)
    return {**aflevering, "scenes": scenes}


def main(invoer: Path, vast: bool = False, opnieuw: bool = False):
    aflevering = lees(invoer)
    opname = BASIS / "opname" / invoer.stem
    if (opname / "tijdlijn.json").exists() and not opnieuw:
        bewaard = lees(opname / "tijdlijn.json")
        if bewaard["vingerafdruk"] in (vingerafdruk(aflevering), vingerafdruk(met_vaste_vlucht(aflevering, bewaard))):
            wav = BASIS / "public" / "werk" / invoer.stem / "voice-over.wav"
            wav.parent.mkdir(parents=True, exist_ok=True)
            subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", opname / "voice-over.flac", "-c:a", "pcm_s16le", wav], check=True)
            return rond_af(invoer, aflevering, bewaard["stem"], bewaard["scenes"], bewaard["duur"], vast, True, bewaard.get("intro"))
        print("LET OP, de gesproken tekst is veranderd sinds de stem is vastgelegd. Er komt een nieuwe stem. Leg die met --vast opnieuw vast.")

    staart = "-en" if aflevering.get("taal") == "en" else ""
    eigen_stem = aflevering.get("stem", {})
    # Welke stem standaard spreekt, staat in config/stem-en.json. Een aflevering die "motor" noemt, begint bij het bestand van die motor.
    bestand = f"stem{staart}-{eigen_stem['motor']}.json" if eigen_stem.get("motor", "piper") != "piper" else f"stem{staart}.json"
    instelling = {**lees(BASIS / "config" / bestand), **eigen_stem}
    uitspraak = {**lees(BASIS / "config" / f"uitspraak{staart}.json"), **instelling.get("uitspraak", {}), **aflevering.get("uitspraak", {})}
    werk = BASIS / "public" / "werk" / invoer.stem
    werk.mkdir(parents=True, exist_ok=True)

    segmenten, waarschuwing = [], []
    kokoro = instelling.get("motor", "piper") == "kokoro"
    tempo = lambda zin: instelling["tempo"] * (1 if (z := zin.get("voordracht")) is None else VOORDRACHT[z] if isinstance(z, str) else z)
    if kokoro:
        from kokoro import HZ as hz, Kokoro, blokken
        stem = Kokoro(instelling)
    else:
        import onnxruntime
        from piper_tts import PiperVoice
        from piper_tts.config import SynthesisConfig
        model = haal_stem(instelling)
        # Vaste toevalsreeks vóór het laden, zodat dezelfde tekst steeds dezelfde audio geeft.
        onnxruntime.set_seed(instelling["toevalsgetal"])
        stem = PiperVoice.load(str(model), include_alignments=True)
        hz = stem.config.sample_rate
    stil = lambda s: np.zeros(int(s * hz), np.float32)
    vormen_van = lambda zin: [spreekvorm(w, {**uitspraak, **zin.get("uitspraak", {})}) for w in zin["tekst"].split()]

    def werk_af(zin: dict, audio: np.ndarray, groepen: list, voor_grens: int = 0, na_grens: int | None = None) -> tuple[np.ndarray, list]:
        """Zet de woorden op de klok, geeft nadruk en knipt de stilte van het model weg. Geeft het geluid en per woord het begin en eind in samples."""
        woorden = zin["tekst"].split()
        tijden, exact = verdeel(woorden, groepen, stem, vormen_van(zin))
        if not exact:
            waarschuwing.append(zin["tekst"])
        for w, (a, b) in zip(woorden, tijden):
            if kaal(w) in zin.get("nadruk", []):
                zacht = int(0.03 * hz)
                bult = np.interp(np.arange(len(audio)), [a - zacht, a + zacht, b - zacht, b + zacht], [0, NADRUK, NADRUK, 0])
                audio = audio * (10 ** (bult / 20)).astype(np.float32)
        # Stilte die het model zelf voor en na de zin zet inkorten; wij bepalen de pauze.
        voor, na = max(voor_grens, tijden[0][0] - int(0.05 * hz)), min(len(audio) if na_grens is None else na_grens, tijden[-1][1] + int(0.14 * hz))
        audio = audio[voor:na].copy()
        rand = int(0.012 * hz)
        audio[:rand] *= np.linspace(0, 1, rand)
        audio[-rand:] *= np.linspace(1, 0, rand)
        return audio, [(w, a - voor, b - voor) for w, (a, b) in zip(woorden, tijden)]

    def spreek(zin: dict) -> tuple[np.ndarray, list]:
        """Eén zin met Piper."""
        opties = SynthesisConfig(length_scale=tempo(zin), noise_scale=instelling["variatie"], noise_w_scale=instelling["ritmevariatie"], normalize_audio=False)
        delen = list(stem.synthesize(" ".join(vormen_van(zin)), opties, include_alignments=True))
        audio = np.concatenate([d.audio_float_array for d in delen]).astype(np.float32)
        groepen, schuif = [], 0
        for d in delen:
            groepen += [(a + schuif, b + schuif, k) for a, b, k in foneemgroepen(d.phoneme_alignments)]
            schuif += len(d.audio_float_array)
        return werk_af(zin, audio, groepen)

    def origineel(zin: dict) -> tuple[np.ndarray, list]:
        """Een uitspraak van een betrokkene. De nieuwslezer zwijgt, het geluid komt uit de clip zelf, zie src/geluid.ts."""
        o = zin["origineel"]
        woorden = zin["tekst"].split()
        begin = o.get("woorden") or list(np.linspace(0, o["duur"], len(woorden), endpoint=False))
        if len(begin) != len(woorden):
            raise SystemExit(f"Uitspraak \"{zin['tekst']}\": {len(begin)} woordtijden bij {len(woorden)} woorden.")
        tijden = [*begin, o["duur"]]
        return stil(o["duur"]), [(w, int(tijden[i] * hz), int(tijden[i + 1] * hz)) for i, w in enumerate(woorden)]

    def spreek_alles(zinnen: list[dict]) -> list[tuple[np.ndarray, list]]:
        """Alle zinnen van een bericht. Piper doet ze los, Kokoro zoveel mogelijk achter elkaar zodat de toon doorloopt."""
        if not kokoro:
            return [origineel(z) if "origineel" in z else spreek(z) for z in zinnen]
        uit: list = [origineel(z) if "origineel" in z else None for z in zinnen]
        teksten = [" ".join(vormen_van(z)) for z in zinnen]
        lengtes = [10 ** 6 if "origineel" in z else len("".join("".join(x) for x in stem.phonemize(t))) for z, t in zip(zinnen, teksten)]
        for blok in blokken(lengtes, [tempo(z) for z in zinnen]):
            if uit[blok[0]] is not None:
                continue
            audio, groepen = stem.spreek([teksten[i] for i in blok], tempo(zinnen[blok[0]]))
            # Tussen twee zinnen ligt de knip halverwege de adem van het model.
            knip = [0, *((groepen[k][-1][1] + groepen[k + 1][0][0]) // 2 for k in range(len(blok) - 1)), len(audio)]
            for k, i in enumerate(blok):
                uit[i] = werk_af(zinnen[i], audio, groepen[k], knip[k], knip[k + 1])
        return uit

    def op_klok(tekst: str, audio: np.ndarray, woorden: list, plek: int, bite: dict | None = None) -> dict:
        return {
            "tekst": tekst,
            "begin": round(plek / hz, 3),
            "eind": round(plek / hz + len(audio) / hz, 3),
            "woorden": [{"woord": w, "begin": round((plek + a) / hz, 3), "eind": round((plek + b) / hz, 3)} for w, a, b in woorden],
            **({"origineel": {k: bite[k] for k in ("beeld", "taal") if k in bite}} if bite else {}),
        }

    stukken, intro = [stil(aflevering.get("aanloop", 0.6))], None
    if "intro" in aflevering:
        # De intro duurt zo lang als "aanloop" en nooit korter dan de gesproken serienaam.
        intro = {"begin": 0, "eind": 0, "zinnen": []}
        if stilte(aflevering):
            # De film begint meteen met de wereldbol of het nieuwsbeeld. De serienaam wordt niet uitgesproken.
            stukken = []
        elif zegt := aflevering["intro"].get("zegt"):
            voor = stil(0.15)
            audio, woorden = spreek_alles([{"tekst": zegt}])[0]
            stukken = [voor, audio, stil(max(0.25, aflevering.get("aanloop", 0.6) - (len(voor) + len(audio)) / hz))]
            intro["zinnen"].append(op_klok(zegt, audio, woorden, len(voor)))
        intro["eind"] = round(sum(map(len, stukken)) / hz, 3)
        if opening := aflevering["intro"].get("opening"):
            intro["venster"] = formaat(aflevering)["openingen"][opening]["venster"]
    plek = sum(map(len, stukken))
    for nummer, scene in enumerate(aflevering["scenes"]):
        scene_begin = plek / hz
        zinnen = []
        if "wissel" in scene:
            # De camera vliegt en de kop komt op. Pas daarna begint de stem aan het nieuwe bericht.
            stukken.append(stil((stilte(aflevering) if nummer == 0 else None) or wissel(aflevering, nummer)["vlucht"]))
            plek += len(stukken[-1])
        volgende = aflevering["scenes"][nummer + 1] if nummer + 1 < len(aflevering["scenes"]) else {}
        for nr, (zin, (audio, woorden)) in enumerate(zip(scene["zinnen"], spreek_alles(scene["zinnen"]))):
            stukken.append(audio)
            zinnen.append(op_klok(zin["tekst"], audio, woorden, plek, zin.get("origineel")))
            plek += len(audio)
            pauze = zin.get("pauze", instelling["pauzeTussenZinnen"])
            if nr == len(scene["zinnen"]) - 1:
                pauze = wissel(aflevering, nummer + 1)["rust"] if "wissel" in volgende else scene.get("pauzeNa", pauze)
            stukken.append(stil(pauze))
            plek += len(stukken[-1])
        segmenten.append({"id": scene["id"], "begin": round(scene_begin, 3), "eind": round(plek / hz, 3), "zinnen": zinnen})

    stukken.append(stil(aflevering.get("uitloop", 1.5)))
    # Met een eigen audio-identiteit loopt de film door tot de outro is uitgeklonken, hoe snel de stem ook spreekt.
    if (tekort := einde(aflevering, segmenten) - sum(map(len, stukken)) / hz) > 0:
        stukken.append(stil(tekort))
    geluid = np.concatenate(stukken)
    geluid = geluid / max(1e-6, np.abs(geluid).max()) * 0.7
    ruw, wav = werk / "ruw.wav", werk / "voice-over.wav"
    with wave.open(str(ruw), "wb") as f:
        f.setnchannels(1)
        f.setsampwidth(2)
        f.setframerate(hz)
        f.writeframes((geluid * 32767).astype(np.int16).tobytes())
    # Vaste versterking naar het doelniveau, zonder vervorming van de dynamiek.
    # "klank" is een lichte afwerking, bijvoorbeeld een laagafkap en een zachte compressor. Zonder die regel verandert er niets.
    if klank := instelling.get("klank"):
        kaal_wav = ruw.with_name("kaal.wav")
        ruw.rename(kaal_wav)
        subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", kaal_wav, "-af", klank, "-c:a", "pcm_s16le", ruw], check=True)
        kaal_wav.unlink()
    lufs = meet_lufs(ruw)
    winst = instelling["doelLufs"] - lufs
    # Kokoro spreekt op 24 kHz. Omzetten na het begrenzen geeft nieuwe pieken, bij Heart tot 0,98. Piper houdt de oude volgorde, zodat eerdere films gelijk blijven.
    omzetten = "aresample=48000," if kokoro else ""
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", ruw, "-af",
                    f"volume={winst:.2f}dB,{omzetten}alimiter=limit=0.84:level=false", "-ar", "48000", "-c:a", "pcm_s16le", wav], check=True)
    ruw.unlink()

    for zin in waarschuwing:
        print(f"Let op, woordtijden geschat in plaats van gemeten: {zin}")
    rond_af(invoer, aflevering, f"Kokoro {instelling['stem']}" if kokoro else instelling["stem"], segmenten, round(len(geluid) / hz, 3), vast, False, intro)


def meet_lufs(pad: Path) -> float:
    uit = subprocess.run(["ffmpeg", "-hide_banner", "-i", pad, "-af", "ebur128", "-f", "null", "-"], capture_output=True, text=True).stderr
    return float(re.findall(r"I:\s+(-?[\d.]+) LUFS", uit)[-1])


if __name__ == "__main__":
    main(Path(next(a for a in sys.argv[1:] if not a.startswith("--"))).resolve(), "--vast" in sys.argv, "--opnieuw" in sys.argv)
