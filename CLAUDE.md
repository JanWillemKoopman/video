# Nederland in 60 seconden

Verticale nieuwsvideo's met Remotion, een eigen globe in WebGL en een Nederlandse Piper-stem.

## Opbouw

- `afleveringen/<naam>.json` bevat alle inhoud: tekst, locaties, camera, bronnen. Het schema staat in `src/aflevering.ts`.
- `config/stem.json` kiest de stem. `config/uitspraak.json` bevat uitspraakregels voor alle afleveringen.
- `scripts/spraak.py` maakt de voice-over en meet de woordtijden. `scripts/render.ts` rendert. `scripts/controle.py` controleert.
- `scripts/beeld.py` zoekt en downloadt vrij te gebruiken foto's en video. De keuze staat vast in `public/beeld/<naam>/beeld.json`.
- `scripts/voorbereiden.ts` controleert die beelden vlak voor de render. Een onbruikbaar beeld wordt vervangen door het `alternatief`.
- `src/` bevat alleen vormgeving, nooit feiten of nieuwsteksten.
- Voor een nieuwe weekaflevering geldt de skill `nieuwe-aflevering`.

## Regels

- Nieuws verzamelen en renderen blijven gescheiden. Een render haalt nooit nieuws op en wijzigt nooit een afleveringsbestand.
- Gebruik alleen beeld waarvan de licentie publiceren en bewerken aantoonbaar toestaat. De bron van een feit is niet vanzelf de bron van een foto.
- Verzin geen gebeurtenissen, cijfers of bronnen. Zonder toegankelijke bronnen krijgt een aflevering `"soort": "demo"`.
- Verander een gepubliceerde aflevering niet stilzwijgend. Vaste versies in `package-lock.json` en `requirements.txt` horen bij de reproduceerbaarheid.
- Voer vóór een oplevering `npx tsc --noEmit` en de controle uit en bekijk zelf stilstaande beelden.
- Animatie komt altijd uit het framenummer, nooit uit CSS-animaties of de klok.

## Opdrachten

```bash
npm ci
pip install -r requirements.txt
python scripts/spraak.py afleveringen/2026-12-29.json
node scripts/render.ts 2026-12-29 --beelden 1.2,14,26
node scripts/render.ts 2026-12-29
python scripts/controle.py 2026-12-29
```

In de cloudomgeving van Claude Code is al een browser aanwezig. Zet `REMOTION_BROWSER` op het pad van `chrome-headless-shell` onder `/opt/pw-browsers`.
