---
name: nieuwe-aflevering
description: Maakt een nieuwe aflevering van Nederland in 60 seconden met precies vier nieuwsberichten, van nieuwsselectie en beeldresearch tot gecontroleerde render, met eigen artikelen van de gebruiker, automatische selectie of een combinatie, en hervat een bestaande editie met een goedgekeurd beeld. Gebruik dit als de gebruiker vraagt om een nieuwe aflevering, het (Nederlandse) nieuws of nieuwsoverzicht van vandaag of deze week, een periode opgeeft, nieuwslinks, geplakte artikelen of bijlagen aanlevert voor een aflevering, of toestemming voor een beeld meldt.
---

# Nieuwe aflevering

De gebruiker geeft een dag, week of periode op en soms eigen artikelen. Doe de rest zelfstandig en vraag geen beeldmateriaal. Dit bestand geeft de volgorde. De vaste afspraken staan in `CLAUDE.md` en de smaak in `docs/regie.md`. Lees beide eerst. De velden staan met uitleg in `src/aflevering.ts`.

| Stap | Resultaat |
| --- | --- |
| 1. Opdracht | `selectie`, `periode`, `datum` en de onderwerpen van de gebruiker |
| 2. Kandidaten met beeld | `redactie/<naam>.md` met circa zes kandidaten |
| 3. Keuze van vier | Vier berichten met `keuze`, feiten en gekozen beeld in het afleveringsbestand |
| 4. Script en storyboard samen | Tekst, animatie op de kaart en beeld per bericht |
| 5. Het geheel beoordelen | Eén overzicht met vier regels, volgorde vastgesteld |
| 6. Stem | Gemeten woordtijden, hooguit 60 seconden |
| 7. Montage | Alles op zijn woord |
| 8. Controle en conceptversie | Film, kijkblad, beeldverslag en vastgelegde stem |
| 9. Beeld vrijgeven | Publicatieversie van dezelfde editie |

## Wie doet wat

De hoofdsessie kiest de vier berichten en is de enige die het afleveringsbestand, `redactie/` en `beeld.json` schrijft. De rollen hieronder kan zij zelf vervullen of aan subagents geven.

| Rol | Krijgt | Levert | Wanneer |
| --- | --- | --- | --- |
| Nieuwsonderzoeker | Periode, peildatum en een deel van de kandidaten, met de wensen van de gebruiker | De nieuwsvelden van stap 2 per kandidaat, als tekst | Stap 2, hooguit drie tegelijk |
| Beeldredacteur | Een kandidaat met gecontroleerde feiten | Het beste beeld en hooguit twee reserves, met link, credit, tijdcode en één zin motivatie. Rangschikt alleen op de vragen onder Het beeld kiezen in `docs/regie.md` en noemt geen licenties | Stap 2, naast de nieuwsonderzoeker |
| Scriptredacteur | De vier gecontroleerde kandidaten | Kop, tekst en `verhaal` met speelrichting | Stap 4 |
| Beeldregisseur | Dezelfde vier kandidaten en de tekst | De animatie op de kaart per bericht, met `handeling`, `overgang`, `draaiboek` en `geluiden` | Stap 4, samen met de scriptredacteur |
| Eindredacteur | Alleen de film, het kijkblad, het afleveringsbestand, `redactie/<naam>.md` en `docs/regie.md` | Antwoord op de controlevragen en een lijst met fouten en tijdcodes, zonder zelf iets te wijzigen | Stap 8, met een frisse blik |

Een feit dat niet in de gecontroleerde kandidaten staat, komt er bij script of beeld niet alsnog in. Ga dan terug naar de bron. Renderen gebeurt alleen met de bestaande scripts.

## 1. Opdracht

### Periode

Kijk eerst hoe laat het is met `TZ=Europe/Amsterdam date`.

| De gebruiker vraagt | `selectie.soort` | Periode | Naam |
| --- | --- | --- | --- |
| Een datum of periode | `periode`, of `dag` bij één datum | Precies wat er gevraagd is, dit gaat voor alles | `<laatste dag>-periode` of `<datum>-dag` |
| Vandaag, dagelijks, dageditie | `dag` | Vandaag en gisteren, voor het nieuws van de afgelopen 24 uur | `<datum>-dag` |
| Deze week, weekoverzicht of niets bijzonders | `week` | Vandaag en de zes dagen ervoor | `<datum>-week` |

- Zoek bij een dag nooit verder terug, ook niet als er weinig nieuws is. Vind je geen vier goede berichten, meld dat dan en vraag of de periode ruimer mag.
- `datum` is de laatste dag van de periode. Loopt een gevraagde periode door in de toekomst, dan eindigt ze vandaag.
- `peildatum` is de dag waarop je de feiten voor het laatst hebt nagekeken. Zet het tijdstip in `bronnenGeraadpleegd` en de vraag van de gebruiker in `opdracht`.
- Bestaat de naam al, zet er dan `-v2` achter.
- Noem de gekozen periode en de onderwerpen van de gebruiker in één zin voordat je begint met zoeken.

### Eigen artikelen

De gebruiker kan een link, geplakte tekst of een bijlage meegeven. Dat is een gekozen onderwerp, tenzij er ter inspiratie of optioneel bij staat. Dan is het een gewone kandidaat voor stap 2.

1. Lees alles. Voeg links en teksten over dezelfde gebeurtenis samen tot één onderwerp met meer bronnen.
2. Tel daarna de verschillende gekozen onderwerpen.

   | Gekozen | Wat je doet |
   | --- | --- |
   | Geen | Je kiest er zelf vier |
   | Een, twee of drie | Die staan vast. Je vult zelf aan tot vier andere gebeurtenissen |
   | Vier | De inhoud ligt vast. Zoek geen andere kandidaten |
   | Meer dan vier | Leg één korte keuze voor welke vier het worden, met je aanbeveling. Wacht op het antwoord |

3. Gaf de gebruiker een volgorde, leg die dan vast met `plek`. Anders kies jij in stap 5.
4. Schrijf een gevraagde invalshoek, foto, clip of tijdcode in `wens`. Neem die mee in de beeldresearch en het storyboard. Klopt een wens niet met wat het beeld laat zien, meld dat dan.

- Een eigen keuze valt niet af op nieuwswaarde, aantrekkingskracht of gebrek aan beeld. De feiten controleer je net zo streng als bij elk ander bericht.
- Opent een link niet, zoek dan een primaire of bevestigende bron voor dezelfde gebeurtenis. Omzeil geen betaalmuur of inlog.
- Blijven de kernfeiten onzeker of valt het bericht buiten de periode, meld dat kort en overleg. Stemt de gebruiker in met een ouder bericht, zet dat dan in `buitenPeriode`.
- Kwam het onderwerp al eerder langs, zoek dan de nieuwe ontwikkeling en meld het als die er niet is.
- Zet van geplakte tekst en bijlagen alleen een korte omschrijving in `aangeleverd`.
- Kiezen voor een artikel is geen toestemming voor de foto. Die leg je apart vast in stap 3.

## 2. Kandidaten met hun beeld

Reken op circa zes kandidaten, de onderwerpen van de gebruiker meegeteld. Zoek breed naar nieuws met een zichtbaar of voelbaar gevolg voor de doelgroep. Denk aan muziek en artiesten, publieke relaties en opvallende uitspraken, politiek en machtsstrijd, Trump en andere internationale hoofdrolspelers, wereldeconomie, oorlog en de gevolgen, criminaliteit, geweld, drugs, technologie, sport, geld, school, reizen en online cultuur.

Begin bij de NOS-feeds op `https://feeds.nos.nl/` (`nosnieuwsalgemeen`, `nosnieuwsbinnenland`, `nosnieuwsbuitenland`, `nosnieuwspolitiek`, `nosnieuwseconomie`, `nosnieuwscultuurenmedia`, `nosnieuwstech` en `nossportalgemeen`). Vul aan met een zoekopdracht per onderwerp en zoek per verhaal de primaire bron, zoals rechtspraak.nl, knmi.nl, cbs.nl, rijksoverheid.nl, een gemeente, een artiest of een club. Doe dit vóór er een script is.

1. Lees de bronnen zelf. Controleer cijfers, namen, plaatsen en datums. Houd gebeurtenis en publicatie uit elkaar. Spreken bronnen elkaar tegen, kies dan de voorzichtige formulering.
2. Zoek per serieuze kandidaat het beste beeld op het hele openbare internet. Begin bij de oorspronkelijke publicatie en kijk ook bij persbureaus, fotografen, regionale omroepen, officiële kanalen, YouTube, TikTok, X, Instagram en ooggetuigen. Zoek op de gebeurtenis met de plaats en de datum, in het Nederlands en in de taal van het land.

   ```bash
   python scripts/beeld.py artikel https://... --tekst
   python scripts/beeld.py bekijk "https://...m3u8"
   python scripts/beeld.py bekijk "https://...m3u8" --van 0:10 --tot 0:18 --stap 0.5
   ```

   `artikel` toont wat er op de pagina staat, met credits en adressen van clips. `bekijk` maakt een blad met tijdcodes. Bekijk elk beeld zelf en lees het fragment af. Rangschik met de vragen onder Het beeld kiezen in `docs/regie.md`. Zoek de credit en de vroegste plaatsing op en stop daar.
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
- Animatie op de kaart: wat er op de echte plek gebeurt, met begin, verandering en eind, en welke bron dat beschrijft
- Eerder gebracht: nee, of in welke editie en wat er nu nieuw is
- Besluit: gekozen of afgevallen, met de reden
```

## 3. Keuze van vier

De onderwerpen van de gebruiker staan vast. Kies de rest op nieuwswaarde én op de aantrekkingskracht voor de doelgroep. Zijn berichten daarin vergelijkbaar, kijk dan naar de kracht van het beeld, naar wat je zichtbaar kunt maken en naar een ander gevoel dan de andere drie. Vul in `redactie/<naam>.md` elk besluit in.

Maak daarna `afleveringen/<naam>.json` met `"soort": "nieuws"`, `"regie": true`, `"werkwijze": 2`, `selectie` en vier scènes met `keuze`, `kernclaim`, `gebeurtenisdatum` en `bronnen`.

Leg per bericht het gekozen beeld vast, wat de licentie ook is.

```bash
python scripts/beeld.py kandidaat <naam> <beeldnaam> --soort video --fragment 0:12.5-0:14.5 --artikel https://... --uitgever "..." --titel "..." --gepubliceerd 2026-12-29 --url https://... --toont "..." --onderschrift "..." --maker "..." --persbureau "..." --credit "..." --archief "..." --reden "Op dit moment ..."
```

- `--artikel` is de pagina, foto, video of post waar het beeld staat en `--uitgever` de site of het kanaal dat het toont. De maker komt uit de credit. Staat die nergens, laat `--maker` en `--persbureau` weg en geef de vroegst gevonden bron met `--vroegste`.
- Neem het onderschrift letterlijk over. Laat `--opname` weg als de opnamedatum er niet staat.
- Kon je een clip niet bekijken, dan is het `--fragment onbekend`, of de tijdcode van de gebruiker. Hij blijft het voorkeursbeeld met een proefvenster op de geplande tijd. Zoek geen ander beeld omdat dit niet te openen of niet vrij is.
- Heb je het bestand openbaar kunnen ophalen, zonder inlog, betaalmuur of andere blokkade te omzeilen, dan zet `--bestand` een gemerkte kopie in het concept. Die blijft in `prive/`.
- De status is vanzelf nog te vragen. Doe geen licentieonderzoek en vraag niets aan makers.
- Staat het beste beeld toevallig op Wikimedia Commons of Open Beelden, gebruik dan `zoek` en `haal`. Het komt dan direct in de aflevering. Wikimedia vraagt soms minuten rust, het script wacht die af.
- Klopt onderwerp, plaats of productversie niet aantoonbaar, kies dan een ander beeld. Een bronkaart telt niet als beeld. Bestaat er nergens passend beeld, kies dan een andere kandidaat. Bij een onderwerp van de gebruiker overleg je eerst.

## 4. Script en storyboard samen

Werk per bericht tekst en beeld tegelijk uit, met `docs/regie.md` ernaast.

1. Schrijf de kop en vul `verhaal` in met een kijkersvraag, een verrassend feit en een direct gevolg. Zet in `moment` wat de kijker wil zien, in `antwoordBij` het woord waarop het antwoord komt en in `gevoel` en `speelrichting` hoe het klinkt. Kies met welke van de drie of met welke situatie de stem opent.
2. Bedenk de animatie op de kaart, volgens De animatie op de kaart in `docs/regie.md`. Bekijk eerst `docs/kaartanimaties.jpg`. Dit is het hart van elk bericht en geen versiering achteraf.
   - Past er een bestaande animatie, zet die dan in `objecten`. De voorraad staat in de tabel in `docs/regie.md`.
   - Past er geen, bouw er dan een. Teken haar in `src/kaart/acties.ts` met de vormen uit `src/kaart/blok.ts`. Voeg de velden en gesproken momenten toe in `src/aflevering.ts`, ook in `ACTIES` en `objectMomenten`, en koppel ze in `src/Video.tsx`. Zet haar daarna in de tabel in `docs/regie.md`.
   - Geef de animatie minstens één eigen regel met `"vorm": "object"` in `draaiboek`, op het woord waar het om draait. Het schema weigert een bericht zonder.
3. Leg diezelfde animatie in `handeling` vast. Wat ziet de kijker eerst, wat verandert er en hoe eindigt het? Leg in `overgang` vast hoe de kijker er komt.
4. Schrijf `zinnen`. Reken op 110 tot 135 woorden voor de hele aflevering. Toets elke zin aan de bron, ook de vraag. Zet getallen en afkortingen in `uitspraak` zoals ze moeten klinken.
5. Vul `idee` en `draaiboek` in. Elke regel hangt aan een gesproken woord (`op`) en zegt bij `kijker` wat op dat woord al herkenbaar in beeld is.
6. Haal de geodata op die de handeling nodig heeft. Zoek bij een gebouw het adres in de BAG op en vergelijk het 3D-model met een foto van nu, want gebouwen worden soms gesloopt. Let bij luchtfoto's op waterstand en seizoen.

   ```bash
   pip install -r requirements-kaart.txt
   python scripts/geodata.py --help
   ```

## 5. Het geheel beoordelen

Zet de vier berichten naast elkaar voordat er een definitieve stem is.

```bash
node scripts/overzicht.ts <naam>
```

Neem vier beslissingen en verwerk ze in het bestand.

1. Welk bericht opent? Een volgorde van de gebruiker staat vast. De volgorde van `scenes` is de volgorde van de film.
2. Waar lijken berichten onbedoeld op elkaar? Pas de minst passende opening aan.
3. Waar mag de kijker zelf iets ontdekken, en is daar tijd voor?
4. Speelt elke animatie op de kaart het nieuws na, en zijn de vier onderling echt anders? Het overzicht zet ze onder elkaar.

Het overzicht noemt ook een laat of ontbrekend antwoord, vier keer hetzelfde gevoel, kreten, dubbele onderwerpen, gelijke openingen, een te lange tekst, bronnen uit eerdere edities en alles wat nog mist. Een melding is een vraag en geen verbod. Kort in de tekst in als de schatting boven de 60 seconden komt. Zet de gekozen volgorde en de reden onderaan `redactie/<naam>.md`.

## 6. Stem

```bash
python scripts/spraak.py afleveringen/<naam>.json
```

- Laat `stem` op `tempo` 0.91 en `pauzeTussenZinnen` 0.18 staan, met `aanloop` 0.15 en `uitloop` 0.8. Gebruik `voordracht` (`vlot`, `rustig` of `gevolg`), `nadruk` en `pauze` bij een paar zinnen.
- Het script noemt de duur per bericht en stopt boven 60 seconden. Schrap dan inhoud.
- Meet daarna of de speelrichting terug te horen is, want je kunt zelf niet luisteren. Eindigt een vraag niet omhoog of hebben alle zinnen hetzelfde tempo, pas dan eerst de tekst aan.

   ```bash
   python scripts/voordracht.py <naam>
   ```

- Leg `public/werk/<naam>/tijdlijn.json` naast het draaiboek en controleer of elke actie tijd heeft.

## 7. Montage

- **Opening.** Begint de film op de kaart, geef `opening` dan een `onderregel`, zodat de nieuwskop vrij boven de horizon staat. Begint hij met een foto of grafiek, laat `opening` dan weg, zet `kopBij` op `begin` en laat het venster of de grafiek ook op `begin` starten.
- **Slot.** Gebruik `afsluiting` voor de bronregel in het laatste nieuwsbeeld.
- **Buitenland.** `gebied` met de Nederlandse landnaam, zoals Oekraïne. Kom je dichterbij dan 250 kilometer breedte, leg dan eerst ruim satellietbeeld vast met `python scripts/geodata.py satelliet <naam> <id> --vak=west,zuid,oost,noord`.
- **Treinen.** `"stijl": "spoorbaan"` met per voertuig `stopt`, `richting` en `hervat`. Kies `breedte` en `maat` zo dat twee voertuigen samen in beeld passen, bijvoorbeeld 8 kilometer breed met treinen van 2,35 kilometer. Houd `zweef` met een `zoom` van hooguit 0.02 als er iets remt.
- **Route.** `spoor` volgt het echte spoor. `verbinding` is een rechte lijn die alleen laat zien welke plaatsen verbonden zijn. Teken alleen een route als de bron een echte verplaatsing beschrijft.
- **Luchtfoto's vergelijken.** De oude rand als `stippellijn`, de nieuwe als `lijn`, met een `zweef` rond 0.05. Met `lijn` in `geodata.py` leg je een rand vast die je op de foto afleest.
- **Gebouw.** Vlieg er zo naartoe dat het boven het venster zichtbaar blijft, met `hoogte` rond 0.38. Ligt de handeling onder het venster, kies dan `"plek": "boven"` en `hoogte` rond 0.56.
- **Plaatsen.** Een opsomming krijgt `"reeks": true`, met hooguit vier namen. Zijn niet alle plaatsen bekend, noem ze dan voorbeelden.
- **Detail in een foto.** Open de foto, wacht ruim een seconde en laat dan pas `naar` met `kring` komen.
- **Venster.** Geef het een korte `titel` en zo nodig een `label` met `uitleg`. `"plek": "vol"` neemt het hele scherm. Een persoon krijgt een `rol`.
- **Vlaggen.** Alleen als de gebruiker erom vraagt, bijvoorbeeld met `met vlaggen` achter de opdracht. Zet dan `"vlaggen": true` en volg Vlaggen over landen in `docs/regie.md`. Vraagt de gebruiker er niet om, stel het dan ook niet zelf in.
- **Bedrag.** `cijfer` met `"overname": true`, `per` en `vanaf`. Laat het venster op dat woord sluiten. Een bevestigd aantal krijgt `"groot": true`.
- **Grafiek.** `grafiek` met echte waarden in `punten`, de `eenheid` en in `boven` wat er gemeten is en over welke periode. Geef genoemde punten een `bij` en het belangrijkste `"hoofd": true`. Voor temperatuur door de jaren is er `klimaatstreepjes` met `"staven": true` en `overzichtBij`.
- **Bronkaart.** Met afzender en datum, geschreven als samenvatting en niet als citaat.
- **Op tijd leesbaar.** Zet `eerder` op 0.2 tot 0.4 bij een venster of cijfer. Een genoemd punt in een grafiek staat er vanzelf op zijn woord.
- **Geluid.** De beeldregisseur kiest per bericht doorgaans één of twee accenten in `geluiden`, volgens Stem en geluid in `docs/regie.md`. `bij` is het gesproken woord en `actie` de beeldactie die daar begint, dus `camera`, `venster`, `detail`, `cijfer` of `object`. Het accent valt dan op hetzelfde frame als het beeld en schuift mee met de woordtijden. Laat `volume` weg voor het standaardvolume.

   ```json
   "geluiden": [{"soort": "woosh", "bij": "begin", "actie": "camera"}, {"soort": "puls", "bij": "anderhalf", "actie": "cijfer", "volume": 0.12}]
   ```

- **Origineel geluid van een clip.** Vertelt het geluid zelf iets, geef het venster dan `bronGeluid`, geef de zin ervoor een langere `pauze` en zet geen accent in dat venster. De clip moet met `--bestand` zijn vastgelegd. De toestemming moet ook het geluid dekken.

## 8. Controle en conceptversie

1. Render stilstaande beelden met `node scripts/render.ts <naam> --beelden 0,2,5` op alle momenten uit het draaiboek, en van elke kaartanimatie het begin, de verandering en het eind. Leg ze naast `docs/kaartanimaties.jpg`, bekijk ze op telefoongrootte en corrigeer.
2. Render de conceptversie en controleer haar.

   ```bash
   node scripts/render.ts <naam>
   python scripts/controle.py <naam>
   python scripts/kijkblad.py <naam>
   ```

3. Controleer het geluid. Zonder render hoor en meet je het al met de eerste twee opdrachten, `controle.py` herhaalt de meting.

   ```bash
   node scripts/geluid.ts <naam>
   python scripts/geluid.py --controle <naam>
   ```

   - Klinkt elk accent op de beeldactie waar het bij hoort, en heeft een bericht er niet meer dan nodig?
   - Blijft de stem bij elk woord ruim boven het accent? Let op de zachte woorden direct ervoor en erna, die staan in de meting apart genoemd. Is het te krap, zet dan het volume lager of kies een ander moment.
   - Krijgt belangrijk origineel geluid een stuk zonder stem en zonder accent?
   - Kan niemand een accent voor een geluid van de gebeurtenis zelf houden?

   Kun je niet luisteren, zeg dat dan bij de oplevering en noem de tijdcodes van de accenten, zodat de gebruiker ze kan beoordelen.
4. Laat de eindredacteur de echte film en het kijkblad beoordelen met de controlevragen uit `docs/regie.md` en zet de antwoorden met tijdcodes in `redactie/<naam>.md`. Eerst zonder geluid met afgedekte kop en ondertitels, daarna met de woordtijden ernaast. Verbeter wat klopt.
5. Leg de stem vast zodra de tekst definitief is.

   ```bash
   python scripts/spraak.py afleveringen/<naam>.json --vast
   ```

6. Leg `afleveringen/<naam>.json`, `redactie/<naam>.md`, `opname/<naam>`, `public/beeld/<naam>` en `public/geo/<naam>` samen vast in git. Controleer dat er geen beeld zonder toestemming tussen zit.

Lever de film, ondertitels, bronnenlijst en het beeldverslag op. Het beeldverslag noemt per beeld wat te zien is, de link, de maker en het fragment, en bovenaan één keer welke toestemming de gebruiker nog regelt. Noem in de oplevering per bericht of de gebruiker het koos of dat Claude het aanvulde. Noem daarna de periode, vervangen beelden, onzekerheden, de tijdcodes van de sterkste scènes en wat je niet kon beoordelen, zoals hoe de stem klinkt.

## 9. Beeld vrijgeven in dezelfde editie

Meldt de gebruiker toestemming of een andere status, begin dan hier. Nieuwsselectie, tekst en stem blijven staan.

1. Leg de status vast. Een vrijgegeven bestand komt in `prive/` en niet op GitHub. Gebruik `--repo-mag` alleen als de toestemming ook plaatsing in deze openbare repository dekt.

   ```bash
   python scripts/beeld.py toestemming <naam> <beeldnaam> gevraagd --datum 2026-12-29
   python scripts/beeld.py toestemming <naam> <beeldnaam> verleend --datum 2026-12-30 --door "..." --bewijs "..." --bestand /pad/naar/foto.jpg
   ```

   Bij een clip wordt het vastgelegde fragment uit het bestand geknipt. Is het bestand al op dat stuk gesneden, geef dan `--start 0` en `--duur` mee. Zonder `--bestand` geldt de conceptkopie, als die er nog is.

2. Draai `python scripts/spraak.py afleveringen/<naam>.json`. Er moet staan dat de vastgelegde stem is gebruikt.
3. Kijk met stilstaande beelden uitsnede, timing, label en ring na. Zet daarna `uitsnedeVoor` bij elk venster met dit beeld op de acht tekens die de render noemt.
4. Kijk of het nieuws nog klopt. Is een feit achterhaald, meld dat dan en pas niets stilzwijgend aan.
5. Is alles vrijgegeven, maak dan de publicatieversie. Beide opdrachten stoppen als er iets openstaat.

   ```bash
   node scripts/render.ts <naam> --publicatie
   python scripts/controle.py <naam> --publicatie
   ```

Staat een bestand in `prive/`, render dan hier en niet via Actions. In een nieuwe sessie is dat bestand weg, vraag de gebruiker dan om het opnieuw mee te sturen. Is de toestemming geweigerd, leg dan het op één na beste beeld aan de gebruiker voor. Na akkoord vervang je het met `kandidaat` of `haal` en `--vervang`, of je zet `"gebruik": "alternatief"` met een `gebruikReden`. Meld de vervanging bij de oplevering. De gebruiker publiceert zelf.
