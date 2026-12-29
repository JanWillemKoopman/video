"""Maakt met Piper de voice-over en meet per woord wanneer het klinkt.

    python scripts/spraak.py afleveringen/<naam>.json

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
    return woord.replace(kern, lijst[kern], 1) if kern in lijst else woord


def foneemgroepen(uitlijning):
    """Splitst de uitlijning van één zin in woorden: (begin, eind) in samples."""
    groepen, plek, begin = [], 0, None
    eind = 0
    for deel in uitlijning:
        n = int(deel.num_samples)
        if deel.phoneme in ("^", "$", "_", ".", ",", "!", "?", ";", ":"):
            pass
        elif deel.phoneme == " ":
            if begin is not None:
                groepen.append((begin, eind))
            begin = None
        else:
            begin = plek if begin is None else begin
            eind = plek + n
        plek += n
    if begin is not None:
        groepen.append((begin, eind))
    return groepen


def verdeel(woorden: list[str], groepen, stem, vormen: list[str]):
    """Koppelt gesproken woorden aan schermwoorden.

    Een schermwoord kan uit meer gesproken woorden bestaan (BNG wordt 'bee en gee') en
    espeak plakt soms korte woorden aan elkaar. Dan verdelen we binnen die groep naar
    het aantal klanken.
    """
    aantallen = [max(1, sum(1 for z in stem.phonemize(v) for f in "".join(z).split() if re.search(r"\w", f))) for v in vormen]
    if sum(aantallen) == len(groepen):
        uit, i = [], 0
        for n in aantallen:
            uit.append((groepen[i][0], groepen[i + n - 1][1]))
            i += n
        return uit, True
    klanken = [max(1, sum(len(z) for z in stem.phonemize(v))) for v in vormen]
    begin, eind = groepen[0][0], groepen[-1][1]
    grens = begin + np.cumsum([0] + klanken) / sum(klanken) * (eind - begin)
    return [(int(grens[i]), int(grens[i + 1])) for i in range(len(woorden))], False


def main(invoer: Path):
    import onnxruntime
    from piper_tts import PiperVoice
    from piper_tts.config import SynthesisConfig

    aflevering = lees(invoer)
    instelling = {**lees(BASIS / "config" / "stem.json"), **aflevering.get("stem", {})}
    uitspraak = {**lees(BASIS / "config" / "uitspraak.json"), **aflevering.get("uitspraak", {})}
    werk = BASIS / "public" / "werk" / invoer.stem
    werk.mkdir(parents=True, exist_ok=True)

    model = haal_stem(instelling)
    # Vaste toevalsreeks vóór het laden, zodat dezelfde tekst steeds dezelfde audio geeft.
    onnxruntime.set_seed(instelling["toevalsgetal"])
    stem = PiperVoice.load(str(model), include_alignments=True)
    opties = SynthesisConfig(
        length_scale=instelling["tempo"],
        noise_scale=instelling["variatie"],
        noise_w_scale=instelling["ritmevariatie"],
        normalize_audio=False,
    )
    hz = stem.config.sample_rate
    stil = lambda s: np.zeros(int(s * hz), np.float32)

    stukken, plek = [stil(aflevering.get("aanloop", 0.6))], 0
    plek = len(stukken[0])
    segmenten, waarschuwing = [], []
    for scene in aflevering["scenes"]:
        scene_begin = plek / hz
        zinnen = []
        for nr, zin in enumerate(scene["zinnen"]):
            tekst = zin["tekst"]
            woorden = tekst.split()
            lijst = {**uitspraak, **zin.get("uitspraak", {})}
            vormen = [spreekvorm(w, lijst) for w in woorden]
            zegwijze = zin.get("voordracht")
            eigen = opties if zegwijze is None else SynthesisConfig(
                length_scale=instelling["tempo"] * (VOORDRACHT[zegwijze] if isinstance(zegwijze, str) else zegwijze),
                noise_scale=instelling["variatie"],
                noise_w_scale=instelling["ritmevariatie"],
                normalize_audio=False,
            )
            delen = list(stem.synthesize(" ".join(vormen), eigen, include_alignments=True))
            uitlijning = [u for d in delen for u in d.phoneme_alignments]
            audio = np.concatenate([d.audio_float_array for d in delen]).astype(np.float32)
            groepen, schuif = [], 0
            for d in delen:
                groepen += [(a + schuif, b + schuif) for a, b in foneemgroepen(d.phoneme_alignments)]
                schuif += len(d.audio_float_array)
            tijden, exact = verdeel(woorden, groepen, stem, vormen)
            if not exact:
                waarschuwing.append(tekst)
            for w, (a, b) in zip(woorden, tijden):
                if kaal(w) in zin.get("nadruk", []):
                    zacht = int(0.03 * hz)
                    bult = np.interp(np.arange(len(audio)), [a - zacht, a + zacht, b - zacht, b + zacht], [0, NADRUK, NADRUK, 0])
                    audio = audio * (10 ** (bult / 20)).astype(np.float32)
            # Stilte die het model zelf voor en na de zin zet inkorten; wij bepalen de pauze.
            voor, na = max(0, tijden[0][0] - int(0.05 * hz)), min(len(audio), tijden[-1][1] + int(0.14 * hz))
            audio = audio[voor:na].copy()
            rand = int(0.012 * hz)
            audio[:rand] *= np.linspace(0, 1, rand)
            audio[-rand:] *= np.linspace(1, 0, rand)
            begin = plek / hz
            stukken.append(audio)
            zinnen.append({
                "tekst": tekst,
                "begin": round(begin, 3),
                "eind": round(begin + len(audio) / hz, 3),
                "woorden": [
                    {"woord": w, "begin": round((plek + a - voor) / hz, 3), "eind": round((plek + b - voor) / hz, 3)}
                    for w, (a, b) in zip(woorden, tijden)
                ],
            })
            plek += len(audio)
            pauze = zin.get("pauze", instelling["pauzeTussenZinnen"])
            if nr == len(scene["zinnen"]) - 1:
                pauze = scene.get("pauzeNa", pauze)
            stukken.append(stil(pauze))
            plek += len(stukken[-1])
        segmenten.append({"id": scene["id"], "begin": round(scene_begin, 3), "eind": round(plek / hz, 3), "zinnen": zinnen})

    stukken.append(stil(aflevering.get("uitloop", 1.5)))
    geluid = np.concatenate(stukken)
    geluid = geluid / max(1e-6, np.abs(geluid).max()) * 0.7
    ruw, wav = werk / "ruw.wav", werk / "voice-over.wav"
    with wave.open(str(ruw), "wb") as f:
        f.setnchannels(1)
        f.setsampwidth(2)
        f.setframerate(hz)
        f.writeframes((geluid * 32767).astype(np.int16).tobytes())
    # Vaste versterking naar het doelniveau, zonder vervorming van de dynamiek.
    lufs = meet_lufs(ruw)
    winst = instelling["doelLufs"] - lufs
    subprocess.run(["ffmpeg", "-v", "error", "-y", "-i", ruw, "-af",
                    f"volume={winst:.2f}dB,alimiter=limit=0.84:level=false", "-ar", "48000", "-c:a", "pcm_s16le", wav], check=True)
    ruw.unlink()

    mix = werk / "mix.wav"
    mix.unlink(missing_ok=True)
    effecten = montage.meng(aflevering, segmenten, wav, mix) if any(s.get("geluiden") for s in aflevering["scenes"]) else 0
    (werk / "tijdlijn.json").write_text(json.dumps({
        "aflevering": invoer.stem,
        "stem": instelling["stem"],
        "audio": f"werk/{invoer.stem}/voice-over.wav",
        **({"mix": f"werk/{invoer.stem}/mix.wav"} if effecten else {}),
        "duur": round(len(geluid) / hz, 3),
        "scenes": segmenten,
    }, ensure_ascii=False, indent=1), encoding="utf-8")
    (werk / "aflevering.json").write_text(invoer.read_text(encoding="utf-8"), encoding="utf-8")
    spraak = sum(z["eind"] - z["begin"] for s in segmenten for z in s["zinnen"])
    print(f"{wav.relative_to(BASIS)}: {len(geluid) / hz:.2f} s totaal, {spraak:.2f} s spraak{f', {effecten} geluidseffecten in mix.wav' if effecten else ''}")
    for zin in waarschuwing:
        print(f"Let op, woordtijden geschat in plaats van gemeten: {zin}")


def meet_lufs(pad: Path) -> float:
    uit = subprocess.run(["ffmpeg", "-hide_banner", "-i", pad, "-af", "ebur128", "-f", "null", "-"], capture_output=True, text=True).stderr
    return float(re.findall(r"I:\s+(-?[\d.]+) LUFS", uit)[-1])


if __name__ == "__main__":
    main(Path(sys.argv[1]).resolve())
