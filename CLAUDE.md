# Nederland in 60 seconden

Verticale nieuwsvideo's met Remotion, een eigen globe in WebGL en een Nederlandse Piper-stem.

## Opbouw

- `afleveringen/<naam>.json` bevat alle inhoud: tekst, locaties, camera, bronnen. Het schema staat in `src/aflevering.ts`.
- `config/stem.json` kiest de stem. `config/uitspraak.json` bevat uitspraakregels voor alle afleveringen.
- `scripts/spraak.py` maakt de voice-over en meet de woordtijden. `scripts/render.ts` rendert. `scripts/controle.py` controleert.
- `scripts/beeld.py` zoekt en downloadt vrij te gebruiken foto's en video. De keuze staat vast in `public/beeld/<naam>/beeld.json`.
- `scripts/voorbereiden.ts` controleert die beelden vlak voor de render. Een onbruikbaar beeld wordt vervangen door het `alternatief`.
- `scripts/geodata.py` legt luchtfoto's, 3D-gebouwen, spoorlijnen en gebieden vast in `public/geo/<naam>/`. `src/kaart/Kaartobjecten.tsx` en `src/kaart/grond.ts` tekenen ze.
- `scripts/beweging.py` wijst passages aan waarin alleen de ondertitel beweegt.
- `src/` bevat alleen vormgeving, nooit feiten of nieuwsteksten.
- Voor een nieuwe weekaflevering of een nieuwsoverzicht van deze week geldt de skill `nieuwe-aflevering`.
- `docs/regie.md` is de ontwerpfilosofie. Lees die vóór elke keuze over beeld, kaart, animatie of timing.

## Regels

- Nieuws verzamelen en renderen blijven gescheiden. Een render haalt nooit nieuws op en wijzigt nooit een afleveringsbestand.
- Gebruik alleen beeld waarvan de licentie publiceren en bewerken aantoonbaar toestaat. De bron van een feit is niet vanzelf de bron van een foto.
- Verzin geen gebeurtenissen, cijfers of bronnen. Zonder toegankelijke bronnen krijgt een aflevering `"soort": "demo"`.
- Verander een gepubliceerde aflevering niet stilzwijgend. Vaste versies in `package-lock.json` en `requirements.txt` horen bij de reproduceerbaarheid.
- Voer vóór een oplevering `npx tsc --noEmit` en de controle uit en bekijk zelf stilstaande beelden.
- Elk bericht heeft een eigen visueel idee, een eigen handeling op de kaart of in een grafiek, en een echte foto of clip. Locaties, objecten, bronnen en timing staan in het afleveringsbestand, nooit in `src/`.
- Animatie komt altijd uit het framenummer, nooit uit CSS-animaties of de klok.

## Opdrachten

```bash
npm ci
pip install -r requirements.txt
python scripts/spraak.py afleveringen/2026-12-29-v3.json
node scripts/render.ts 2026-12-29-v3 --beelden 1.2,14,26
node scripts/render.ts 2026-12-29-v3
python scripts/controle.py 2026-12-29-v3
```

In de cloudomgeving van Claude Code is al een browser aanwezig. Zet `REMOTION_BROWSER` op het pad van `chrome-headless-shell` onder `/opt/pw-browsers`.
