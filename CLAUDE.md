# Nederland in 60 seconden

Verticale nieuwsvideo's met Remotion, een eigen globe in WebGL en een Nederlandse Piper-stem.

## Waar wat staat

| Bestand | Bevat |
| --- | --- |
| `CLAUDE.md` | De vaste afspraken en de weg in de code |
| `docs/regie.md` | Smaak en visuele keuzes. Lees dit vóór elke keuze over kop, stem, beeld, kaart, animatie, geluid of timing |
| `.claude/skills/nieuwe-aflevering` | De productie van een nieuwe aflevering, stap voor stap. Geldt voor elke nieuwe dag- of weekaflevering |

Een regel staat op één plek. Pas hem daar aan en verwijs er vanuit de andere bestanden naar.

## Vaste afspraken

### Format

- Een nieuwe aflevering heeft precies vier Nederlandse nieuwsberichten en duurt hooguit 60 seconden. Het schema dwingt dit af bij `"werkwijze": 2`. Eerdere afleveringen houden hun eigen aantal.
- `selectie` legt vast of het een dag, een week of een opgegeven periode is, met de peildatum. Een opgegeven periode is altijd leidend.
- De film opent met het eerste bericht en sluit met de conclusie van het vierde, met de bronregel in datzelfde beeld.

### Feiten

- Verzin geen gebeurtenissen, cijfers of bronnen. Zonder toegankelijke bronnen krijgt een aflevering `"soort": "demo"`.
- Nieuws en beeld verzamelen gebeurt vóór de render. Een render haalt nooit nieuws op en wijzigt nooit een afleveringsbestand.
- Feiten, locaties, objecten, bronnen en timing staan in het afleveringsbestand. `src/` bevat alleen vormgeving.

### Beeldrechten

- Het beeld uit de oorspronkelijke publicatie is de voorkeur en blijft dat zolang de toestemming openstaat. Vervangen kan alleen bewust en met een reden.
- Redactioneel gekozen, toestemming in behandeling en vrijgegeven zijn drie verschillende dingen. De gebruiker regelt de toestemming zelf, doe dat nooit namens hen.
- Een testversie toont een proefvenster voor wat nog niet is vrijgegeven. Een publicatieversie (`--publicatie`) stopt daarop.
- Zet een persfoto zonder toestemming nooit in deze openbare repository, ook niet als test.

### Reproduceerbaarheid

- Verander een gepubliceerde aflevering niet stilzwijgend. Vaste versies in `package-lock.json` en `requirements.txt` horen daarbij.
- De stem van een nieuwe aflevering wordt vastgelegd in `opname/<naam>/`. Een latere render van dezelfde tekst gebruikt die stem en woordtijden, ook met een ander beeld.
- Animatie komt altijd uit het framenummer, nooit uit CSS-animaties of de klok.

## Opbouw

- `afleveringen/<naam>.json` bevat alle inhoud. Het schema met uitleg per veld staat in `src/aflevering.ts`.
- `redactie/<naam>.md` bevat de kandidaten en de reden van de selectie.
- `config/stem.json` kiest de stem. `config/uitspraak.json` bevat uitspraakregels voor alle afleveringen.
- `scripts/overzicht.ts` zet de vier berichten naast elkaar vóór de stem, met geschatte duur, en noemt wat er nog mist.
- `scripts/beeld.py` legt beeld en toestemming vast in `public/beeld/<naam>/beeld.json`. `scripts/voorbereiden.ts` controleert dat vlak voor de render.
- `scripts/geodata.py` legt luchtfoto's, 3D-gebouwen, spoorlijnen en gebieden vast in `public/geo/<naam>/`. `src/kaart/` tekent ze.
- `scripts/spraak.py` maakt de stem en meet de woordtijden. `scripts/geluid.py` mengt montagegeluiden eronder.
- `scripts/render.ts` rendert. `scripts/controle.py` controleert de film. `scripts/beweging.py` wijst passages aan waarin alleen de ondertitel beweegt.
- `tests/` bewaakt het format, de periodes en de omgang met toestemming.

## Opdrachten

```bash
npm ci
pip install -r requirements.txt
npm test
npx tsc --noEmit
node scripts/overzicht.ts <naam>
python scripts/spraak.py afleveringen/<naam>.json
node scripts/render.ts <naam> --beelden 1.2,14,26
node scripts/render.ts <naam>
python scripts/controle.py <naam>
```

- `--vast` bij `spraak.py` legt de stem vast. `--opnieuw` maakt een nieuwe.
- `--van` en `--tot` bij `render.ts` renderen een fragment.
- `--publicatie` hoort achter `render.ts` én `controle.py`.
- Draai `npm test` en `npx tsc --noEmit` na elke wijziging in `src/` of `scripts/`. Bekijk vóór een oplevering zelf stilstaande beelden.
- In de cloudomgeving van Claude Code is al een browser aanwezig. Zet `REMOTION_BROWSER` op het pad van `chrome-headless-shell` onder `/opt/pw-browsers`.
