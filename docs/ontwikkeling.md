# Aan het systeem werken

Voor sessies die aan de code, de stijl, het format of de documentatie werken. Voor een film heb je dit bestand niet nodig, zie `CLAUDE.md` en de skill van het format.

## Afspraken

- Bouw alleen wat de gebruiker heeft vrijgegeven. De fasen en hun status staan in `docs/roadmap.md`, die van de explainer in `docs/roadmap-explainer.md`. Fase 2C.2 en later staan stil.
- **Een instelling en een regel staan op één plek.** Waar, staat voor het nieuws in `docs/productieformat-the-world-this-week.md` en voor de explainer in `docs/explainer.md`. Pas hem daar aan en verwijs er vanuit de andere bestanden naar.
- Verandert er functionaliteit, werk dan in dezelfde commit de documentatie bij, met de teststatus. Noem iets pas gebouwd als het werkt en pas getest als het met echt materiaal is bekeken.
- **Een eerdere aflevering verandert nooit ongemerkt.** Een andere vormgeving of plaatsing komt achter een nieuwe versie in `config/format.json` of een veld in het bestand. Vergelijk daarna beelden van een paar oudere afleveringen met die van `main`, ook van één explainer als je gedeelde code aanraakte.
- Een les over één aflevering wordt een regel in de richtlijnen, niet alleen een zin in een verslag.
- Draai `npm test` en `npx tsc --noEmit` na elke wijziging in `src/` of `scripts/`. Versoepel nooit een controle om een render te laten slagen. Klopt een controle inhoudelijk niet, leg dan uit waarom en voeg een test toe.
- News en The World Explained zijn twee formats. Gedeelde code mag beter worden zolang beide hun eigen regels en uitkomst houden.
- Werk aan één format raakt alleen de bestanden van dat format. Zo blijven twee sessies naast elkaar meestal zonder conflict.

## De twee formats

| | The World This Week | The World Explained |
| --- | --- | --- |
| Doel | Het belangrijkste wereldnieuws van een week | Eén vraag begrijpen |
| Zo vraag je erom | "Maak een nieuwe aflevering van The World This Week." | "Maak een aflevering van The World Explained over hoe een kerncentrale werkt." |
| Skill | `nieuwe-aflevering` | `nieuwe-explainer` |
| Instellingen | `config/format.json`, versie 1 tot 100 | `config/explainer.json`, versie vanaf 101, films in het blok `film` |
| Inhoud van een film | `afleveringen/<naam>.json`, stem in `opname/<naam>/` | `src/atelier/inhoud/film-<naam>.json` en `stem-<naam>.json` |
| Vormgeving | `src/themas/nos/`, `src/kaart/`, `src/geo/`, `src/visuals/`, `src/camera/` | `src/atelier/b3/` (herbruikbaar) en `src/atelier/films/` (per film) |
| Ingang van de render | `src/index.ts` | `src/atelier/index.tsx` |
| Beginnen | `scripts/nieuw.ts` | `scripts/explainer.ts` |
| Stem en tijden | `scripts/stem.ts`, `scripts/camera.ts` | `scripts/film.ts` |
| Renderen | `scripts/render.ts` | `scripts/atelier.ts` |
| Keuring vóór de render | `src/ritme.ts`, `src/objectcontrole.ts` en de andere controles in `render.ts` | `src/atelier/filmkeuring.ts` |
| Controle en oplevering | `scripts/controle.py`, `scripts/oplevering.py` | `scripts/filmoplevering.py`, `scripts/flitsen.py` |
| Tests | `tests/format.test.ts` en de andere nieuwstests | `tests/film.test.ts`, `tests/atelier.test.ts`, `tests/explainer.test.ts` |
| Roadmap | `docs/roadmap.md` | `docs/roadmap-explainer.md` |

`tests/formatkeuze.test.ts` en `tests/scheiding.test.ts` bewaken de keuze en de scheiding. `2027-01-01-explainer-venezuela` is versie 101, de eerste proef. Die staat als enige explainer in `afleveringen/` en rendert met `scripts/render.ts`.

### Wat gedeeld is, en wat niet

| Gedeeld | Waar | Wat een wijziging doet |
| --- | --- | --- |
| Kleuren, letter, ondertitelmaat, zones, water, land en rood | `src/themas/nos/tokens.ts` | Verandert **beide** formats. `tests/scheiding.test.ts` legt de merkwaarden vast en stopt, zodat dat nooit ongemerkt gaat |
| Ondertitel, volgknop en outrotekst | `src/themas/nos/Lagen.tsx`, `src/ondertitels.ts` | Beide. Een andere knip voor het nieuws komt achter een versie in `config/format.json` |
| Kaartgegevens | `public/kaart/atlas.json` | Beide |
| Stemmen en uitspraak | `config/stemmen.json`, `config/uitspraak-en.json` | Alleen nieuwe stemmen. Een vastgelegde stem verandert niet |
| ORBIT | `config/audio-branding.json`, `public/audio/branding/` | Nieuwe versie erbij, de oude blijft |
| Beeldregistratie en toestemming | `scripts/beeld.py`, `scripts/voorbereiden.ts` | Alleen nieuws en versie 101. Een film in B3 houdt `herkomst` in het eigen bestand |

| Alleen nieuws | Alleen explainer |
| --- | --- |
| Duur, aantal, vensters, maten van voorwerpen, opening, wissel, uitspraakkaarten, allemaal per versie in `config/format.json` | Duur, tempo, aandeel echt beeld en de serienaam in `config/explainer.json` |
| De kaart over het hele scherm en de automatische camera | De lichte 3D-wereldbol, licht, schaduw en materiaal in `src/atelier/b3/licht.ts` |
| Rood vult een land op de kaart | Rood wijst de informatie aan, zie `docs/explainer-stijl.md` |

**De richting ligt vast: de explainer leest van het nieuws, het nieuws leest nooit van de explainer.** Alles in `src/atelier/` en `config/explainer.json` is dus vrij te veranderen zonder gevolg voor het nieuws. Wil een explainer een andere merkwaarde, zet die dan in `B3` in `src/atelier/b3/licht.ts` en niet in `tokens.ts`.

### Veilig iets toevoegen

| Wat | Waar | En dan |
| --- | --- | --- |
| Een voorwerp op de kaart | `src/kaart/vormen.ts` of `src/geo/`, met maat in `src/kaart/schaal.ts` | `docs/kaartobjecten.md` of `docs/map-effects.md`, `tests/schaal.test.ts` |
| Een 3D-voorwerp of doorsnede | `src/atelier/b3/`, één bestand per familie, met kleuren uit de tokens | Een regel in `docs/explainer-technieken.md` en een plek op de toonbank |
| Een grafiek boven de kaart | `src/visuals/`, register in `soorten.ts` | `docs/visuals.md`, `tests/visuals.test.ts` |
| Een ruimtelijke grafiek | `src/atelier/b3/studio.ts` | `docs/explainer-technieken.md` |
| Een instelling van het nieuws | Een nieuwe versie in `config/format.json` | `docs/format.md`. Oudere films blijven gelijk |
| Een instelling van de explainer | Het blok `film` in `config/explainer.json` | `docs/explainer.md` |
| Een gedeelde merkwaarde | `src/themas/nos/tokens.ts`, na akkoord van de gebruiker | Pas de lijst in `tests/scheiding.test.ts` aan en vergelijk beelden van beide formats |
| Een test voor één format | Een eigen bestand in `tests/`, met het format in de naam | `npm test` draait alles |

**Een vorm van het ene format in het andere gebruiken.**

- Een explainer kan de atlas, vlaggen, kleuren, letters, de ondertitel en de tekenfuncties uit `src/kaart/` en `src/geo/` importeren. Die tekenen plat in Canvas, dus in een 3D-scène komen ze op een vlak of als laag erboven.
- Een nieuwsaflevering kan een vorm uit `b3/` niet rechtstreeks gebruiken. De kaart van het nieuws is geen three.js-scène, en three.js hoort niet in de bundel van het nieuws. Reken of teken de vorm dan na in `src/kaart/`, of geef haar als beeld mee. Dit automatisch maken staat als wens in `docs/roadmap-explainer.md`.
- Bouw niets dubbel. Staat een rekenregel al in `src/kaart/` of `src/geo/`, gebruik die dan.

## Waar een regel over gaat

| Werk je aan | Lees |
| --- | --- |
| Alle vaste keuzes en waar ze staan | `docs/productieformat-the-world-this-week.md` |
| Het format, de duur, een nieuwe versie | `docs/format.md` |
| De keuze tussen de formats | `docs/formatkeuze.md` |
| The World Explained | `docs/explainer.md`, `docs/explainer-stijl.md`, `docs/explainer-technieken.md`, `docs/roadmap-explainer.md` |
| De stijl NOS of de kaart | `docs/themas.md`, `docs/kaartbronnen.md` |
| Een visual, effect, compositie of geografisch effect | `docs/visuals.md`, `docs/effects.md`, `docs/compositions.md` of `docs/map-effects.md` |
| Een voorwerp op de kaart | `docs/kaartobjecten.md` |
| De camera, namen en getallen | `docs/camera.md` |
| Het geluid | `docs/audio-branding.md` en Stem en geluid in `docs/regie.md` |
| De metingen | `docs/meten.md` |
| De praktijktests van MVP 7 | `docs/mvp7-evaluatie.md` |
| 3D-steden, nog niet vrijgegeven | `docs/3d-wereld.md` |

## Historische documenten

Ze vertellen hoe iets is ontstaan en gelden niet als regel. Spreekt een verslag een richtlijn tegen, dan geldt de richtlijn.

| Bestand | Over |
| --- | --- |
| `docs/praktijktest-2026-12-30.md`, `-2b-`, `-montage-`, `-2c1-` | De tests na fase 2A.5, 2B, de montageproef en fase 2C.1 |
| `docs/basisformat-2026-12-30.md` | Het vastleggen van het eerste format |
| `docs/mvp4-praktijktest-1.md`, `-2.md`, `-3.md` | De drie zelfstandige tests van MVP 4 |
| `docs/mvp5-praktijktest.md`, `docs/mvp5-1-praktijktest.md`, `docs/mvp5-2-afronding.md`, `docs/mvp5-3-verslag.md` | MVP 5 tot en met 5.3 |
| `docs/mvp6-1-inventarisatie.md`, `docs/mvp6-1-verslag.md`, `docs/mvp6-2-verslag.md`, `docs/mvp6-3-verslag.md` | MVP 6.1 tot en met 6.3 |
| `docs/explainer-praktijktest-1.md`, `docs/explainer-1-1-proefscenes.md`, `docs/explainer-1-2-onderzoek.md`, `docs/explainer-1-3-verslag.md` | The World Explained 1.0 tot en met 1.3 |
| `docs/integratie-news-explainer-1-3.md` | De samenvoeging van beide formats, met het herstelplan |
| `docs/voorstel-visuals.md` | Het eerste voorstel voor de visuals, deels nooit gebouwd |

## Hoe een nieuwsvideo is opgebouwd

| Laag | Wat | Waar geregeld |
| --- | --- | --- |
| 1 | Wereldkaart, altijd over het hele scherm | `src/kaart/`, `src/themas/nos/Kaart.tsx` |
| 2 | Camera, automatisch uit de inhoud | `cameravoering`, `scripts/camera.ts`, `docs/camera.md` |
| 3 | Landen, namen, vlaggen, cijfers, routes en gebieden | `markeringen`, `geo`, `gegevens`, `docs/map-effects.md` |
| 4 | Voorwerpen en gebeurtenissen op de kaart | `geo`, `objecten`, `docs/verhaal.md` |
| 5 | Grote losse beelden, zoals een uitgeknipte persoon | `visuals`, `beeld.py vrijstaand` |
| 6 | De 37 visuals, los boven de kaart, met hun plek en maat | `visuals`, `docs/visuals.md`, `compositie`, `docs/compositions.md` |
| 7 | Effecten die de aandacht sturen | `effecten`, `docs/effects.md` |
| 8 | Ondertitel, altijd leesbaar | Vanzelf, uit de woordtijden |
| Geluid | Stem, origineel geluid, ORBIT in intro en outro, accenten | `docs/audio-branding.md`, `docs/regie.md` |

## De code

**Formats.** `src/formatkeuze.ts` kiest het format uit de opdracht en bewaakt het, `scripts/formatkeuze.ts` toont de keuze en `config/formatkeuze.json` bevat de voorbeelden die getest worden. `src/formaten.ts` legt de instellingen van beide formats naast elkaar.

**The World Explained.**

- `src/atelier/` bevat de films in three.js. `inhoud/film-<naam>.json` is de film met ankers op woorden, `films/` de 3D-regie per film met `register.ts`, `b3/` de stijl en de herbruikbare onderdelen, `anker.ts` rekent de tijden uit, `filmkeuring.ts` keurt en meet.
- `scripts/film.ts` maakt stem, tijden en geluid, `scripts/ateliertijden.ts` alleen de tijden en de keuring, `scripts/atelier.ts` rendert, `scripts/flitsen.py` zoekt lichtflitsen en `scripts/filmoplevering.py` maakt de documenten.
- De rest van `src/atelier/` hoort bij de proefscènes 1.1 en 1.2. `src/uitleg.ts`, `src/doorloop.ts` en `src/themas/nos/Uitleg.tsx` horen bij versie 101. Beide blijven staan om oud werk te kunnen renderen.

**The World This Week en wat beide delen.**

- `afleveringen/<naam>.json` bevat alle inhoud. Het schema met uitleg per veld staat in `src/aflevering.ts`.
- `redactie/<naam>-longlist.json` en `-ranglijst.md` bevatten de gewogen nieuwskeuze van een internationale weekaflevering. `src/ranglijst.ts` rekent en controleert, `scripts/ranglijst.ts` maakt de tabel.
- `redactie/<naam>.md` bevat de aangeleverde onderwerpen, de kandidaten, de reden van de selectie en het oordeel van de eindredacteur.
- `config/format.json` bevat het vaste format van de weekaflevering, per versie. `src/format.ts` en `scripts/formaat.py` lezen het. `scripts/nieuw.ts` begint er een aflevering mee.
- `config/audio-branding.json` bevat de audio-identiteit per versie, met de bestanden in `public/audio/branding/`. `src/branding.ts` plaatst en keurt haar, `scripts/branding.py` meet haar in de film.
- `config/stemmen.json` bevat de twee stemmen voor nieuwe afleveringen en welke de standaard is. `src/stemmen.ts` leest dat. `scripts/stem.ts` maakt de stem en stemt de camera en alle tijden erop af, ook bij een andere stem voor dezelfde aflevering. `config/stem-en-kokoro.json` en `scripts/kokoro.py` horen bij Kokoro. `config/stem-en.json` is Piper, voor eerdere afleveringen en als terugval. `config/uitspraak-en.json` geldt voor alle Engelse stemmen. De bestanden zonder `-en` horen bij de Nederlandse afleveringen. `config/merk.json` bevat de naam voor in beeld.
- `src/themas/nos/` bevat de ontwerpstijl en `src/plan.ts` het tijdplan. `src/themas/default/` en `src/lagen/` zijn er voor historische afleveringen. `src/lagen/Verhaal.tsx`, `src/visuals/`, `src/geo/` en `src/kaart/` worden gedeeld, dus ruim ze niet op.
- `public/kaart/atlas.json` is de vectorkaart van het thema NOS, gemaakt met `scripts/atlas.py`.
- `scripts/gesproken.ts` geeft alleen de gesproken tekst, voor de toets Alleen luisteren, en zoekt zinnen die zonder beeld niet te volgen zijn.
- `src/tijdsbudget.ts` keurt de tijd per bericht en van de hele film, en `scripts/tijdsbudget.ts` toont die naast het budget, vóór het schrijven, vóór de stem en erna. `scripts/schatting.ts` schat de duur met het gemeten tempo uit `config/stemmen.json`.
- `scripts/overzicht.ts` zet de berichten naast elkaar vóór de stem, met geschatte duur, en noemt wat er nog mist.
- `src/vensters.ts` leest de maten, de vaste plek en de grenzen van het videovenster uit `config/format.json`, per versie van het format. `vensterloop` in `src/visuals/kaartruimte.ts` volgt het venster door de film.
- `src/opening.ts` bevat de openingen, de soorten overgang en de rollen van de kaart. `src/regiemeting.ts` meet de regie en `scripts/regie.ts` toont haar, ook van twee films naast elkaar.
- `src/kaart/schaal.ts` bevat de maatklassen van de voorwerpen, `src/uitspraken.ts` de regels voor uitspraakkaarten en `src/woordgroepen.ts` wat in de ondertitel bij elkaar blijft.
- `src/objectcontrole.ts` keurt de voorwerpen op de kaart vóór de render: maat, vrij zicht, kanteling en varen over water.
- `src/beeldverdeling.ts` meet per frame hoeveel echte video, foto, kaart en grafiek de kijker ziet. `scripts/beeldverdeling.ts` toont het.
- `scripts/beeld.py` leest publicaties uit, maakt een blad met tijdcodes van een clip en legt beeld en toestemming vast in `public/beeld/<naam>/beeld.json`. `scripts/voorbereiden.ts` controleert dat vlak voor de render.
- `public/kaart/wereld.json` bevat alle landen met hun Nederlandse naam, voor `gebied` in internationaal nieuws.
- `src/camera/` bevat de automatische camera: het schema, register en de grenswaarden in `soorten.ts`, wat er te zien moet zijn in `onderwerpen.ts`, de uitsnede in `kader.ts`, de shots in `plan.ts`, de controle in `controle.ts` en de technische weergave in `Diagnose.tsx`. `scripts/camera.ts` rekent en schrijft, `scripts/camerademo.ts` toont nieuwe situaties en `src/kaart/camera.ts` beweegt.
- `scripts/geodata.py` legt luchtfoto's, satellietbeeld, 3D-gebouwen, spoorlijnen en gebieden vast in `public/geo/<naam>/`. `src/kaart/` tekent ze.
- `src/wissel.ts` bevat de kop bij de wissel en de delen van de film op de klok. De stilte zit in de stem, zie `WISSEL` in `scripts/spraak.py`.
- `src/kaart/verhaal.ts` bevat de animaties van het verhaaltemplate en `src/kaart/vormen.ts` de voorwerpen en gebouwen. `src/kaart/acties.ts` bevat de eerdere, zoals de lokval en het dartbord.
- `src/geo/` bevat de geografische effecten die beide thema's delen: het schema en register in `soorten.ts`, de cijfers in `gegevens.ts`, het rekenwerk in `rekenen.ts`, het tekenen in `teken.ts` en de controle in `controle.ts`. `scripts/geoeffecten.ts` toont ze.
- `src/geo/plaatsing.ts` geeft alle namen en getallen samen een vaste plek, met de letterbreedtes uit `src/lettermaten.json`. `src/themas/nos/labelcontrole.ts` keurt dat vóór de render en `scripts/labels.ts` laat het zien. `src/kaart/satellietzicht.ts` laat een satellietbeeld op tijd oplossen.
- `src/visuals/` bevat de 37 visuals en de effecten die beide thema's delen. `scripts/visuals.ts` toont de visuals los in de proefbank en `scripts/effecten.ts` de effecten met echt materiaal. `scripts/composities.ts` toont de composities. `src/visuals/composities.ts` bevat alle plekken en maten en `src/visuals/kaartruimte.ts` controleert of de kaart zichtbaar blijft. `src/visuals/leesvenster.ts` rekent de leestijd en de wissel tussen berichten uit.
- `src/lagen/Verhaal.tsx` bevat de ondertitel, het venster, de headline, het getal, het begin en het volgscherm van werkwijze 3.
- `public/vlag/` bevat de vlaggen van alle landen, uit flag-icons met MIT-licentie.
- `src/kaart/vlag.ts` tekent de uitrollende vlag en het front, `src/kaart/vlaggen.ts` bevat de vlaggen zelf. Wanneer een vlag past, staat in `docs/regie.md`.
- `scripts/spraak.py` maakt de stem en meet de woordtijden. Een zin met `origineel` blijft stil, want die komt uit de clip.
- `public/geluid/` bevat de vaste geluidsaccenten, zelf opgewekt met `scripts/geluid.py`. `src/geluid.ts` bepaalt per accent het frame en het volume, `scripts/geluid.ts` mengt ze onder de stem. `proef-geluid` laat ze horen.
- `scripts/voordracht.py` meet of de speelrichting in de stem terug te horen is. `scripts/kijkblad.py` zet de belangrijkste momenten uit de echte film op één blad.
- `scripts/render.ts` rendert. `scripts/controle.py` controleert de film. `scripts/schermcontrole.py` hoort daarbij en beoordeelt wat er echt op het scherm stond, met de metingen van `src/Meting.tsx`. `scripts/beweging.py` wijst passages aan waarin alleen de ondertitel beweegt.
- `tests/` bewaakt het format, de periodes en de omgang met toestemming.

## Opdrachten

```bash
npm ci
pip install -r requirements.txt -r requirements-redactie.txt -r requirements-kaart.txt
npm test
npx tsc --noEmit
node scripts/formatkeuze.ts "Maak een explainer over Taiwan"
node scripts/nieuw.ts
node scripts/nieuw.ts 2026-12-24 --stem vrouw
node scripts/stem.ts <naam>
node scripts/ranglijst.ts <naam>
node scripts/tijdsbudget.ts <naam>
node scripts/overzicht.ts <naam>
node scripts/gesproken.ts <naam>
node scripts/beeldverdeling.ts <naam>
node scripts/regie.ts <naam> --momenten
node scripts/visuals.ts --soort quote
node scripts/effecten.ts --soort E09
node scripts/composities.ts --soort C08
node scripts/geoeffecten.ts --soort G08
node scripts/camera.ts <naam>
node scripts/camerademo.ts --soort eiland
node scripts/camerademo.ts --set labels --film
node scripts/labels.ts <naam>
python scripts/spraak.py afleveringen/<naam>.json
node scripts/geluid.ts <naam>
python scripts/branding.py <naam>
python scripts/geluid.py --controle <naam>
node scripts/render.ts <naam> --beelden 1.2,14,26
node scripts/render.ts <naam>
python scripts/controle.py <naam>
python scripts/schermcontrole.py <naam>
python scripts/kijkblad.py <naam>
```

The World Explained:

```bash
node scripts/explainer.ts taiwan --vraag "Why does China want Taiwan?" --opdracht "Maak een explainer over Taiwan"
node scripts/film.ts <naam> --meting
node scripts/atelier.ts explainer-<naam> --beelden 0,2,5 --schaal .5
node scripts/atelier.ts b3-voorwerpen --beelden 0
python3 scripts/flitsen.py <film>
python3 scripts/filmoplevering.py <naam> <film>
```

- `--vast` bij `spraak.py` legt de stem vast. `--opnieuw` maakt een nieuwe.
- `--van` en `--tot` bij `render.ts` renderen een fragment, `--schaal .5` op halve maat, `--browsers 2` met minder rekenkracht en `--uit <map>` naar een eigen map.
- Een aflevering die `nieuw.ts` net heeft aangemaakt is nog niet af. Drie tests keuren haar af tot elk bericht is ingevuld. Dat is geen fout in de repository.
- `--diagnose` bij `render.ts`, samen met `--beelden`, laat zien waarom de camera daar staat. `--controle` bij `camera.ts` meet ook een oude film na.
- `--publicatie` hoort achter `render.ts` én `controle.py`. Bij een explainer hoort het achter `scripts/atelier.ts`.
- `--opening merk` of `--opening vraag` bij `render.ts` geldt alleen voor een explainer van versie 101.
- Draai `npm test` en `npx tsc --noEmit` na elke wijziging in `src/` of `scripts/`. Bekijk vóór een oplevering zelf stilstaande beelden.
- In de cloudomgeving van Claude Code is al een browser aanwezig. Zet in elke opdracht die rendert `export REMOTION_BROWSER=$(ls /opt/pw-browsers/*/*/chrome-headless-shell | tail -1)`.
