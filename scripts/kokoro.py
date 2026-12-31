"""De tweede stemgenerator, Kokoro-82M. Gratis, lokaal en onder Apache 2.0, dus zonder account of kosten per aflevering.

Een aflevering kiest hem met "stem": {"motor": "kokoro", ...}, zie config/stem-en-kokoro.json en docs/regie.md. De klas hieronder
geeft spraak.py hetzelfde als Piper: geluid plus de duur van elke klank, dus de woordtijden zijn gemeten en niet geschat.
Het verschil dat je hoort: meer zinnen gaan samen naar het model, zodat de toon over zinnen heen doorloopt.
"""
import hashlib
import json
import re
import urllib.request
from pathlib import Path

import numpy as np

BASIS = Path(__file__).resolve().parent.parent
MODELLEN = BASIS / ".cache" / "kokoro"
HZ = 24000
# Het model rekent in stappen van zoveel samples.
STAP = 600
# De naam van de rekenstap waar de duur per klank uit komt. De gewone uitvoer bevat alleen het geluid.
DUUR = "/encoder/Clip_output_0"
# Langer dan dit gaat de uitspraak achteruit. De harde grens van het model is 510.
MEEST = 380
KLANKEN = json.loads((BASIS / "config" / "kokoro-klanken.json").read_text(encoding="utf-8"))
# espeak schrijft een paar klanken anders op dan het model ze heeft geleerd.
ANDERS = [("aɪ", "I"), ("aʊ", "W"), ("dʒ", "ʤ"), ("eɪ", "A"), ("tʃ", "ʧ"), ("ɔɪ", "Y"), ("əʊ", "O"), ("oʊ", "O"), ("əl", "ᵊl"), ("ɚ", "əɹ"), ("ɜː", "ɜɹ"), ("r", "ɹ"), ("ɐ", "ə"), ("ː", "")]


def haal(instelling: dict) -> tuple[Path, Path]:
    """Downloadt model en stemmen, controleert de inhoud en zet er één keer de duur per klank als uitvoer bij."""
    MODELLEN.mkdir(parents=True, exist_ok=True)
    for bestand, som in instelling["sha256"].items():
        doel = MODELLEN / bestand
        if not doel.exists():
            print(f"Stem ophalen: {instelling['bron']}/{bestand}")
            tijdelijk = doel.with_suffix(".deel")
            urllib.request.urlretrieve(f"{instelling['bron']}/{bestand}", tijdelijk)
            tijdelijk.rename(doel)
        if hashlib.sha256(doel.read_bytes()).hexdigest() != som:
            raise SystemExit(f"{doel} heeft een onverwachte inhoud. Verwijder het bestand en probeer opnieuw.")
    model, stemmen = (MODELLEN / b for b in instelling["sha256"])
    metduur = model.with_name(f"{model.stem}-duur.onnx")
    if not metduur.exists():
        import onnx
        graaf = onnx.load(str(model))
        graaf.graph.output.append(onnx.helper.make_tensor_value_info(DUUR, onnx.TensorProto.FLOAT, None))
        onnx.save(graaf, str(metduur))
    return metduur, stemmen


def omzetten(klank: str) -> str:
    for van, naar in ANDERS:
        klank = klank.replace(van, naar)
    return klank


def blokken(lengtes: list[int], tempos: list[float], meest: int = MEEST) -> list[list[int]]:
    """Welke zinnen samen worden ingesproken: zoveel mogelijk achter elkaar, met hetzelfde tempo en binnen de grens."""
    uit: list[list[int]] = []
    for i, n in enumerate(lengtes):
        if uit and tempos[uit[-1][-1]] == tempos[i] and sum(lengtes[j] + 1 for j in uit[-1]) + n <= meest:
            uit[-1].append(i)
        else:
            uit.append([i])
    return uit


class Kokoro:
    def __init__(self, instelling: dict):
        import onnxruntime
        from piper_tts.phonemize_espeak import EspeakPhonemizer
        model, stemmen = haal(instelling)
        self.sessie = onnxruntime.InferenceSession(str(model), providers=["CPUExecutionProvider"])
        self.stijl = np.load(stemmen)[instelling["stem"]]
        self.espeak, self.taal = EspeakPhonemizer(), instelling.get("espeak", "en-us")

    def phonemize(self, tekst: str) -> list[list[str]]:
        """Net als bij Piper: per zin een rij klanken. Wat tussen [[ ]] staat, is al een uitspraak."""
        delen = re.split(r"\[\[(.*?)\]\]", tekst)
        uit = [d if i % 2 else " ".join("".join(z) for z in self.espeak.phonemize(self.taal, d)) if re.search(r"\w", d) else d for i, d in enumerate(delen)]
        # Tussen een eigen uitspraak en het volgende woord hoort de spatie uit de tekst zelf.
        rij = ""
        for i, d in enumerate(uit):
            los = i and (delen[i - 1].endswith(" ") or delen[i].startswith(" "))
            rij += (" " if los and rij and not rij.endswith(" ") else "") + d.strip()
        return [list(omzetten(rij))]

    def spreek(self, zinnen: list[str], tempo: float) -> tuple[np.ndarray, list[list[tuple[int, int, str]]]]:
        """Spreekt een paar zinnen in één adem in. Geeft het geluid en per zin de woordgroepen (begin, eind, klanken) in samples."""
        rijen = [[k for k in "".join("".join(z) for z in self.phonemize(t)) if k in KLANKEN] for t in zinnen]
        alles = [k for i, r in enumerate(rijen) for k in ([" "] if i else []) + r]
        geluid, duur = self.sessie.run(None, {"tokens": [[0, *(KLANKEN[k] for k in alles), 0]], "style": self.stijl[len(alles)], "speed": np.array([1 / tempo], np.float32)})
        grens = np.concatenate([[0], np.cumsum(duur.ravel())]) * STAP
        uit, p = [], 1
        for i, r in enumerate(rijen):
            p += 1 if i else 0
            groepen, begin, eind, klank = [], None, 0, ""
            for k in [*r, " "]:
                if k == " ":
                    if klank:
                        groepen.append((int(begin), int(eind), klank))
                    begin, klank = None, ""
                elif re.match(r"\w|ᵊ", k):
                    begin, eind, klank = grens[p] if begin is None else begin, grens[p + 1], klank + k
                elif k in "ˈˌ" and begin is None:
                    begin = grens[p]
                p += 1
            # De spatie aan het eind van deze lus hoort bij de volgende zin.
            p -= 1
            uit.append(groepen)
        return geluid.ravel().astype(np.float32), uit
