---
name: nieuwe-aflevering
description: Maakt een nieuwe internationale weekaflevering van The World This Week (vier berichten met het grootste wereldnieuws, in ongeveer 88 tot 90 seconden) of een aflevering van Nederland in 60 seconden (zes berichten), in het Engels, van nieuwsselectie en beeldresearch tot gecontroleerde render, met eigen artikelen van de gebruiker, automatische selectie of een combinatie, en hervat een bestaande editie met een goedgekeurd beeld. Gebruik dit als de gebruiker vraagt om een nieuwe aflevering, het (Nederlandse) nieuws of nieuwsoverzicht van vandaag of deze week, een internationale weekaflevering of wereldnieuws, een periode opgeeft, nieuwslinks, geplakte artikelen of bijlagen aanlevert voor een aflevering, of toestemming voor een beeld meldt.
---

# Nieuwe aflevering

De gebruiker geeft een dag, week of periode op en soms eigen artikelen. Doe de rest zelfstandig en vraag geen beeldmateriaal. Dit bestand geeft de volgorde. De vaste afspraken staan in `CLAUDE.md`, de vorm in `docs/verhaal.md` en de smaak in `docs/regie.md`. De vormen boven de kaart staan in `docs/visuals.md` en de effecten in `docs/effects.md`. De nieuwskeuze van een internationale weekaflevering en de controle op gegevens staan in `docs/editorial.md`. Lees ze alle eerst.

**Een internationale weekaflevering volgt `docs/format.md`.** Naam, duur, aantal, opening, overgang, outro, audio-identiteit, stijl en stem liggen vast, dus vraag er niet naar. Begin met `node scripts/nieuw.ts`, met de laatste dag erachter bij een eerdere week en met `--stem vrouw` alleen als de gebruiker om een vrouwenstem vraagt. Waar hieronder zes staat, is dat dan vier. De velden staan met uitleg in `src/aflevering.ts`.

| Stap | Resultaat |
| --- | --- |
| 1. Opdracht | `selectie`, `periode`, `datum` en de onderwerpen van de gebruiker |
| 2. Kandidaten met beeld | `redactie/<naam>.md` met circa negen kandidaten. Bij de weekaflevering eerst de ranglijst, dan per bericht het visuele plan en pas daarna het beeld |
| 3. Keuze van zes | Zes berichten met `keuze`, feiten en gekozen beeld in het afleveringsbestand |
| 4. Script en kaart samen | Bij de weekaflevering eerst een tijdsbudget per bericht. Daarna per zin wat er op de kaart gebeurt en welk tweede beeld erbij staat. Bij de weekaflevering ook een `regieplan` per bericht, volgens `docs/visual-direction.md` |
| 5. Het geheel beoordelen | Eén overzicht met zes regels, volgorde vastgesteld |
| 6. Stem | Gemeten woordtijden, hooguit 75 seconden. Bij de weekaflevering een streefduur van 88 tot 90, zie Duur in `docs/format.md` |
| 7. Montage | Alles op zijn woord, zonder stilstand |
| 8. Controle en conceptversie | Film, kijkblad, beeldverslag en vastgelegde stem |
| 9. Beeld vrijgeven | Publicatieversie van dezelfde editie |

**Een nieuwe omgeving** heeft eerst dit nodig. Clips en stemmodel staan niet in git. Het stemmodel komt vanzelf binnen bij de eerste stem.

```bash
npm ci
pip install -r requirements.txt -r requirements-redactie.txt
export REMOTION_BROWSER=$(ls /opt/pw-browsers/*/*/chrome-headless-shell | tail -1)
```

**Dezelfde aflevering met een andere stem** is geen nieuwe productie. Draai `node scripts/stem.ts <naam> vrouw` of `man` en ga door bij stap 8. Tekst, beeld en regie blijven gelijk. Spreekt een betrokkene in een clip, dan kan het script melden dat de ondertitel voor of achter loopt, omdat de andere stem een ander tempo heeft. Verander dan `pauze` in de zin vóór de uitspraak met precies het genoemde aantal seconden en draai `node scripts/stem.ts <naam>-vrouw`.

## Wie doet wat

De hoofdsessie kiest de zes berichten en is de enige die het afleveringsbestand, `redactie/` en `beeld.json` schrijft. De rollen hieronder kan zij zelf vervullen of aan subagents geven.

| Rol | Krijgt | Levert | Wanneer |
| --- | --- | --- | --- |
| Nieuwsonderzoeker | Periode, peildatum en een deel van de kandidaten, met de wensen van de gebruiker | De nieuwsvelden van stap 2 per kandidaat, als tekst | Stap 2, hooguit drie tegelijk |
| Beeldredacteur | Een kandidaat met gecontroleerde feiten | Het beste beeld en hooguit twee reserves, met link, credit, tijdcode en één zin motivatie. Rangschikt alleen op de vragen onder Het beeld kiezen in `docs/regie.md` en noemt geen licenties | Stap 2, naast de nieuwsonderzoeker |
| Scriptredacteur | De zes gecontroleerde kandidaten | Engelse tekst en `verhaal` | Stap 4 |
| Beeldregisseur | Dezelfde zes kandidaten en de tekst | Per zin de handeling op de kaart en de visual met `waarom` volgens `docs/visuals.md`, en alleen als het helpt een effect volgens `docs/effects.md` | Stap 4, samen met de scriptredacteur |
| Eindredacteur | Alleen de film, het kijkblad, het afleveringsbestand, `redactie/<naam>.md`, `docs/verhaal.md` en `docs/regie.md` | Antwoord op de controlevragen en een lijst met fouten en tijdcodes, zonder zelf iets te wijzigen | Stap 8, met een frisse blik |

Een feit dat niet in de gecontroleerde kandidaten staat, komt er bij script of beeld niet alsnog in. Ga dan terug naar de bron. Renderen gebeurt alleen met de bestaande scripts.

## 1. Opdracht

### Periode

Kijk eerst hoe laat het is met `TZ=Europe/Amsterdam date`.

| De gebruiker vraagt | `selectie.soort` | Periode | Naam |
| --- | --- | --- | --- |
| Een datum of periode | `periode`, of `dag` bij één datum | Precies wat er gevraagd is, dit gaat voor alles | `<laatste dag>-periode` of `<datum>-dag` |
| Vandaag, dagelijks, dageditie | `dag` | Vandaag en gisteren, voor het nieuws van de afgelopen 24 uur | `<datum>-dag` |
| Een internationale weekaflevering, wereldnieuws of het nieuws van de week uit de wereld | `week`, met `"bereik": "wereld"` | Vandaag en de zes dagen ervoor | `<datum>-wereldweek` |
| Deze week, weekoverzicht of niets bijzonders | `week` | Vandaag en de zes dagen ervoor | `<datum>-week` |

- Zoek bij een dag nooit verder terug, ook niet als er weinig nieuws is. Vind je geen zes goede berichten, meld dat dan en vraag of de periode ruimer mag.
- `datum` is de laatste dag van de periode. Loopt een gevraagde periode door in de toekomst, dan eindigt ze vandaag.
- `peildatum` is de dag waarop je de feiten voor het laatst hebt nagekeken. Zet het tijdstip in `bronnenGeraadpleegd` en de vraag van de gebruiker in `opdracht`.
- Bestaat de naam al, zet er dan `-v2` achter.
- Noem de gekozen periode en de onderwerpen van de gebruiker in één zin voordat je begint met zoeken.

### Ontwerpstijl

Elke video is in de stijl `NOS`. Vraag er niet naar, laat `theme` weg en gebruik nergens `--theme`. Maak ook geen tweede render of vergelijking in een andere stijl. Vraagt de gebruiker om een oude aflevering in een nieuwe render, dan volgt die vanzelf het bestand.

### Eigen artikelen

De gebruiker kan een link, geplakte tekst of een bijlage meegeven. Dat is een gekozen onderwerp, tenzij er ter inspiratie of optioneel bij staat. Dan is het een gewone kandidaat voor stap 2.

1. Lees alles. Voeg links en teksten over dezelfde gebeurtenis samen tot één onderwerp met meer bronnen.
2. Tel daarna de verschillende gekozen onderwerpen.

   | Gekozen | Wat je doet |
   | --- | --- |
   | Geen | Je kiest er zelf zes |
   | Een tot en met vijf | Die staan vast. Je vult zelf aan tot zes andere gebeurtenissen |
   | Zes | De inhoud ligt vast. Zoek geen andere kandidaten |
   | Meer dan zes | Leg één korte keuze voor welke zes het worden, met je aanbeveling. Wacht op het antwoord |

3. Gaf de gebruiker een volgorde, leg die dan vast met `plek`. Anders kies jij in stap 5.
4. Schrijf een gevraagde invalshoek, foto, clip of tijdcode in `wens`. Neem die mee in de beeldresearch en het storyboard. Klopt een wens niet met wat het beeld laat zien, meld dat dan.

- Een eigen keuze valt niet af op nieuwswaarde, aantrekkingskracht of gebrek aan beeld. De feiten controleer je net zo streng als bij elk ander bericht.
- Opent een link niet, zoek dan een primaire of bevestigende bron voor dezelfde gebeurtenis. Omzeil geen betaalmuur of inlog.
- Blijven de kernfeiten onzeker of valt het bericht buiten de periode, meld dat kort en overleg. Stemt de gebruiker in met een ouder bericht, zet dat dan in `buitenPeriode`.
- Kwam het onderwerp al eerder langs, zoek dan de nieuwe ontwikkeling en meld het als die er niet is.
- Zet van geplakte tekst en bijlagen alleen een korte omschrijving in `aangeleverd`.
- Kiezen voor een artikel is geen toestemming voor de foto. Die leg je apart vast in stap 3.

## 2. Kandidaten met hun beeld

**Internationale weekaflevering.** Sla de telling, de onderwerpen en de feeds hieronder over. Maak eerst de longlist en de ranglijst volgens `docs/editorial.md` en leg de keuze vast met `node scripts/ranglijst.ts <naam>`. Lees daarna de bronnen van de gekozen berichten, met punt 1 hieronder.

**Maak dan per bericht het visuele plan, vóór je één clip zoekt.** De vijf vragen staan onder Het visuele plan in `docs/visual-direction.md`. Houd er `docs/kaartobjecten.md` en de tabel bovenaan `docs/map-effects.md` naast. Zo weet je welk deel de kaart zelf naspeelt en voor welk deel je beeld zoekt. Doe je dit later, dan vullen de vensters de film en blijft de kaart een achtergrond met stippen.

Zoek daarna beeld, alleen bij de gekozen berichten, met punt 2 hieronder. **Begin met bewegend beeld, volgens `docs/video-first.md`.** Zoek per bericht twee tot vier verschillende fragmenten bij minstens vier soorten bronnen. Beoordeel van elk fragment ook het geluid en zoek naar een korte uitspraak van een betrokkene. Vind je geen goed beeld, dan blijft het bericht staan en vertelt de kaart het.

**Elke andere aflevering.** Reken op circa negen kandidaten, de onderwerpen van de gebruiker meegeteld. Zoek breed naar nieuws met een zichtbaar of voelbaar gevolg voor de doelgroep. Denk aan muziek en artiesten, publieke relaties en opvallende uitspraken, politiek en machtsstrijd, Trump en andere internationale hoofdrolspelers, wereldeconomie, oorlog en de gevolgen, criminaliteit, geweld, drugs, technologie, sport, geld, school, reizen en online cultuur.

Begin bij de NOS-feeds op `https://feeds.nos.nl/` (`nosnieuwsalgemeen`, `nosnieuwsbinnenland`, `nosnieuwsbuitenland`, `nosnieuwspolitiek`, `nosnieuwseconomie`, `nosnieuwscultuurenmedia`, `nosnieuwstech` en `nossportalgemeen`). Vul aan met een zoekopdracht per onderwerp en zoek per verhaal de primaire bron, zoals rechtspraak.nl, knmi.nl, cbs.nl, rijksoverheid.nl, een gemeente, een artiest of een club. Doe dit vóór er een script is.

1. Lees de bronnen zelf. Controleer cijfers, namen, plaatsen en datums. Houd gebeurtenis en publicatie uit elkaar. Spreken bronnen elkaar tegen, kies dan de voorzichtige formulering.
2. Zoek per serieuze kandidaat het beste beeld op het hele openbare internet. Begin bij de oorspronkelijke publicatie en kijk ook bij persbureaus, fotografen, regionale omroepen, officiële kanalen, YouTube, TikTok, X, Instagram en ooggetuigen. Zoek op de gebeurtenis met de plaats en de datum, in het Nederlands, het Engels en de taal van het land.

   ```bash
   python scripts/beeld.py artikel https://... --tekst
   python scripts/beeld.py bekijk "https://...m3u8"
   python scripts/beeld.py bekijk "https://...m3u8" --van 0:10 --tot 0:18 --stap 0.5
   ```

   `artikel` toont wat er op de pagina staat, met credits en adressen van clips. `bekijk` maakt een blad met tijdcodes. Haal clips op in een map buiten de repository, knip ze op maat en kijk het eerste en laatste halve seconde per frame na. Bekijk elk beeld zelf en lees het fragment af. Rangschik met de vragen onder Het beeld kiezen in `docs/regie.md`. Zoek de credit en de vroegste plaatsing op en stop daar.
3. Vergelijk met eerdere edities. Komt een onderwerp terug, dan moet er een concrete nieuwe ontwikkeling zijn.

   ```bash
   jq -r 'select(.soort == "nieuws") | .datum as $d | .scenes[] | select(.kop) | [$d, .kop, .kernclaim] | @tsv' afleveringen/*.json | sort -u
   ```

Schrijf alle kandidaten in `redactie/<naam>.md`, ook de afvallers.

```markdown
## Korte naam van de kandidaat
- Nieuwe ontwikkeling: wat er is gebeurd, waar en op welke datum
- Aangeleverd door de gebruiker: nee, of welke link of omschrijving en welke wens
- Waarom nu kijken: waarom een 16-jarige binnen twee seconden wil weten hoe het zit
- Het moment: het echte moment, detail of verschil dat je kunt laten zien
- Voor de kijker: wat iemand hiervan merkt, alleen als een bron dat zegt
- Gevoel: verbazing, spanning, herkenning, plezier, nieuwsgierigheid of ernst
- Bevestigd: de feiten, met link en publicatiedatum
- Voorbehoud: wat nog niet vaststaat
- Beste beeld: wat er concreet op te zien is, met link, onderschrift, maker, datering, tijdcode en één zin motivatie
- Op de kaart: de twee of drie stappen van het verhaal, elk met een werkwoord, een plek en de bron die dat beschrijft
- Eerder gebracht: nee, of in welke editie en wat er nu nieuw is
- Besluit: gekozen of afgevallen, met de reden
```

## 3. Keuze van zes

Bij een internationale weekaflevering ligt de keuze al vast in de ranglijst. Ga dan door met het afleveringsbestand hieronder, met de `id` van elke scène gelijk aan die in de longlist en met `volg.naam`.

De onderwerpen van de gebruiker staan vast. Kies de rest op nieuwswaarde én op de aantrekkingskracht voor de doelgroep. Zijn berichten daarin vergelijkbaar, kijk dan naar de kracht van het beeld, naar wat je zichtbaar kunt maken en naar een ander gevoel dan de andere vijf. Vul in `redactie/<naam>.md` elk besluit in.

Bij een internationale weekaflevering vul je het bestand van `scripts/nieuw.ts`. Maak anders `afleveringen/<naam>.json` met `"soort": "nieuws"`, `"regie": true`, `"werkwijze": 3`, `"taal": "en"`, `intro`, `outro`, `selectie`, `volg` en zes scènes met `keuze`, `kernclaim`, `gebeurtenisdatum` en `bronnen`.

Leg per bericht het gekozen beeld vast, wat de licentie ook is.

```bash
python scripts/beeld.py kandidaat <naam> <beeldnaam> --soort video --fragment 0:12.5-0:14.5 --artikel https://... --uitgever "..." --titel "..." --gepubliceerd 2026-12-29 --url https://... --toont "..." --onderschrift "..." --maker "..." --persbureau "..." --credit "..." --archief "..." --reden "Op dit moment ..."
```

- `--artikel` is de pagina, foto, video of post waar het beeld staat en `--uitgever` de site of het kanaal dat het toont. De maker komt uit de credit. Staat die nergens, laat `--maker` en `--persbureau` weg en geef de vroegst gevonden bron met `--vroegste`.
- Neem het onderschrift letterlijk over. Laat `--opname` weg als de opnamedatum er niet staat.
- Kon je een clip niet bekijken, dan is het `--fragment onbekend`, of de tijdcode van de gebruiker. Hij blijft het voorkeursbeeld met een proefvenster op de geplande tijd. Zoek geen ander beeld omdat dit niet te openen of niet vrij is.
- Heb je het bestand openbaar kunnen ophalen, zonder inlog, betaalmuur of andere blokkade te omzeilen, dan zet `--bestand` een gemerkte kopie in het concept. Die blijft in `prive/`.
- Geef bij een clip ook `--locatie`, `--verificatie`, `--hoorbaar` en waar bekend `--rechthebbende` en `--voorwaarden` mee, en `--geknipt` als het bestand al op maat is gesneden.
- De status is vanzelf nog te vragen. Doe geen licentieonderzoek en vraag niets aan makers.
- Staat het beste beeld toevallig op Wikimedia Commons of Open Beelden, gebruik dan `zoek` en `haal`. Het komt dan direct in de aflevering. Wikimedia vraagt soms minuten rust, het script wacht die af.
- Klopt onderwerp, plaats of productversie niet aantoonbaar, kies dan een ander beeld. Een headline of getal vervangt het echte beeld niet. Bestaat er nergens passend beeld, kies dan een andere kandidaat. Bij een onderwerp van de gebruiker overleg je eerst.

## 4. Script en kaart samen

Schrijf nooit eerst de hele tekst om er daarna beeld bij te zoeken. Werk per zin, volgens `docs/verhaal.md`.

**Weekaflevering, eerst het tijdsbudget.** Verdeel de tijd voordat je een zin schrijft, volgens Duur in `docs/format.md`. Zet per bericht `budget` met `seconden` en `waarom`, en zet de verdeling met de reden ook in `redactie/<naam>.md`. Het script zegt hoeveel woorden er per bericht passen.

```bash
node scripts/tijdsbudget.ts <naam>
```

Draai het opnieuw als de tekst er staat. Zit een bericht of de film boven het budget, schrap dan nu en niet pas na de stem.

1. Maak per bericht het storyboard: de zin, wat er op dat werkwoord op de kaart gebeurt en welke visual erboven komt. Zet er in de weekaflevering het niveau van de kaart en de camera bij, met het visuele plan als begin. Kies die zelf per zin met de vragen in `docs/visuals.md` en noteer ook welke vormen afvielen. Zet de tabel in `redactie/<naam>.md`. Een zin zonder handeling herschrijf je of schrap je.
2. Kies per handeling iets uit de bibliotheek in `docs/verhaal.md`. Past er niets echt, bouw dan een nieuwe zoals daar staat. Kijk welke animaties de laatste twee afleveringen gebruikten en wissel af.

   ```bash
   jq -r 'select(.werkwijze == 3 and .soort == "nieuws") | .datum as $d | .scenes[] | [$d, .id, ([.objecten[] | .soort + ":" + (.vorm // "")] | unique | join(" "))] | @tsv' afleveringen/*.json | sort | tail -12
   ```

3. **Weekaflevering.** Schrijf het `regieplan` met `niveau` en `mist`, en kies twee of drie animaties die iets uitleggen, liefst één die het nieuws naspeelt. Geef elk voorwerp een `bijschrift` en `kantel` waar dat nodig is en laat `maat` weg, dan krijgt het de juiste maat. Bepaal per passage wat de kijker als eerste ziet en wat daarvoor weggaat, zie Eén ding tegelijk. Zie `docs/visual-direction.md`. Houd één verhaallijn per bericht, zie `docs/editorial.md`.
4. Laat het gevolg van elke stap staan en laat de volgende erop doorbouwen. Geef een voorwerp alleen een `tot` als het verhaal echt verder gaat.
5. Schrijf `zinnen` in het Engels, met het aantal woorden uit het tijdsbudget, en anders uit De tekst in `docs/verhaal.md`. **Noem in de eerste of tweede zin van elk bericht het land en de partijen**, volgens Te volgen zonder beeld in `docs/editorial.md`. Toets elke zin aan de bron. Zet een naam of afkorting die verkeerd klinkt in `uitspraak`.
6. Vul `verhaal` en `handeling` in. `kernclaim`, `verhaal` en `handeling` zijn voor de redactie en blijven Nederlands. Alles wat in beeld komt is Engels.
7. Zoek de coördinaten van elke plek op. Haal alleen geodata op als de handeling dichterbij komt dan het gewone kaartbeeld aankan.

   ```bash
   pip install -r requirements-kaart.txt
   python scripts/geodata.py --help
   ```

   Gaat het nieuws over een plek die zichtbaar is veranderd, kijk dan eerst of twee gedateerde satellietopnamen dat laten zien. `opname` haalt één dag op. Leg ze met `onthulBij`, `voor`, `na` en `credit` over elkaar. Vergelijk ze zelf met wat de bron beweert.

## 5. Het geheel beoordelen

Zet de zes berichten naast elkaar voordat er een definitieve stem is. Laat eerst de camera uitrekenen, met een geschatte klok, want de stem moet weten hoe ver hij vliegt.

```bash
node scripts/camera.ts <naam>
node scripts/overzicht.ts <naam>
```

Neem vier beslissingen en verwerk ze in het bestand.

1. Welk bericht opent? Een volgorde van de gebruiker staat vast. De volgorde van `scenes` is de volgorde van de film.
2. Waar lijken berichten onbedoeld op elkaar? Pas de minst passende opening aan.
3. Waar mag de kijker zelf iets ontdekken, en is daar tijd voor?
4. Speelt elke animatie op de kaart het nieuws na, en zijn de zes onderling echt anders? Het overzicht zet ze onder elkaar.

Het overzicht noemt ook een laat of ontbrekend antwoord, zes keer hetzelfde gevoel, kreten, dubbele onderwerpen, gelijke openingen, een te lange tekst, bronnen uit eerdere edities en alles wat nog mist. Een melding is een vraag en geen verbod. Is de film te lang, schrap dan volgens Duur in `docs/format.md`.

**Doe nu de toets Alleen luisteren** uit `docs/editorial.md` op de tekst uit `node scripts/gesproken.ts <naam>` en verbeter de zinnen die half of niet te volgen zijn. Zet de gekozen volgorde en de reden onderaan `redactie/<naam>.md`.

## 6. Stem

```bash
node scripts/stem.ts <naam>
```

- Dit maakt de stem, legt hem vast en rekent de vluchten en de camera uit tot de duur niet meer verandert. Draai het opnieuw na elke wijziging in de tekst, in de slotzinnen of in een clip die klinkt. De film loopt daarna vanzelf door tot ORBIT is uitgeklonken, zie `docs/audio-branding.md`. Losse stappen kunnen ook, met `scripts/spraak.py` en `scripts/camera.ts`.
- De stem staat al in het bestand. Verander hem alleen als de gebruiker daarom vraagt, zie De stem in `docs/regie.md`. In een gewone dag- of weekaflevering zet dit script de standaard erin. In de weekaflevering staan `aanloop` en `uitloop` al goed. Gebruik anders 2 en 1.3.
- Vul `intro`, `outro` en bij elk bericht `wissel` in volgens `docs/verhaal.md` onder Begin, wissel en eind. Zet bij de laatste nieuwszin `pauze` ongeveer 0.6 hoger dan `volg.eerder`, dus op 1.1 in de weekaflevering, zodat de gedachte af is voordat de outro komt.
- Zet bij een sterk beeld een `rustpunt` en in de zin ervoor een `pauze` van 0.5 tot 1.3 seconde
- Het script noemt de duur per bericht. In een gewone aflevering stopt het boven 75 seconden. In de weekaflevering schat het eerst de duur uit de tekst en meet het daarna de stem. Ontbreekt een tijdsbudget of een verplichte reden, dan legt het niets vast. Kort dan eerst de tekst in. Schrijf pas een reden op als alles wat weg kan al weg is.
- `node scripts/overzicht.ts <naam>` zet bij een weekaflevering elke gemeten tijd naast de richtlijn. Een LET OP mag blijven staan als het verhaal de tijd nodig heeft. Schrijf dan in de redactie waarom.
- **Uitspraak.** Loop namen, plaatsen en vreemde woorden na tegen een woordenboek. Zet een verkeerde klank in `config/uitspraak-en.json` als het woord vaker terugkomt en anders in `uitspraak` van die zin. Schrijf hem zoals een Engelstalige hem zou lezen, of als klankschrift tussen dubbele haken, zoals `[[hˈuːθiːz]]` voor Houthis. Dat laatste is precies.
- Meet daarna of de speelrichting terug te horen is, want je kunt zelf niet luisteren. Eindigt een vraag niet omhoog of hebben alle zinnen hetzelfde tempo, pas dan eerst de tekst aan.

   ```bash
   python scripts/voordracht.py <naam>
   ```

- Open `public/werk/<naam>/tijdlijn.json` en leg elke handeling op haar woord.
- Verander je daarna kaart, beeld of compositie, draai dan `node scripts/camera.ts <naam>` opnieuw.

## 7. Montage

De indeling, het tweede beeld en de geluiden staan in `docs/verhaal.md`. Hier staat alleen wat je in het bestand moet weten.

- **Woorden.** `bij`, `op`, `tot` en `raakBij` verwijzen naar een gesproken woord in hetzelfde bericht. Komt het woord vaker voor, dan telt het eerste. Een inslag of klap valt precies op het woord.
- **Camera.** Laat `camera` leeg en zet er zelf geen coördinaten of zoom in. Alles staat in `docs/camera.md`. Zo werk je:
  1. Leg eerst vast wat er op de kaart en erboven staat. De camera volgt daaruit.
  2. Draai `node scripts/camera.ts <naam>` na elke wijziging aan tekst, stem, kaart, beeld of compositie. Vergeet je dat, dan stopt de render.
  3. Los elke FOUT op. Neem eerst de andere compositie die er staat, of toon iets op een ander moment. Bekijk bij elke WAARSCHUWING het beeld op die tijd.
  4. Klopt een shot inhoudelijk niet, beschrijf dan met `toon` wat er te zien moet zijn. Een stand met de hand is het laatste middel, met de reden in `handmatig` en in de redactie.
  5. Wil je weten waarom de camera ergens staat, render dan een beeld met `--diagnose`.
- **Namen en getallen.** Hun plek kiest het systeem zelf, samen en vast voor de hele film. Verschuif niets met de hand. Meldt `scripts/camera.ts` of de render dat een naam of cijfer geen plek krijgt, bekijk dan `node scripts/labels.ts <naam>` en laat een ander label eerder ophouden, kies een andere compositie of haal een naam weg.
- **Satellietbeeld.** Haal een gedateerd beeld op met `scripts/geodata.py opname`. Dat legt er vanzelf een ruimer beeld van dezelfde dag onder, zodat de vlucht erheen en terug natuurlijk overgaat in de kaart. Meer staat in `docs/camera.md`.
- **Effecten.** Kies ze per zin volgens `docs/effects.md`, elk met `waarom` op het woord waar de blik heen moet. Er is er hooguit één tegelijk die zelf de aandacht vraagt. De meeste visuals hebben er geen nodig. Vraag de gebruiker er niet om.
- **Regie.** `node scripts/regie.ts <naam>` meet de maten van de vensters, de niveaus van de kaart en hoeveel animaties, voorwerpen, lijnen en labels er zijn. Staat een bericht nergens op niveau 3, kijk dan nog één keer in `docs/kaartobjecten.md`. Lees het als hulp bij je oordeel en haal geen aantal met versiering.
- **Uitspraken.** Wat een persoon of instantie zegt, komt op een `uitspraak` in compositie `kaartje`, één tegelijk, nooit in een stempel en nooit terwijl die persoon zelf spreekt. De drie vormen staan onder Uitspraken in `docs/visuals.md`.
- **Leestijd.** `node scripts/overzicht.ts <naam>` toont per visual hoelang hij echt te lezen is en hoeveel er nodig is. Los elk tekort op voor de render.
- **Wissel.** Kies per overgang `soort` uit `bol`, `uit`, `streek` en `rustig`, zie Overgangen in `docs/visual-direction.md`. De rest gaat vanzelf. De eerste visual van een bericht komt nooit eerder dan een derde seconde na de start, reken daarop bij de leestijd.
- **Geografische effecten.** Kies ze vóór de tekst vaststaat, met de twaalf vragen onder Kiezen in `docs/map-effects.md`, en leg ze vast in `geo` met `waarom`. Vraag de gebruiker er niet om. Zo werk je:
  1. Zoek eerst de gegevens: de bron, de link, de peildatum en of het gemeten is. Zonder betrouwbare gegevens komt er geen effect.
  2. Zet cijfers één keer in `gegevens` en verwijs er vanuit `geo` en de visual naar.
  3. Haal vormen en routes op met `scripts/geodata.py`. Kijk elk satellietbeeld zelf na op bewolking en datum.
  4. Los elke regel met KAART uit `node scripts/overzicht.ts <naam>` op. Meestal helpt een andere compositie of een langere periode. Draai daarna de camera opnieuw.
  5. Zet een markering, kring of puls alleen nog waar geen geografisch effect het verhaal al vertelt.
- **Compositie.** Kies per hoofdvisual de plek en maat met de tien vragen onder Kiezen in `docs/compositions.md` en geef elke `visual` een `compositie` met `waarom`. Vraag de gebruiker er niet om. Zo werk je:
  1. Draai na de stem `node scripts/overzicht.ts <naam>`. Onderaan staat per visual waar hij kan staan en wat hij op de kaart zou bedekken.
  2. Beslis per zin of het beeld weggaat, blijft staan of van plaats verandert. Gaat de volgende zin over hetzelfde, laat het dan staan met `dan`.
  3. Geef een hoofdpersoon `held` en daarna ruimte voor zijn woorden. **Elke clip staat in de weekaflevering in `venster`, standaard middenonder op 72 procent.** Clips die op elkaar volgen komen in `knippen`, zodat het venster stilstaat en alleen de inhoud wisselt. Kies per bericht één maat en één plek, en wijk alleen af met een reden uit `docs/visual-direction.md`. In een andere aflevering geef je beeld van de gebeurtenis zelf `groot`, staand beeld `staand` en beeld naast een kaartverhaal `compact`. Houd lange tekst en grafieken op `laag`.
  4. Draai `node scripts/camera.ts <naam>` na elke andere compositie. De camera zet het onderwerp zelf in de vrije ruimte.
  5. Bekijk stilstaande beelden vlak voor, tijdens en na elke verplaatsing.
- **Luchtfoto's.** Zet `heel` aan als er datums bij staan.
- **Prognose in een ranglijst.** Zet `verwacht` bij die rij, dan staat er een lijn en een label tussen het gemeten en het verwachte cijfer.
- **Visuals.** Er staat één hoofdvisual tegelijk in `visuals`, elk met `waarom`. Een tweede kan erbij met `samen`, alleen als hij bij de eerste hoort. Laat een getal starten op het woord zelf en geef onderdelen een eigen `bij`. Vertelt de kaart de zin alleen, gebruik dan `alleenKaart`. `vensters` en `kaartjes` zijn alleen voor oudere afleveringen.
- **Personen.** Staat iemand in `portret`, `duo` of `quote`, knip de foto dan uit met `beeld.py vrijstaand` en bekijk de randen.
- **Schaal.** `maat` bij de nieuwe animaties is een deel van het scherm. Bij `val` en `dartbord` is het een maat in kilometers, reken op ongeveer een zesde van `breedte`.
- **Vlaggen.** Beoordeel bij elk bericht of een vlag iets toevoegt, volgens Vlaggen over landen in `docs/regie.md`. Een wens van de gebruiker leg je vast in `vlaggen`.
- **Origineel geluid en uitspraken.** Volg `docs/video-first.md`. Een clip krijgt geluid met `bronGeluid` en een betrokkene spreekt met `origineel` op een zin. De clip moet met `--bestand` zijn vastgelegd.
- **Opening.** Kies met de tabel onder De eerste seconden in `docs/format.md` waarmee de film begint en bekijk de eerste drie seconden apart.
- **Verband tussen beelden.** Loop elke snede na volgens Monteer eerlijk in `docs/video-first.md`.
- **Echte video.** Draai na de stem `node scripts/beeldverdeling.ts <naam>` en los elke LET OP op, of schrijf in de redactie waarom het niet kan. Wissel fragmenten op een woord met `knippen`. Alles staat in `docs/video-first.md`.
- **Ritme.** `render.ts` meldt per tijdcode waar iets stilvalt. Los dat op met een sterkere handeling of een kortere zin, niet met versiering.

## 8. Controle en conceptversie

1. Controleer eerst of het nieuws nog klopt, volgens Vlak voor de definitieve render in `docs/editorial.md`. Render daarna stilstaande beelden met `node scripts/render.ts <naam> --beelden 0,2,5` op elk moment waarop iets verandert. Kijk op telefoongrootte of namen, stempels, voorwerpen en de headline elkaar niet bedekken en of niets onder de ondertitel verdwijnt. Vraag bij elk voorwerp: herken ik het zonder uitleg, en kan iemand er een verkeerd feit uit halen?
2. Render de conceptversie en controleer haar.

   ```bash
   node scripts/render.ts <naam>
   python scripts/controle.py <naam>
   python scripts/kijkblad.py <naam>
   python scripts/schermcontrole.py <naam>
   python scripts/beweging.py <naam>
   node scripts/beeldverdeling.ts <naam>
   node scripts/regie.ts <naam> --momenten
   ```

3. Controleer het geluid. Zonder render hoor en meet je het al met de eerste twee opdrachten, `controle.py` herhaalt de meting.

   ```bash
   node scripts/geluid.ts <naam>
   python scripts/geluid.py --controle <naam>
   python scripts/branding.py <naam>
   ```

   De laatste hoort bij de weekaflevering en zegt of ORBIT op de titel en op Following valt, of hij uitklinkt en of de stem erboven blijft.

   - Klinkt elk accent op de beeldactie waar het bij hoort, en heeft een bericht er niet meer dan nodig?
   - Blijft de stem bij elk woord ruim boven het accent? Let op de zachte woorden direct ervoor en erna, die staan in de meting apart genoemd. Is het te krap, zet dan het volume lager of kies een ander moment.
   - Krijgt belangrijk origineel geluid een stuk zonder stem en zonder accent?
   - Kan niemand een accent voor een geluid van de gebeurtenis zelf houden?

   Kun je niet luisteren, zeg dat dan bij de oplevering en noem de tijdcodes van de accenten, zodat de gebruiker ze kan beoordelen.
4. Doe de toets Alleen kijken en de journalistieke eindcontrole uit `docs/editorial.md` op de gerenderde film, en herhaal Alleen luisteren als de tekst nog veranderde, en zet de antwoorden in `redactie/<naam>.md`. Laat de eindredacteur de echte film en het kijkblad beoordelen met de controlevragen uit `docs/regie.md` en zet de antwoorden met tijdcodes in `redactie/<naam>.md`. Eerst zonder geluid met afgedekte kop en ondertitels, daarna met de woordtijden ernaast. Verbeter wat klopt.
5. Verandert de tekst nog, draai dan `node scripts/stem.ts <naam>` opnieuw. Dat legt de nieuwe stem meteen vast.

6. Werk de teststatus bij in `docs/visuals.md` en `docs/effects.md` als een vorm of effect voor het eerst in een aflevering zit. Leg een nieuwe afspraak met de gebruiker vast in het bestand waar die regel thuishoort.
7. Leg `afleveringen/<naam>.json`, `redactie/<naam>.md`, `opname/<naam>`, `public/beeld/<naam>` en `public/geo/<naam>` samen vast in git. Controleer dat er geen beeld zonder toestemming tussen zit.

Lever de film, ondertitels, bronnenlijst en het beeldverslag op, met de voorwerpen en kaartanimaties uit `regie.ts --momenten`. Het beeldverslag noemt per beeld wat te zien is, de link, de maker en het fragment, en bovenaan één keer welke toestemming de gebruiker nog regelt. Vergelijk drie tijden uit het beeldverslag met de film zelf. Noem in de oplevering per bericht of de gebruiker het koos of dat Claude het aanvulde. Noem daarna de periode, vervangen beelden, onzekerheden, de tijdcodes van de sterkste scènes en wat je niet kon beoordelen, zoals hoe de stem klinkt.

## 9. Beeld vrijgeven in dezelfde editie

Meldt de gebruiker toestemming of een andere status, begin dan hier. Nieuwsselectie, tekst en stem blijven staan.

1. Leg de status vast. Een vrijgegeven bestand komt in `prive/` en niet op GitHub. Gebruik `--repo-mag` alleen als de toestemming ook plaatsing in deze openbare repository dekt.

   ```bash
   python scripts/beeld.py toestemming <naam> <beeldnaam> gevraagd --datum 2026-12-29
   python scripts/beeld.py toestemming <naam> <beeldnaam> verleend --datum 2026-12-30 --door "..." --bewijs "..." --bestand /pad/naar/foto.jpg
   ```

   Bij een clip wordt het vastgelegde fragment uit het bestand geknipt. Is het bestand al op dat stuk gesneden, geef dan `--start 0` en `--duur` mee. Zonder `--bestand` geldt de conceptkopie, als die er nog is.

2. Draai `python scripts/spraak.py afleveringen/<naam>.json`. Er moet staan dat de vastgelegde stem is gebruikt.
3. Kijk met stilstaande beelden uitsnede, timing, label en ring na. Zet daarna `uitsnedeVoor` bij elke visual met dit beeld op de acht tekens die de render noemt.
4. Kijk of het nieuws nog klopt. Is een feit achterhaald, meld dat dan en pas niets stilzwijgend aan.
5. Is alles vrijgegeven, maak dan de publicatieversie. Beide opdrachten stoppen als er iets openstaat.

   ```bash
   node scripts/render.ts <naam> --publicatie
   python scripts/controle.py <naam> --publicatie
   ```

Staat een bestand in `prive/`, render dan hier en niet via Actions. In een nieuwe sessie is dat bestand weg, vraag de gebruiker dan om het opnieuw mee te sturen. Is de toestemming geweigerd, leg dan het op één na beste beeld aan de gebruiker voor. Na akkoord vervang je het met `kandidaat` of `haal` en `--vervang`, of je zet `"gebruik": "alternatief"` met een `gebruikReden`. Meld de vervanging bij de oplevering. De gebruiker publiceert zelf.
