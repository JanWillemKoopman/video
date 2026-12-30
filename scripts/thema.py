"""Vindt de film van een aflevering in een bepaalde ontwerpstijl. De namen staan in src/themas/namen.ts."""
import json
import re
from pathlib import Path

BASIS = Path(__file__).resolve().parent.parent
NAMEN = re.findall(r"'([^']+)'", re.search(r"THEMANAMEN = \[(.*?)\]", (BASIS / "src/themas/namen.ts").read_text(encoding="utf-8")).group(1))


def lees(argumenten: list[str]) -> tuple[list[str], str, str]:
    """Geeft de argumenten zonder --theme, het thema en de bestandsnaam zoals scripts/render.ts die ook gebruikt."""
    rest, keuze = [], None
    for a in (over := iter(argumenten)):
        if a == "--theme" or a.startswith("--theme="):
            keuze = a.partition("=")[2] or next(over, "")
        else:
            rest.append(a)
    naam = next(a for a in rest if not a.startswith("--"))
    if keuze is None:
        a = json.loads((BASIS / "afleveringen" / f"{naam}.json").read_text(encoding="utf-8"))
        # Zelfde regel als kiesThema: alles is NOS, behalve de afleveringen van vóór het verhaaltemplate.
        keuze = a.get("theme") or ("NOS" if a.get("werkwijze", 1) == 3 else "default")
    thema = next((t for t in NAMEN if t.lower() == keuze.strip().lower()), None)
    if not thema:
        raise SystemExit(f'Onbekend thema "{keuze}". Kies uit {" of ".join(NAMEN)}.')
    return rest, thema, naam if thema == "default" else f"{naam}-{thema}"
