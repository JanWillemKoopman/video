---
name: nieuwe-aflevering
description: Maakt een nieuwe weekaflevering van Nederland in 60 seconden, van nieuwsselectie en beeldresearch tot gecontroleerde render. Gebruik dit als de gebruiker vraagt om een nieuwe aflevering, het (Nederlandse) nieuwsoverzicht of nieuws van deze week, of een periode opgeeft.
---

# Nieuwe weekaflevering

De gebruiker geeft alleen de periode op. Doe de rest zelfstandig en vraag geen beeldmateriaal. Lees eerst `docs/regie.md`. Die smaak bepaalt de keuzes hieronder. Neem `afleveringen/2026-12-29-v3.json` als voorbeeld van een hele aflevering en `afleveringen/proef-den-haag.json` als voorbeeld van een scène volgens deze werkwijze, maar bedenk per bericht een nieuw beeld. Het schema met uitleg staat in `src/aflevering.ts`.

## 1. Nieuws en feiten

1. Zonder opgegeven periode geldt vandaag in Europe/Amsterdam (`TZ=Europe/Amsterdam date`) plus de zes dagen ervoor. De editie heet naar de laatste dag.
2. Zoek vijf of zes gebeurtenissen met nieuwswaarde voor heel Nederland en houd er vier of vijf over. Kies bij gelijke nieuwswaarde het bericht waar je iets van kunt laten zien, en zorg voor afwisseling in vorm. Begin bij de NOS-feeds (`https://feeds.nos.nl/nosnieuwsalgemeen` en `nosnieuwsbinnenland`) en zoek per verhaal de primaire bron, zoals rechtspraak.nl, knmi.nl, cbs.nl, rijksoverheid.nl of een gemeente.
3. Lees de bronnen zelf. Controleer cijfers, namen, plaatsen en datums. Houd gebeurtenis en publicatie uit elkaar. Spreken bronnen elkaar tegen, kies dan de voorzichtige formulering.
4. Let op of een datum bij het besluit hoort of alleen bij een gevolg ervan. Zijn niet alle plaatsen bekend, noem ze dan voorbeelden.
5. Bekijk in dezelfde ronde het beeld bij elke gekozen publicatie en leg het meteen vast, zie stap 4. Artikelen veranderen.

## 2. Kop, tekst en stem

1. Maak `afleveringen/<datum>.json` met `"soort": "nieuws"`, `"regie": true` en `"werkwijze": 2`. Vul per scène `kernclaim`, `gebeurtenisdatum` en `bronnen` in.
2. Schrijf eerst de kop. Kort, feitelijk, waar zonder geluid en met het voorbehoud erin. Mogelijk, zeker (als ondergrens) en voorlopig horen ook in de grafiek.
3. Vul `verhaal` in met een kijkersvraag, een verrassend feit en een direct gevolg. Kies de `opening` die het best past bij het beeld dat er is. Wissel af tussen berichten.
4. Schrijf de tekst, 110 tot 125 woorden in totaal en 10 tot 14 seconden per bericht. Pakkend, direct en persoonlijk, met snel een antwoord op de vraag. Herhaal de kop niet. Toets elke zin aan de bron, ook de vraag.
5. Zet getallen en afkortingen in `uitspraak` zoals ze moeten klinken. Laat `stem` op `tempo` 0.91 staan. Gebruik `voordracht` (`vlot`, `rustig` of `gevolg`), `nadruk` en `pauze` bij een paar zinnen, niet bij alle.
6. Draai `python scripts/spraak.py afleveringen/<naam>.json`. Het geheel duurt hooguit 60 seconden. Is het langer, schrap dan inhoud en verhoog niet het tempo.

## 3. Draaiboek

Beantwoord per bericht de vijf vragen uit `docs/regie.md`. Doe dat na de stem en vóór de montage, met de woordtijden uit `public/werk/<naam>/tijdlijn.json` ernaast. Leg het antwoord vast.

- `handeling` met `eerst`, `verandert` en `eind`. Eén zichtbare hoofdhandeling per bericht.
- `overgang` met `doorvliegen`, `uitzoomen` of `beeld`, en waarom.
- `idee` en `draaiboek`. Elke regel heeft het gesproken woord waarop iets begint (`op`), de passage, wat de kijker ziet (`kijker`), de beeldvorm (`vorm`) en de bron.

De render weigert een regel die niet terugkomt in de montage, en een bericht zonder verhaal, handeling, overgang of gekozen beeld.

Haal de geodata voor de handelingen op. De opdracht legt alles vast in `public/geo/<naam>/`, zodat de render nooit een kaartserver nodig heeft.

```bash
pip install -r requirements-kaart.txt
python scripts/geodata.py --help
```

Zoek bij een gebouw het adres in de BAG op en vergelijk het 3D-model met een foto van nu. Gebouwen worden soms gesloopt. Let bij luchtfoto's op de waterstand en het seizoen. Met `lijn` leg je een oever of andere rand vast die je op zo'n luchtfoto afleest.

## 4. Beeld

### Eerst het beeld uit de publicatie

1. Open de gekozen publicatie en bekijk foto, video, onderschrift en credit. Het artikel zelf is leidend, niet een zoekresultaat.

   ```bash
   python scripts/beeld.py artikel https://...
   ```

2. Bekijk het beeld zelf voordat je het beschrijft. Bewaar het bestand buiten de repository.
3. Leg precies dat beeld vast als voorkeur, ook als het ouder of algemeen is. Neem het onderschrift letterlijk over. Laat `--opname` weg als de opnamedatum er niet staat, dan meldt het beeldverslag dat die onbekend is. Gebruik nooit de publicatiedatum.

   ```bash
   python scripts/beeld.py kandidaat <naam> <beeldnaam> --artikel https://... --uitgever "..." --titel "..." --gepubliceerd 2026-12-27 --url https://...jpg --toont "..." --onderschrift "..." --maker "..." --persbureau "..." --credit "..." --breedte 2560 --hoogte 1707 --passage "..." --reden "..."
   ```

4. Vraag nooit zelf toestemming. De gebruiker doet dat. Meldt de gebruiker hoe het ervoor staat, leg dat dan vast.

   ```bash
   python scripts/beeld.py toestemming <naam> <beeldnaam> gevraagd --datum 2026-12-29
   python scripts/beeld.py toestemming <naam> <beeldnaam> verleend --datum 2026-12-30 --door "..." --bewijs "..." --bestand /pad/naar/foto.jpg
   ```

   Een vrijgegeven bestand komt in `prive/` en niet op GitHub. Gebruik `--repo-mag` alleen als de toestemming ook plaatsing in deze openbare repository dekt. Zonder die ruimte render je de publicatieversie hier en niet via Actions.
5. Zet het beeld in `vensters` met een korte `titel` en, als dat nodig is, een `label` als Archiefbeeld of Illustratief beeld met `uitleg` voor het jaartal. Vul ook een `alternatief` in. Dat verschijnt pas als jij `"gebruik": "alternatief"` zet, met een `gebruikReden`.

### Vrij beeld

Staat bij geen enkele bron een passend beeld, of is de toestemming geweigerd, zoek dan vrij beeld van de gebeurtenis, de plek, de persoon of het exacte product. Zoek in het Nederlands en Engels en altijd ook naar video.

```bash
python scripts/beeld.py zoek "Ray-Ban Meta" --soort foto --aantal 20 --overzicht
python scripts/beeld.py haal <naam> <beeldnaam> "File:..." --passage "..." --reden "..."
python scripts/beeld.py haal <naam> <beeldnaam> openbeelden:30574 --start 18.15,39.36 --duur 1.4,2 --passage "..." --reden "..."
```

- Bekijk het overzichtsblad en daarna de kandidaten zelf, bij video losse frames over de hele lengte. Klopt onderwerp, plaats of productversie niet aantoonbaar, sla het dan over.
- Kies video als de beweging iets laat zien wat een foto minder goed kan. Vermijd herkenbare privépersonen bij een beladen onderwerp.
- Verkies publiek domein, CC0 en CC BY boven CC BY-SA. Voor beeld van een officiële site met een duidelijke licentie gebruik je `--url` met `--bronpagina`, `--maker`, `--licentie` en `--licentieUrl`.
- Een voorkeursbeeld vervangen kan alleen met `--vervang` en een reden. Meld het bij de oplevering.
- Wikimedia Commons is soms druk en vraagt dan minuten rust. Het script wacht die tijd af. Ga door met ander werk, doe je niet voor als een browser en noem het domein als het niet lukt.
- Een bericht zonder enig passend beeld wordt vervangen door een ander bericht. Een bronkaart telt niet als beeld.

### Na elke vrijgave of vervanging

Kijk met stilstaande beelden uitsnede, timing, label en de plek van een ring na. Zet daarna `uitsnedeVoor` bij het venster op de acht tekens die de render noemt. Tot dat klopt blijft de ring weg en stopt een publicatieversie.

## 5. Montage

- `opening.onderregel` zet de kop vrij boven de horizon, leesbaar vanaf het eerste frame. De eerste camerastand toont Nederland al herkenbaar.
- Vlieg bij het begin van een bericht, terwijl de stem al vertelt. Bij een grote sprong zoomt de camera onderweg vanzelf uit, reken op ruim twee seconden.
- Treinen krijgen `"stijl": "spoorbaan"` met per voertuig `stopt`, `richting` en `hervat`. Kies `breedte` en `maat` zo dat twee voertuigen samen in beeld passen, bijvoorbeeld 8 kilometer breed met treinen van 2,35 kilometer. Laat ze buiten elkaars plek stoppen en zet er een `bijschrift` bij.
- Houd de camera bijna stil terwijl iets remt. Gebruik `zweef` met een `zoom` van hooguit 0.02.
- Een vergelijking van luchtfoto's krijgt de oude rand als `stippellijn` en de nieuwe als `lijn`, met een `zweef` rond 0.05 zodat alles samen beweegt.
- Een opsomming van plaatsen krijgt `"reeks": true`, zodat ze één voor één oplichten. Hooguit drie of vier tegelijk.
- Een bevestigd aantal krijgt een `cijfer` met `"groot": true`. Is een bedrag of gevolg de kern, gebruik dan `"overname": true` met `per` en `vanaf` en laat het venster op dat woord sluiten.
- Zet `eerder` op 0.2 tot 0.4 bij een venster of cijfer dat op het woord zelf al leesbaar moet zijn.
- Laat de kijker bij een detail eerst zelf zoeken. Open de foto, wacht ruim een seconde en laat dan pas `naar` met `kring` komen.
- Een melding krijgt een `bronkaart` met afzender en datum. Schrijf die als samenvatting en niet als citaat.
- Een jaarreeks krijgt `klimaatstreepjes` met `"staven": true`, `jaren` die op hun woord oplichten en `overzichtBij` voor het slotbeeld.
- `"plek": "vol"` toont een foto of clip over het hele scherm. Een persoon krijgt een `rol` en wordt dan een rond portret met naam en functie.
- Vlieg naar een gebouw zo dat het boven het venster zichtbaar blijft, met `hoogte` rond 0.38. Ligt de handeling onder het venster, kies dan `"plek": "boven"` en `hoogte` rond 0.56.
- `geluiden` krijgt twee of drie korte effecten per bericht, zoals `overgang` bij de reis, `detail` bij een ring, `onthulling` bij een bedrag en `stilval` of `herstart` bij een voertuig.
- Gebruik `afsluiting` voor de bronregel in het laatste nieuwsbeeld. Laat `slot` dan weg.
- Teken alleen een route als de bron een echte verplaatsing beschrijft. `spoor` volgt het echte spoor, `verbinding` is een rechte lijn die alleen laat zien welke plaatsen verbonden zijn.

## 6. Controle

1. Render eerst stilstaande beelden met `node scripts/render.ts <naam> --beelden 0,2,5` op alle momenten uit het draaiboek. Bekijk ze en corrigeer. Met `--van` en `--tot` render je een los fragment.
2. Dek kop en ondertitels af en kijk zonder geluid. Is per bericht nog te zien wat er verandert en hoe het eindigt? Kijk daarna met geluid en leg elke actie naast haar woord.
3. Render de testversie en draai `python scripts/controle.py <naam>` en `python scripts/beeld.py controleer <naam>`. Verbeter elke passage waarin alleen de ondertitel beweegt.
4. Loop de controlevragen uit `docs/regie.md` na, op telefoongrootte.
5. Leg het afleveringsbestand en de mappen `public/beeld/<naam>` en `public/geo/<naam>` samen vast in git. Controleer dat er geen persfoto zonder toestemming tussen zit.

## 7. Oplevering

1. Lever de testversie met ondertitels, bronnenlijst en beeldverslag. Noem per bericht het beeld, de herkomst en de reden.
2. Zet bovenaan welke beelden nog op akkoord of toestemming wachten, met de rechthebbende. Noem ook vervangen berichten, vervangen beelden en onzekerheden.
3. Geef de tijdcodes van de sterkste scènes.
4. Is alles vrijgegeven, render dan met `--publicatie` en draai de controle met `--publicatie`. Beide stoppen als er iets openstaat. De gebruiker publiceert zelf.
