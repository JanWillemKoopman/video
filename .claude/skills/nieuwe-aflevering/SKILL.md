---
name: nieuwe-aflevering
description: Maakt een nieuwe internationale weekaflevering van The World This Week (vier berichten met het grootste wereldnieuws, in ongeveer 88 tot 90 seconden) of een aflevering van Nederland in 60 seconden (zes berichten), in het Engels, van nieuwsselectie en beeldresearch tot gecontroleerde render, met eigen artikelen van de gebruiker, automatische selectie of een combinatie, en hervat een bestaande editie met een goedgekeurd beeld. Gebruik dit als de gebruiker vraagt om een nieuwe aflevering, het (Nederlandse) nieuws of nieuwsoverzicht van vandaag of deze week, een internationale weekaflevering of wereldnieuws, een periode opgeeft, nieuwslinks, geplakte artikelen of bijlagen aanlevert voor een aflevering, of toestemming voor een beeld meldt. Dit is de standaard bij elke nieuwe aflevering of nieuwsvideo. Niet voor een explainer, uitlegvideo of verdieping over één onderwerp, ook niet als die over nieuws van deze week gaat.
---

# Nieuwe aflevering

**Eerst het format.** Draai bij een nieuwe productie `node scripts/formatkeuze.ts "<opdracht>"` en zeg in één zin welk format het is. Deze skill is voor `news`.

**"Maak een nieuwe aflevering van The World This Week." is genoeg.** Dan maak je zelfstandig de weekaflevering van vandaag en de zes dagen ervoor, tot en met een gecontroleerde conceptfilm. Stel geen vragen over naam, periode, aantal, duur, stijl, stem, opening, geluid of vormen. Die liggen vast.

| De gebruiker vraagt | Wat je doet |
| --- | --- |
| The World This Week, een nieuwsvideo, een nieuwsoverzicht, wereldnieuws, deze week, of een nieuwe aflevering zonder meer | Dit bestand |
| Nederlands nieuws, nieuws van één dag of zes berichten | Lees eerst `dagaflevering.md` in deze map |
| Een explainer, uitlegvideo of The World Explained | Niet deze skill. Gebruik `nieuwe-explainer` en neem niets van hier over |
| Dezelfde aflevering met een andere stem | `node scripts/stem.ts <naam> vrouw` of `man`, en verder bij stap 10. Loopt een ondertitel bij een uitspraak scheef, verander dan `pauze` in de zin ervoor met het genoemde aantal seconden |
| Toestemming voor een beeld, of publicatie | `vrijgeven.md` in deze map |

Een wens van de gebruiker over periode, onderwerp, artikelen, lengte of stem gaat altijd voor. Eigen artikelen zijn gekozen onderwerpen, zie Eigen artikelen in `dagaflevering.md`, met vier in plaats van zes.

## Lees per stap, niet alles vooraf

`CLAUDE.md` en dit bestand heb je al. Lees de rest op het moment dat je het gebruikt. Verslagen van eerdere versies hoef je nooit te lezen.

| Stap | Resultaat | Lees |
| --- | --- | --- |
| 1. Klaarzetten | Werkende omgeving, leeg afleveringsbestand | `docs/format.md` tot en met De eerste seconden |
| 2. Nieuwskeuze | Longlist, ranglijst en beoordeling van de samenstelling | `docs/editorial.md`, van Het kanaal tot en met Controle op herhaling |
| 3. Feiten en boodschap | Per bericht de bronnen en één centrale boodschap | `docs/editorial.md`, Controle van feiten en Eén boodschap per bericht |
| 4. Tijd en visueel plan | Budget per bericht en wat de kaart vertelt | `docs/visual-direction.md`, `docs/kaartobjecten.md`, `docs/map-effects.md`, Kiezen, Herkomst en zekerheid en Controle; `docs/voorbeelden.md` |
| 5. Beeld en geluid | Clips, uitspraken en eigen geluid, elk beoordeeld | `docs/video-first.md` |
| 6. Script en storyboard | Tekst, kaart, beeld en camera samen | `docs/editorial.md`, Te volgen zonder beeld en Zo klinkt de tekst; `docs/visuals.md` tot en met De 37 vormen, en In het afleveringsbestand; `docs/regie.md`, Eerlijk animeren, Ernstig nieuws en Vlaggen over landen; `docs/verhaal.md`, Zo vertel je met de kaart, Nooit stil, Begin, wissel en eind en De bibliotheek |
| 7. Het geheel | Volgorde, afwisseling en de toets Alleen luisteren | `docs/editorial.md`, Twee toetsen |
| 8. Stem | Vastgelegde stem met woordtijden | `docs/regie.md`, Stem en geluid |
| 9. Montage | Alles op zijn woord, camera berekend, geen FOUT | `docs/camera.md`, In het kort, Zelf sturen en Namen en getallen; `docs/compositions.md` tot en met de tabel |
| 10. Stilstaande beelden | Elk moment bekeken op telefoonmaat | `docs/regie.md`, Ondertitel en Controlevragen |
| 11. Render en controle | Film, metingen en journalistieke eindcontrole | `docs/editorial.md`, Vlak voor de definitieve render en Journalistieke eindcontrole |
| 12. Oplevering | Pakket, commit en eerlijk verslag | `docs/format.md`, Wat je oplevert |

`docs/effects.md` lees je alleen als je een effect overweegt, geen effect is de gewone keuze. Het beste voorbeeld van een compleet bestand is `afleveringen/2027-01-01-wereldweek-mvp6-3.json`. Neem de opbouw over en niet de maten: laat `maat` en `plek` zelf weg. De velden staan met uitleg in `src/aflevering.ts`.

## 1. Klaarzetten

```bash
TZ=Europe/Amsterdam date
npm ci
pip install -r requirements.txt -r requirements-redactie.txt -r requirements-kaart.txt
export REMOTION_BROWSER=$(ls /opt/pw-browsers/*/*/chrome-headless-shell | tail -1)
ffmpeg -version | head -1; jq --version
node scripts/nieuw.ts --opdracht "<de letterlijke vraag van de gebruiker>"
```

- `nieuw.ts` zet alles klaar wat vastligt, ook het format in `productie`. Met `--opdracht` weigert het een vraag om een explainer. Een eerdere week krijgt de laatste dag erachter, zoals `node scripts/nieuw.ts 2026-12-24`. Een vrouwenstem vraagt `--stem vrouw`.
- Ontbreekt `ffmpeg` of `jq`, installeer ze met `apt-get install -y ffmpeg jq`. Is er geen browser, draai dan `npx remotion browser ensure` en laat `REMOTION_BROWSER` leeg.
- Het stemmodel (350 MB, van github.com) en het model voor meelezen (van huggingface.co) komen vanzelf binnen bij het eerste gebruik. Lukt dat niet, gebruik dan Piper volgens De stem in `docs/regie.md` en meld het.
- **Netwerk.** Nieuwskeuze vraagt toegang tot de nieuwssites. Weigert de omgeving een site, vraag de gebruiker dan één keer om die toe te staan bij de netwerktoegang van de omgeving en werk intussen met wat wel opent. Noem in de oplevering wat je niet kon lezen. Omzeil nooit een blokkade, inlog of betaalmuur.
- Bestaat de week al, dan krijgt de naam vanzelf een volgnummer.

Jij schrijft als enige in het afleveringsbestand, `redactie/` en `beeld.json`. Onderzoek, beeld en de blik van een eindredacteur mag je aan hooguit drie subagents tegelijk geven. Geef de eindredacteur alleen de film, het kijkblad, het bestand, `redactie/<naam>.md`, `docs/editorial.md` en `docs/regie.md`.

## 2. Nieuwskeuze

Nieuws eerst, beeld en kaart tellen hier niet mee. Vul `redactie/<naam>-longlist.json` met 15 tot 20 kandidaten, met op de eerste plaats de breedte uit `docs/editorial.md`. Draai dan:

```bash
node scripts/ranglijst.ts <naam>
jq -r 'select(.soort == "nieuws" and (.formaat // 0) < 101) | .datum as $d | .scenes[] | select(.kop) | [$d, .kop, .kernclaim] | @tsv' afleveringen/*.json | sort -u | tail -30
```

Het tweede commando toont wat al is gebracht. Beantwoord daarna de acht vragen onder De samenstelling in `docs/editorial.md` in `redactie/<naam>.md`, vóór de keuze vaststaat.

## 3. Feiten en boodschap

Lees van elk gekozen bericht de bronnen zelf, minstens twee onafhankelijke. Schrijf per bericht in `redactie/<naam>.md` de centrale boodschap in één zin, met wat erbij hoort en wat bewust wegblijft. Pas een bericht niet in één zin, dan zijn het er twee.

```markdown
## Korte naam
- Boodschap: wat de kijker na afloop navertelt, in één zin
- Nieuw deze week: wat er veranderde, waar en op welke datum
- Nodig om het te snappen: hooguit twee dingen
- Blijft weg: wat klopt maar afleidt, en wat beter in een explainer past
- Bevestigd: de feiten, met link en publicatiedatum
- Bewering, verwachting of onbekend: wie zegt het
- Visueel plan: kern, toneel, kaart, beeld, grens
- Beeld en geluid: wat gekozen is, wat afviel en waarom
```

Vul in het bestand `id` (gelijk aan de longlist), `kop`, `kernclaim`, `keuze`, `gebeurtenisdatum` en `bronnen`.

## 4. Tijd en visueel plan

Verdeel eerst de tijd in `budget` per bericht, volgens Duur in `docs/format.md`.

```bash
node scripts/tijdsbudget.ts <naam>
```

**Maak dan per bericht het visuele plan, vóór je één clip zoekt.** De vijf vragen staan in `docs/visual-direction.md`. Houd er de objecten, de effecten en de voorbeelden naast. Wie eerst clips zoekt, houdt een kaart met stippen over.

## 5. Beeld en geluid

Zoek per bericht twee tot vier clips die elk iets anders laten zien, bij minstens vier soorten bronnen. Loop per clip de vragen over herkomst, herhaling, menselijk moment en geluid uit `docs/video-first.md` na. Zoek ook één korte uitspraak van een betrokkene.

```bash
python scripts/beeld.py artikel https://... --tekst
python scripts/beeld.py bekijk "https://...m3u8" --van 0:10 --tot 0:18 --stap 0.5
python scripts/beeld.py luister "https://...m3u8" --van 0:30 --tot 0:40 --taal es
python scripts/beeld.py kandidaat <naam> <beeldnaam> --soort video --fragment 0:12.5-0:14.5 --artikel https://... --uitgever "..." --titel "..." --gepubliceerd 2026-12-29 --url https://... --toont "..." --onderschrift "..." --maker "..." --credit "..." --locatie "..." --verificatie "..." --hoorbaar "..." --reden "Op dit moment ..." --bestand /pad/clip.mp4 --geknipt
```

- Haal clips op in een map buiten de repository en knip ze op maat. Bekijk het eerste en laatste halve seconde per frame.
- `--artikel` is de pagina waar het beeld staat, `--uitgever` wie het toont, `--maker` wie het maakte. Staat de maker nergens, laat hem weg en geef `--vroegste`. Is de opnamedatum onbekend, laat `--opname` weg.
- `--bestand` zet een gemerkte kopie in `prive/`, die nooit in git komt. Kon je een clip niet openbaar ophalen, laat het dan weg. Er komt een proefvenster en het blijft het voorkeursbeeld.
- De toestemming staat vanzelf op nog te vragen. Doe geen licentieonderzoek en benader niemand. Beeld van Wikimedia Commons of Open Beelden gaat met `zoek` en `haal`.
- Een portret voor een kaart komt uit een clip van de film zelf, met `kandidaat --soort foto` en daarna `vrijstaand`.

## 6. Script en storyboard

Werk per zin, nooit eerst de hele tekst. Maak per bericht één tabel in `redactie/<naam>.md`.

| Zin | Kaart, met niveau en voorwerp | Clip of kaart erboven | Camera | Wat de kijker als eerste ziet |
| --- | --- | --- | --- | --- |

1. Schrijf `zinnen` in het Engels binnen het aantal woorden uit het tijdsbudget. De eerste of tweede zin noemt het land en de partijen. Elke zin draagt bij aan de boodschap en is te herleiden tot een bron.
2. Kies per zin wat de kaart doet en welke visual erboven komt, of bewust alleen de kaart (`alleenKaart`). De reden gaat in `waarom`.
3. Vul `regieplan` met `niveau` en `mist`. Streef naar twee of drie animaties per bericht die iets uitleggen, liefst één die het nieuws naspeelt. Geef elk voorwerp een `bijschrift`. Laat `maat` weg.
4. Zoek coördinaten en geodata op. `python scripts/geodata.py --help` toont alle bronnen. Cijfers gaan één keer in `gegevens`.
5. Zet `wissel` met `plek`, `kop` en `soort` bij elk bericht. Kies `soort` volgens Overgangen in `docs/visual-direction.md`.
6. Vul `verhaal` en `handeling` in, in het Nederlands. Alles in beeld is Engels.
7. Gun het menselijke moment zijn tijd, met `mens` op de clip en een `pauze` van 0,5 tot 3 seconden in de zin ervoor. Zo mag één beeld 6,5 seconden lopen.

## 7. Het geheel

```bash
node scripts/camera.ts <naam>
node scripts/overzicht.ts <naam>
node scripts/gesproken.ts <naam>
```

Beslis welk bericht opent, waar twee berichten op elkaar lijken en of elke kaart iets vertelt. Een melding is een vraag en geen verbod. Is de film te lang, schrap dan zinnen volgens Duur. Verandert de volgorde, zet `gekozen` in de longlist dan ook zo en draai `ranglijst.ts` opnieuw. Doe nu de toets Alleen luisteren, liefst met een lezer die alleen de tekst krijgt, en vraag die ook elk bericht in één zin na te vertellen. Klopt dat niet met de boodschap, herschrijf dan.

## 8. Stem

```bash
node scripts/stem.ts <naam>
python scripts/voordracht.py <naam>
```

- Dit legt de stem vast en rekent vluchten en camera uit. Draai het opnieuw na elke wijziging in tekst of klinkende clip. Zonder budget of verplichte reden legt het niets vast. Kort dan eerst in.
- De laatste nieuwszin krijgt `pauze` 1.1.
- Zoek namen en vreemde woorden op. Een verkeerde klank gaat in `config/uitspraak-en.json` als hij vaker terugkomt, anders in `uitspraak` van die zin, liefst als klankschrift tussen dubbele haken, zoals `[[hˈuːθiːz]]`. Staat het woord ook in `config/stem-en-kokoro.json`, dan wint dat bestand.

## 9. Montage

Draai na elke wijziging de camera en los elke FOUT op. Kijk bij een WAARSCHUWING naar het beeld op die tijd.

```bash
node scripts/camera.ts <naam>
node scripts/overzicht.ts <naam>
node scripts/beeldverdeling.ts <naam>
node scripts/regie.ts <naam> --momenten
node scripts/labels.ts <naam>
```

- **Woorden.** `bij`, `op`, `tot` en `raakBij` verwijzen naar een gesproken woord in hetzelfde bericht. Het eerste telt. De tijden staan in `public/werk/<naam>/tijdlijn.json`.
- **Camera.** Laat `camera` leeg, dan kiest het systeem. Beschrijf alleen met `toon` wat te zien moet zijn als de keuze niet klopt of als een voertuig of gebouw `kantel` nodig heeft. Coördinaten met de hand vragen `handmatig` met een reden.
- **Vensters.** Elke clip staat in compositie `venster`, zonder `maat` en `plek`. Clips na elkaar gaan in `knippen`. Geef elke clip `tafereel`, dan ziet `beeldverdeling.ts` of hetzelfde beeld te lang staat.
- **Uitspraken.** Eén `uitspraak` tegelijk in compositie `kaartje`, nooit terwijl die persoon zelf spreekt. Zie Uitspraken in `docs/visuals.md`.
- **Namen en getallen** plaatst het systeem. Past er een niet, haal dan eerst een ander label weg met `tot`.
- **Geluid.** `bronGeluid` voor eigen geluid, `origineel` op een zin voor een uitspraak.
- Meldt `render.ts` RITME, los dat op met een sterkere handeling of een kortere zin en nooit met versiering.

## 10. Stilstaande beelden

```bash
node scripts/render.ts <naam> --beelden 0,2,5
```

Maak een beeld op elk moment waarop iets verandert en bekijk ze op 360 bij 640. Vraag bij elk beeld waar je oog heen gaat, of je het voorwerp herkent, of elke naam bij zijn eigen land staat en of iemand er een verkeerd feit uit kan halen.

## 11. Render en controle

Kijk eerst of het nieuws nog klopt en zet het tijdstip in `bronnenGeraadpleegd`.

```bash
node scripts/render.ts <naam>
python scripts/controle.py <naam>
python scripts/kijkblad.py <naam>
```

- Reken op ongeveer een half uur, dus render op de achtergrond. `controle.py` draait ook het geluid, ORBIT, de beweging en het scherm.
- Meldt de render een regel met DOCUMENT, dan klopt een document niet met de film. Herstel het bestand en niet het document.
- Doe de toets Alleen kijken en de journalistieke eindcontrole op de film, met tijdcodes, in `redactie/<naam>.md`. Beantwoord de controlevragen uit `docs/regie.md`, liefst door een eindredacteur met een frisse blik.
- Verandert er tekst, ga dan terug naar stap 8.

## 12. Oplevering

```bash
python scripts/oplevering.py <naam>
```

Dit maakt de preview en zet film, documenten, nieuwskeuze en metingen in één zip. Lever die op met een kort verslag: wat erin zit, de sterkste momenten met tijdcode, wat onzeker is, wat je niet kon beoordelen (zoals hoe de stem klinkt) en welke toestemming nog nodig is. Het blijft een conceptversie. Claude publiceert niets.

Leg `afleveringen/<naam>.json`, `redactie/<naam>*`, `opname/<naam>`, `public/beeld/<naam>` en `public/geo/<naam>` samen vast in git. Controleer met `git status` dat er geen film en geen beeld zonder toestemming bij zit.

Draai `npm test` vóór de commit en push naar de tak van de sessie. Mergen en een pull request doet de gebruiker. Vraagt een test om de status van een geografisch effect, verander dan alleen die ene regel in `docs/map-effects.md`.

**Verander bij een productie de code, het format en de richtlijnen niet.** De status in `docs/map-effects.md` is de enige uitzondering. Loopt iets vast, zoek dan een andere vorm en schrijf het op als verbeterpunt. Alleen een fout die de film tegenhoudt, herstel je, met een test erbij.
